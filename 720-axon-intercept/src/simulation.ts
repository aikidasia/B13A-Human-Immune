import {
  AXON_NODES,
  MAX_AXON_DISTANCE_MM,
  SEGMENT_BLUEPRINTS,
  createInitialSegments,
  getNextSegmentIds,
} from './network';
import {
  AxonSegment,
  FloatingCallout,
  GameScreen,
  GameStateSnapshot,
  SimEventNotice,
  TreatmentId,
  VirusState,
} from './types';

export const TREATMENT_COOLDOWNS: Record<TreatmentId, number> = {
  immunoglobulin: 7.0,
  vaccine: 11.5,
  precision: 5.0,
  suppress: 13.0,
  glial: 8.5,
};

export interface SimCallbacks {
  onSfx?: (
    key:
      | 'click'
      | 'deploy_ig'
      | 'vaccine'
      | 'precision'
      | 'suppress'
      | 'glial'
      | 'debris'
      | 'alert'
      | 'win'
      | 'lose'
  ) => void;
  onCallout?: (callout: FloatingCallout) => void;
  onOutcome?: (outcome: 'win' | 'breach' | 'tissue', score: number) => void;
}

export class AxonSimulation {
  public screen: GameScreen = 'title';
  public outcome: 'none' | 'win' | 'breach' | 'tissue' = 'none';
  public segments: AxonSegment[] = createInitialSegments();
  public virus: VirusState;

  public elapsedSec = 0;
  public day = 1;
  public adaptiveImmunity = 0;
  public immunityTarget = 0;
  public vaccineDoses = 0;
  public readonly maxVaccineDoses = 4;
  public tissueHealth = 100;
  public suppressTimer = 0;
  public overactiveImmunity = false;
  public score = 0;

  public selectedTreatment: TreatmentId = 'immunoglobulin';
  public cooldowns: Record<TreatmentId, number> = {
    immunoglobulin: 0,
    vaccine: 0,
    precision: 0,
    suppress: 0,
    glial: 0,
  };

  public notice: SimEventNotice = {
    id: 1,
    tone: 'info',
    text: 'Stealth neurotropic virus detected in peripheral nerve axon — evading bloodstream patrols.',
  };

  private rngState = 1337;
  private nextDebrisTimer = 8.5;
  private nextHotspotTimer = 11.5;
  private calloutSeq = 1;
  private noticeSeq = 1;
  private warnedNearCns = false;
  private warnedOveractive = false;
  private callbacks: SimCallbacks;

  constructor(callbacks: SimCallbacks = {}) {
    this.callbacks = callbacks;
    this.virus = this.createInitialVirus();
  }

  private createInitialVirus(): VirusState {
    return {
      segmentId: 0,
      t: 0.04,
      distanceMm: MAX_AXON_DISTANCE_MM,
      currentSpeedMmPerDay: 16,
      slowedByIg: false,
      slowedByDebris: false,
      intercepted: false,
    };
  }

  private rand(): number {
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 0xffffffff;
  }

  public startNewRun(seed = Date.now() & 0xfffffff): void {
    this.rngState = seed || 1337;
    this.screen = 'playing';
    this.outcome = 'none';
    this.segments = createInitialSegments();
    const startBranch = this.rand() < 0.5 ? 0 : 3;
    this.virus = {
      segmentId: startBranch,
      t: 0.03,
      distanceMm: MAX_AXON_DISTANCE_MM,
      currentSpeedMmPerDay: 16,
      slowedByIg: false,
      slowedByDebris: false,
      intercepted: false,
    };
    this.elapsedSec = 0;
    this.day = 1;
    this.adaptiveImmunity = 0;
    this.immunityTarget = 0;
    this.vaccineDoses = 0;
    this.tissueHealth = 100;
    this.suppressTimer = 0;
    this.overactiveImmunity = false;
    this.score = 0;
    this.selectedTreatment = 'immunoglobulin';
    this.cooldowns = {
      immunoglobulin: 0,
      vaccine: 0,
      precision: 0,
      suppress: 0,
      glial: 0,
    };
    this.nextDebrisTimer = 7.5;
    this.nextHotspotTimer = 10.5;
    this.warnedNearCns = false;
    this.warnedOveractive = false;
    this.pushNotice(
      'Virus entered peripheral axon — standard bloodstream patrols cannot reach it. Start Vaccine Boosters & deploy Immunoglobulin!',
      'info'
    );
  }

  public pause(): void {
    if (this.screen === 'playing') {
      this.screen = 'paused';
    }
  }

  public resume(): void {
    if (this.screen === 'paused') {
      this.screen = 'playing';
    }
  }

  public selectTreatment(id: TreatmentId): void {
    this.selectedTreatment = id;
    this.callbacks.onSfx?.('click');
  }

  public isGlobalTreatment(id: TreatmentId): boolean {
    return id === 'vaccine' || id === 'suppress';
  }

  public deployTreatment(id: TreatmentId, segmentId?: number): boolean {
    if (this.screen !== 'playing') return false;
    if (this.cooldowns[id] > 0.01) {
      this.pushNotice(`${this.labelFor(id)} recharging (${Math.ceil(this.cooldowns[id])}s).`, 'warn');
      return false;
    }

    if (id === 'vaccine') {
      this.vaccineDoses += 1;
      const gain = 27;
      this.immunityTarget = Math.min(100, this.immunityTarget + gain);
      this.cooldowns.vaccine = TREATMENT_COOLDOWNS.vaccine;
      this.callbacks.onSfx?.('vaccine');
      this.emitCallout(
        this.virus.segmentId,
        `VACCINE DOSE ${Math.min(this.vaccineDoses, this.maxVaccineDoses)}`,
        '#ffd166'
      );
      const stageNotes = [
        'Dose 1 administered — antigen presentation priming naive B-cells.',
        'Dose 2 administered — clonal expansion accelerating adaptive immunity.',
        'Dose 3 administered — high-affinity neutralizing antibodies maturing.',
        'Final Booster administered — full seroconversion approaching 100%!',
      ];
      const msg =
        stageNotes[Math.min(this.vaccineDoses - 1, stageNotes.length - 1)] ||
        'Supplemental booster active — accelerating adaptive immunity.';
      this.pushNotice(msg, 'good');
      return true;
    }

    if (id === 'suppress') {
      this.suppressTimer = 6.0;
      this.overactiveImmunity = false;
      this.cooldowns.suppress = TREATMENT_COOLDOWNS.suppress;
      this.callbacks.onSfx?.('suppress');
      this.emitCallout(5, 'IMMUNE SUPPRESSED (6s)', '#b388ff');
      this.pushNotice(
        'Temporary Immune Suppression active (6s) — nerve tissue protected, adaptive ramp paused.',
        'info'
      );
      return true;
    }

    if (segmentId === undefined || segmentId < 0 || segmentId >= this.segments.length) {
      return false;
    }
    const seg = this.segments[segmentId];

    if (id === 'immunoglobulin') {
      const jammed = seg.debrisTimer > 0;
      seg.igTimer = jammed ? 7.5 : 10.0;
      this.cooldowns.immunoglobulin = TREATMENT_COOLDOWNS.immunoglobulin;
      this.callbacks.onSfx?.('deploy_ig');

      if (this.virus.segmentId === seg.id) {
        const pushback = jammed ? 0.04 : 0.09;
        this.virus.t = Math.max(0.02, this.virus.t - pushback);
        this.emitCallout(
          seg.id,
          jammed ? 'IG SLOWED BY DEBRIS' : 'VIRUS BOUND & SLOWED!',
          '#38e8ff'
        );
        this.pushNotice(
          jammed
            ? `Immunoglobulin deployed on ${seg.name}, but cellular debris is slowing antibody binding!`
            : `Immunoglobulin bound to virus on ${seg.name} — retrograde transport slowed by 68%!`,
          jammed ? 'warn' : 'good'
        );
      } else {
        this.emitCallout(seg.id, 'IG INTERCEPT ZONE', '#38e8ff');
        this.pushNotice(`Immunoglobulin deployed along ${seg.name}.`, 'info');
      }
      return true;
    }

    if (id === 'precision') {
      if (seg.hotspotTimer <= 0 && seg.debrisTimer <= 0) {
        this.pushNotice(
          `No inflammation hotspot or cellular debris on ${seg.name} to clear.`,
          'warn'
        );
        return false;
      }
      const hadHotspot = seg.hotspotTimer > 0;
      const hadDebris = seg.debrisTimer > 0;
      seg.hotspotTimer = 0;
      seg.debrisTimer = 0;
      if (hadHotspot) {
        this.tissueHealth = Math.min(100, this.tissueHealth + 6);
      }
      this.cooldowns.precision = TREATMENT_COOLDOWNS.precision;
      this.callbacks.onSfx?.('precision');
      const label =
        hadHotspot && hadDebris
          ? 'HOTSPOT & JAM CLEARED'
          : hadHotspot
            ? 'HOTSPOT CLEARED (+6%)'
            : 'DEBRIS JAM CLEARED';
      this.emitCallout(seg.id, label, '#ff9f96');
      this.pushNotice(`Precision treatment cleared ${seg.name}.`, 'good');
      return true;
    }

    if (id === 'glial') {
      seg.glialTimer = 16.0;
      this.cooldowns.glial = TREATMENT_COOLDOWNS.glial;
      this.callbacks.onSfx?.('glial');
      this.emitCallout(seg.id, 'GLIAL SHIELD (16s)', '#2ee6a6');
      this.pushNotice(
        `Glial myelin coating wrapped around ${seg.name} — shielding nerve tissue from inflammation & debris.`,
        'good'
      );
      return true;
    }

    return false;
  }

  public step(dt: number): void {
    if (this.screen !== 'playing' || dt <= 0) return;

    const clampedDt = Math.min(dt, 0.1);
    this.elapsedSec += clampedDt;
    // 1 simulated clinical day every 2.0 real seconds
    this.day = 1 + Math.floor(this.elapsedSec / 2.0);

    // 1. Tick cooldowns and global suppression
    for (const k of Object.keys(this.cooldowns) as TreatmentId[]) {
      if (this.cooldowns[k] > 0) {
        this.cooldowns[k] = Math.max(0, this.cooldowns[k] - clampedDt);
      }
    }
    if (this.suppressTimer > 0) {
      this.suppressTimer = Math.max(0, this.suppressTimer - clampedDt);
    }

    // 2. Tick segment timers & compute hotspot tissue drain
    let activeHotspots = 0;
    let totalDrainPerSec = 0;

    for (const seg of this.segments) {
      if (seg.igTimer > 0) seg.igTimer = Math.max(0, seg.igTimer - clampedDt);
      if (seg.debrisTimer > 0) seg.debrisTimer = Math.max(0, seg.debrisTimer - clampedDt);
      if (seg.glialTimer > 0) seg.glialTimer = Math.max(0, seg.glialTimer - clampedDt);

      if (seg.hotspotTimer > 0) {
        const coolRate = this.suppressTimer > 0 ? 2.5 : 1.0;
        seg.hotspotTimer = Math.max(0, seg.hotspotTimer - clampedDt * coolRate);
        if (seg.hotspotTimer > 0) {
          activeHotspots += 1;
          const baseDrain = seg.glialTimer > 0 ? 0.55 : 2.15;
          totalDrainPerSec += baseDrain;
        }
      }
    }

    // 3. Overactive immunity detection
    if (this.suppressTimer > 0) {
      this.overactiveImmunity = false;
      totalDrainPerSec = 0;
    } else {
      const surge = this.adaptiveImmunity >= 52 && activeHotspots >= 2;
      this.overactiveImmunity = surge;
      if (surge) {
        totalDrainPerSec *= 1.65;
        if (!this.warnedOveractive) {
          this.warnedOveractive = true;
          this.callbacks.onSfx?.('alert');
          this.pushNotice(
            'OVERACTIVE IMMUNITY SPIKE! Use Immune Suppression [4] or Precision Clear [3] to protect nerve tissue!',
            'danger'
          );
        }
      } else {
        this.warnedOveractive = false;
      }
    }

    if (totalDrainPerSec > 0) {
      this.tissueHealth = Math.max(0, this.tissueHealth - totalDrainPerSec * clampedDt);
      if (this.tissueHealth <= 0) {
        this.finishRun('tissue');
        return;
      }
    }

    // 4. Ramp Adaptive Immunity (paused during Immune Suppression)
    if (this.suppressTimer <= 0 && this.adaptiveImmunity < this.immunityTarget) {
      const rampPerSec = 4.4;
      this.adaptiveImmunity = Math.min(
        this.immunityTarget,
        this.adaptiveImmunity + rampPerSec * clampedDt
      );
    }

    if (this.adaptiveImmunity >= 100) {
      this.virus.intercepted = true;
      this.finishRun('win');
      return;
    }

    // 5. Dynamic events: Cellular Debris & Inflammation Hotspots
    this.nextDebrisTimer -= clampedDt;
    if (this.nextDebrisTimer <= 0) {
      this.spawnDebrisEvent();
      this.nextDebrisTimer = 12.5 + this.rand() * 5.0;
    }

    this.nextHotspotTimer -= clampedDt;
    if (this.nextHotspotTimer <= 0) {
      this.spawnHotspotEvent();
      const accel = this.adaptiveImmunity >= 45 ? 0.78 : 1.0;
      this.nextHotspotTimer = (10.5 + this.rand() * 4.5) * accel;
    }

    // 6. Advance Virus along current axon segment
    const curSeg = this.segments[this.virus.segmentId];
    const bp = SEGMENT_BLUEPRINTS[curSeg.id];
    const fromNode = AXON_NODES[bp.from];
    const toNode = AXON_NODES[bp.to];
    const segLengthMm = Math.max(1, fromNode.distanceMm - toNode.distanceMm);

    const isSpinal = curSeg.id >= 6;
    let speedMmPerDay = isSpinal ? 21.0 : 16.0;
    const hasIg = curSeg.igTimer > 0;
    const hasDebris = curSeg.debrisTimer > 0;

    if (hasIg && hasDebris) {
      // Debris slows both virus AND incoming immunoglobulin efficacy
      speedMmPerDay *= 0.46;
    } else if (hasIg) {
      speedMmPerDay *= 0.32;
    } else if (hasDebris) {
      speedMmPerDay *= 0.42;
    }

    this.virus.currentSpeedMmPerDay = speedMmPerDay;
    this.virus.slowedByIg = hasIg;
    this.virus.slowedByDebris = hasDebris;

    // 2.0 real seconds = 1 simulated day
    const mmMoved = (speedMmPerDay / 2.0) * clampedDt;
    this.virus.t += mmMoved / segLengthMm;

    if (this.virus.t >= 1.0) {
      const nextIds = getNextSegmentIds(curSeg.id);
      if (nextIds.length === 0) {
        this.virus.t = 1.0;
        this.virus.distanceMm = 0;
        this.finishRun('breach');
        return;
      }
      // Move into next segment along highway
      const nextSegId = nextIds[0];
      this.virus.segmentId = nextSegId;
      this.virus.t = 0.01;
    }

    // Recompute exact anatomical distance to CNS
    const vSeg = SEGMENT_BLUEPRINTS[this.virus.segmentId];
    const vFrom = AXON_NODES[vSeg.from];
    const vTo = AXON_NODES[vSeg.to];
    this.virus.distanceMm = Math.max(
      0,
      vFrom.distanceMm - (vFrom.distanceMm - vTo.distanceMm) * this.virus.t
    );

    if (!this.warnedNearCns && this.virus.distanceMm <= 240) {
      this.warnedNearCns = true;
      this.callbacks.onSfx?.('alert');
      this.pushNotice(
        'CRITICAL: Virus entering Cervical Spinal Tract — Blood-Brain Barrier breach imminent!',
        'danger'
      );
    }

    // Live score preview
    this.score = Math.round(
      this.adaptiveImmunity * 10 + this.tissueHealth * 4 + this.virus.distanceMm * 0.5
    );
  }

  private spawnDebrisEvent(): void {
    // Prefer unshielded segments without debris, weighted toward the active path
    const candidates = this.segments.filter((s) => s.debrisTimer <= 0 && s.glialTimer <= 0);
    if (candidates.length === 0) return;

    const preferred = candidates.filter(
      (s) => s.id === this.virus.segmentId || s.id >= 5 || getNextSegmentIds(this.virus.segmentId).includes(s.id)
    );
    const pool = preferred.length > 0 && this.rand() < 0.72 ? preferred : candidates;
    const chosen = pool[Math.floor(this.rand() * pool.length)];

    chosen.debrisTimer = 14.0;
    this.callbacks.onSfx?.('debris');
    this.emitCallout(chosen.id, 'CELLULAR DEBRIS JAM', '#ff9f43');
    this.pushNotice(
      `Cellular debris jam on ${chosen.name} — slowing both viral transport and local antibody delivery.`,
      'warn'
    );
  }

  private spawnHotspotEvent(): void {
    const candidates = this.segments.filter((s) => s.hotspotTimer <= 0 && s.glialTimer <= 0);
    if (candidates.length === 0) return;

    // Hotspots tend to appear near active immune activity or spinal pathways
    const igActive = candidates.filter((s) => s.igTimer > 0 || s.id === this.virus.segmentId);
    const pool = igActive.length > 0 && this.rand() < 0.65 ? igActive : candidates;
    const chosen = pool[Math.floor(this.rand() * pool.length)];

    chosen.hotspotTimer = 18.0;
    this.callbacks.onSfx?.('alert');
    this.emitCallout(chosen.id, 'INFLAMMATION HOTSPOT', '#ff476f');
    this.pushNotice(
      `Inflammation hotspot flared on ${chosen.name} — clear with Precision Clear [3] or shield with Glial Coating [5]!`,
      'warn'
    );
  }

  private finishRun(result: 'win' | 'breach' | 'tissue'): void {
    this.screen = 'gameover';
    this.outcome = result;
    if (result === 'win') {
      this.score = Math.round(
        1000 + this.virus.distanceMm * 2.5 + this.tissueHealth * 12
      );
      this.callbacks.onSfx?.('win');
      this.pushNotice(
        `Adaptive immunity reached 100%! Systemic antibodies intercepted the virus ${Math.round(this.virus.distanceMm)} mm from the CNS.`,
        'good'
      );
    } else if (result === 'breach') {
      this.score = Math.round(this.adaptiveImmunity * 6 + this.tissueHealth * 2);
      this.callbacks.onSfx?.('lose');
      this.pushNotice('Blood-Brain Barrier breached — neurotropic virus reached the CNS.', 'danger');
    } else {
      this.score = Math.round(this.adaptiveImmunity * 5 + this.virus.distanceMm * 0.6);
      this.callbacks.onSfx?.('lose');
      this.pushNotice('Nerve tissue integrity collapsed from unchecked inflammation.', 'danger');
    }
    this.callbacks.onOutcome?.(result, this.score);
  }

  private pushNotice(text: string, tone: SimEventNotice['tone']): void {
    this.noticeSeq += 1;
    this.notice = { id: this.noticeSeq, text, tone };
  }

  private emitCallout(segmentId: number, text: string, color: string): void {
    this.calloutSeq += 1;
    this.callbacks.onCallout?.({
      id: this.calloutSeq,
      segmentId,
      text,
      color,
    });
  }

  private labelFor(id: TreatmentId): string {
    switch (id) {
      case 'immunoglobulin':
        return 'Immunoglobulin';
      case 'vaccine':
        return 'Vaccine Booster';
      case 'precision':
        return 'Precision Clear';
      case 'suppress':
        return 'Immune Suppression';
      case 'glial':
        return 'Glial Coating';
    }
  }

  public getSnapshot(): GameStateSnapshot {
    let activeHotspots = 0;
    let activeDebris = 0;
    for (const seg of this.segments) {
      if (seg.hotspotTimer > 0) activeHotspots += 1;
      if (seg.debrisTimer > 0) activeDebris += 1;
    }

    const vSeg = SEGMENT_BLUEPRINTS[this.virus.segmentId];
    const fromN = AXON_NODES[vSeg.from];
    const toN = AXON_NODES[vSeg.to];
    const vx = fromN.nx + (toN.nx - fromN.nx) * this.virus.t;
    const vy = fromN.ny + (toN.ny - fromN.ny) * this.virus.t;

    return {
      screen: this.screen,
      outcome: this.outcome,
      score: this.score,
      lives: Math.ceil(this.tissueHealth / 25),
      day: this.day,
      distanceMm: Math.round(this.virus.distanceMm),
      maxDistanceMm: MAX_AXON_DISTANCE_MM,
      speedMmPerDay: Math.round(this.virus.currentSpeedMmPerDay * 10) / 10,
      adaptiveImmunity: Math.round(this.adaptiveImmunity),
      immunityTarget: Math.round(this.immunityTarget),
      vaccineDoses: this.vaccineDoses,
      maxVaccineDoses: this.maxVaccineDoses,
      tissueHealth: Math.round(this.tissueHealth),
      suppressTimer: Math.round(this.suppressTimer * 10) / 10,
      overactiveImmunity: this.overactiveImmunity,
      activeHotspots,
      activeDebris,
      selectedTreatment: this.selectedTreatment,
      cooldowns: { ...this.cooldowns },
      maxCooldowns: { ...TREATMENT_COOLDOWNS },
      notice: { ...this.notice },
      player: {
        x: Math.round(vx * 1000) / 1000,
        y: Math.round(vy * 1000) / 1000,
        selectedTreatment: this.selectedTreatment,
      },
    };
  }
}
