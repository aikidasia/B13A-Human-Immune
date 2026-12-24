import {
  GRID_COLS,
  GRID_ROWS,
  MAX_RP,
  MONTH_DURATION_SEC,
  OUTBREAK_WAVES,
  RESEARCH_STEPS,
  SECTOR_TEMPLATES,
  STARTING_RP,
  TOOL_COSTS,
  TOTAL_MONTHS,
  WIN_INTEGRITY_THRESHOLD,
  getNeighbors,
  getShieldTier,
} from './config';
import { SfxKey } from './audio';
import {
  GameSnapshot,
  ResearchState,
  ScreenState,
  SectorState,
  SimulationStats,
  ToolId,
} from './types';

export interface SimCallbacks {
  onSfx?: (key: SfxKey, volume?: number) => void;
  onFloatText?: (sectorId: number, text: string, color: string) => void;
  onJumpArc?: (fromId: number, toId: number, blocked: boolean) => void;
  onStateChange?: (snapshot: GameSnapshot) => void;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class BastionSimulation {
  screen: ScreenState = 'title';
  monthFloat = 0;
  paused = false;
  speed: 1 | 2 = 1;
  rp = STARTING_RP;
  selectedTool: ToolId = 'vaccinate';
  selectedSectorId = 0;
  sectors: SectorState[] = [];
  research: ResearchState = {
    vaccineEfficacy: 0,
    clinicSpeed: 0,
    memoryResilience: 0,
    totalLevel: 0,
  };
  stats: SimulationStats = {
    peakCoverage: 0,
    outbreaksContained: 0,
    secondarySurges: 0,
    actionsTaken: 0,
    victory: false,
    endReason: '',
  };

  bannerText = '';
  bannerKind: 'info' | 'danger' | 'success' = 'info';
  bannerTimer = 0;

  private rng: () => number = mulberry32(20260712);
  private triggeredWaves = new Set<number>();
  private secondaryCheckAccum = 0;
  private jumpCheckAccum = 0;
  private amnesiaSfxCooldown = 0;
  private callbacks: SimCallbacks;

  constructor(callbacks: SimCallbacks = {}) {
    this.callbacks = callbacks;
    this.reset('title');
  }

  reset(nextScreen: ScreenState = 'playing'): void {
    this.rng = mulberry32(20260712);
    this.screen = nextScreen;
    this.monthFloat = 0;
    this.paused = false;
    this.speed = 1;
    this.rp = STARTING_RP;
    this.selectedTool = 'vaccinate';
    this.selectedSectorId = 5;
    this.triggeredWaves.clear();
    this.secondaryCheckAccum = 0;
    this.jumpCheckAccum = 0;
    this.amnesiaSfxCooldown = 0;

    this.research = {
      vaccineEfficacy: 0,
      clinicSpeed: 0,
      memoryResilience: 0,
      totalLevel: 0,
    };

    this.sectors = SECTOR_TEMPLATES.map((tpl, idx) => ({
      id: idx,
      col: idx % GRID_COLS,
      row: Math.floor(idx / GRID_COLS),
      name: tpl.name,
      coverage: tpl.initialCoverage,
      integrity: 100,
      secondaryRisk: tpl.initialRisk,
      measlesLoad: 0,
      clinicTimer: 0,
      quarantineTimer: 0,
      amnesiaFlash: 0,
      boosterFlash: 0,
      shieldLockFlash: 0,
    }));

    const initCov = this.getAvgCoverage();
    this.stats = {
      peakCoverage: initCov,
      outbreaksContained: 0,
      secondarySurges: 0,
      actionsTaken: 0,
      victory: false,
      endReason: '',
    };

    this.setBanner(
      nextScreen === 'playing'
        ? 'Mission Active: Reach 95% Herd Immunity to block Measles & Immune Amnesia.'
        : '',
      'info',
      5.0
    );
    this.emitChange();
  }

  start(): void {
    if (this.screen !== 'playing') {
      this.reset('playing');
    }
  }

  togglePause(): void {
    if (this.screen !== 'playing') return;
    this.paused = !this.paused;
    this.callbacks.onSfx?.('ui_click', 0.55);
    this.emitChange();
  }

  setPaused(value: boolean): void {
    this.paused = value;
    this.emitChange();
  }

  toggleSpeed(): void {
    if (this.screen !== 'playing') return;
    this.speed = this.speed === 1 ? 2 : 1;
    this.callbacks.onSfx?.('ui_click', 0.55);
    this.emitChange();
  }

  selectTool(tool: ToolId): boolean {
    if (tool === 'research') {
      return this.investResearch();
    }
    this.selectedTool = tool;
    this.callbacks.onSfx?.('ui_click', 0.5);
    this.emitChange();
    return true;
  }

  selectSector(sectorId: number): void {
    if (sectorId < 0 || sectorId >= this.sectors.length) return;
    this.selectedSectorId = sectorId;
    this.emitChange();
  }

  getNextResearchStep() {
    if (this.research.totalLevel >= RESEARCH_STEPS.length) return null;
    return RESEARCH_STEPS[this.research.totalLevel];
  }

  investResearch(): boolean {
    if (this.screen !== 'playing') return false;
    const step = this.getNextResearchStep();
    if (!step) {
      this.setBanner('All Public Health Research tracks maximized!', 'success', 3.0);
      this.emitChange();
      return false;
    }
    if (this.rp < step.cost) {
      this.setBanner(`Need ${step.cost} RP for ${step.label}.`, 'danger', 2.4);
      this.callbacks.onSfx?.('ui_click', 0.35);
      this.emitChange();
      return false;
    }
    this.rp -= step.cost;
    this.research[step.track] += 1;
    this.research.totalLevel += 1;
    this.stats.actionsTaken += 1;
    this.setBanner(step.banner, 'success', 4.5);
    this.callbacks.onSfx?.('research', 0.8);
    this.callbacks.onFloatText?.(this.selectedSectorId, `LAB: ${step.label}`, '#38bdf8');
    this.emitChange();
    return true;
  }

  applyToolToSector(sectorId: number, overrideTool?: ToolId): boolean {
    if (this.screen !== 'playing') return false;
    const tool = overrideTool ?? this.selectedTool;
    if (tool === 'research') {
      return this.investResearch();
    }
    const sector = this.sectors[sectorId];
    if (!sector) return false;
    this.selectedSectorId = sectorId;

    const cost = TOOL_COSTS[tool];
    if (this.rp < cost) {
      this.setBanner(`Insufficient budget: ${cost} RP required.`, 'danger', 2.2);
      this.callbacks.onSfx?.('ui_click', 0.35);
      this.callbacks.onFloatText?.(sectorId, `NEED ${cost} RP`, '#fda4af');
      this.emitChange();
      return false;
    }

    if (tool === 'vaccinate') {
      if (sector.coverage >= 99) {
        this.setBanner(`${sector.name} is already at maximum Herd Shield!`, 'info', 2.0);
        this.emitChange();
        return false;
      }
      const prevTier = getShieldTier(sector.coverage);
      const gain = 12 + this.research.vaccineEfficacy * 3;
      this.rp -= cost;
      sector.coverage = Math.min(99, sector.coverage + gain);
      this.stats.actionsTaken += 1;
      const newTier = getShieldTier(sector.coverage);
      if (prevTier !== 'bastion' && newTier === 'bastion') {
        sector.shieldLockFlash = 1.4;
        this.callbacks.onSfx?.('threshold_lock', 0.85);
        this.callbacks.onFloatText?.(sectorId, '95% HERD SHIELD!', '#34d399');
        this.setBanner(`${sector.name} reached 95%+ Herd Immunity — transmission blocked!`, 'success', 3.5);
      } else {
        this.callbacks.onSfx?.('shield_up', 0.72);
        this.callbacks.onFloatText?.(sectorId, `+${gain}% VAX`, '#38bdf8');
      }
    } else if (tool === 'clinic') {
      this.rp -= cost;
      const duration = 3.5 + this.research.clinicSpeed * 1.5;
      sector.clinicTimer = Math.max(sector.clinicTimer, duration);
      if (sector.measlesLoad > 0) {
        sector.measlesLoad = Math.max(0, sector.measlesLoad - 14);
        if (sector.measlesLoad <= 0.5) {
          sector.measlesLoad = 0;
          this.stats.outbreaksContained += 1;
        }
      }
      this.stats.actionsTaken += 1;
      this.callbacks.onSfx?.('clinic_deploy', 0.78);
      this.callbacks.onFloatText?.(sectorId, 'CLINIC DEPLOYED', '#2dd4bf');
    } else if (tool === 'quarantine') {
      this.rp -= cost;
      sector.quarantineTimer = Math.max(sector.quarantineTimer, 3.0);
      this.stats.actionsTaken += 1;
      this.callbacks.onSfx?.('quarantine', 0.75);
      this.callbacks.onFloatText?.(sectorId, 'QUARANTINED', '#fb923c');
    } else if (tool === 'antiviral') {
      this.rp -= cost;
      const restore = 16 + this.research.memoryResilience * 4;
      sector.secondaryRisk = Math.max(4, sector.secondaryRisk - 38);
      if (sector.integrity > 0) {
        sector.integrity = Math.min(100, sector.integrity + restore);
      }
      sector.boosterFlash = 1.1;
      this.stats.actionsTaken += 1;
      this.callbacks.onSfx?.('antiviral', 0.76);
      this.callbacks.onFloatText?.(sectorId, `+${restore}% MEMORY`, '#c4b5fd');
    }

    const cov = this.getAvgCoverage();
    if (cov > this.stats.peakCoverage) this.stats.peakCoverage = cov;
    this.emitChange();
    return true;
  }

  getMonthlyIncome(): number {
    let income = 12;
    for (const s of this.sectors) {
      if (s.integrity > 10) {
        const sectorYield = s.quarantineTimer > 0 ? 0.6 : 1.25;
        income += sectorYield;
      }
    }
    return Math.round(income);
  }

  getAvgCoverage(): number {
    const sum = this.sectors.reduce((acc, s) => acc + s.coverage, 0);
    return sum / this.sectors.length;
  }

  getAvgIntegrity(): number {
    const sum = this.sectors.reduce((acc, s) => acc + s.integrity, 0);
    return sum / this.sectors.length;
  }

  getAvgSecondaryRisk(): number {
    const sum = this.sectors.reduce((acc, s) => acc + s.secondaryRisk, 0);
    return sum / this.sectors.length;
  }

  getBastionCount(): number {
    return this.sectors.filter((s) => s.coverage >= 95).length;
  }

  getActiveOutbreakCount(): number {
    return this.sectors.filter((s) => s.measlesLoad > 4).length;
  }

  step(realDtSec: number, ignorePause = false): void {
    if (this.screen !== 'playing') return;
    if (this.paused && !ignorePause) return;

    const dt = Math.min(realDtSec, 0.25) * this.speed;
    if (dt <= 0) return;

    const dMonths = dt / MONTH_DURATION_SEC;
    this.monthFloat = Math.min(TOTAL_MONTHS, this.monthFloat + dMonths);

    if (this.bannerTimer > 0) {
      this.bannerTimer = Math.max(0, this.bannerTimer - realDtSec);
      if (this.bannerTimer === 0) this.bannerText = '';
    }
    if (this.amnesiaSfxCooldown > 0) {
      this.amnesiaSfxCooldown = Math.max(0, this.amnesiaSfxCooldown - realDtSec);
    }

    // Passive RP generation
    this.rp = Math.min(MAX_RP, this.rp + this.getMonthlyIncome() * dMonths);

    // Check scripted outbreak waves
    for (let i = 0; i < OUTBREAK_WAVES.length; i++) {
      const wave = OUTBREAK_WAVES[i];
      if (!this.triggeredWaves.has(i) && this.monthFloat >= wave.month) {
        this.triggeredWaves.add(i);
        this.spawnWave(wave.count, wave.intensity, wave.label);
      }
    }

    // Resilience multiplier from research
    const amnesiaMult = 1 - this.research.memoryResilience * 0.22;
    const clinicClearRate = 24 + this.research.clinicSpeed * 10;

    // Update sectors
    for (const s of this.sectors) {
      if (s.amnesiaFlash > 0) s.amnesiaFlash = Math.max(0, s.amnesiaFlash - realDtSec);
      if (s.boosterFlash > 0) s.boosterFlash = Math.max(0, s.boosterFlash - realDtSec);
      if (s.shieldLockFlash > 0) s.shieldLockFlash = Math.max(0, s.shieldLockFlash - realDtSec);

      if (s.clinicTimer > 0) s.clinicTimer = Math.max(0, s.clinicTimer - dMonths);
      if (s.quarantineTimer > 0) s.quarantineTimer = Math.max(0, s.quarantineTimer - dMonths);

      const tier = getShieldTier(s.coverage);
      const wasActive = s.measlesLoad > 4;

      if (s.measlesLoad > 0) {
        if (tier === 'bastion') {
          // 95%+ Herd Immunity rapidly extinguishes residual measles
          s.measlesLoad = Math.max(0, s.measlesLoad - 38 * dMonths);
        } else {
          // Growth depends on coverage (<70% fast, 70-94% slower but persistent)
          const baseGrowth = tier === 'vulnerable' ? 14.5 : 6.2;
          const growth = s.clinicTimer > 0 ? baseGrowth * 0.35 : baseGrowth;
          const clearance = s.clinicTimer > 0 ? clinicClearRate : 1.4;
          s.measlesLoad = Math.max(0, Math.min(100, s.measlesLoad + (growth - clearance) * dMonths));
        }

        if (wasActive && s.measlesLoad <= 4) {
          s.measlesLoad = 0;
          this.stats.outbreaksContained += 1;
          this.callbacks.onFloatText?.(s.id, 'OUTBREAK CONTAINED', '#34d399');
        }
      }

      // Immune Amnesia: active measles wipes out Memory B- and T-Cells!
      if (s.measlesLoad > 12 && tier !== 'bastion' && s.integrity > 0) {
        const severity = s.measlesLoad / 100;
        const tierFactor = tier === 'vulnerable' ? 1.0 : 0.52;
        const clinicFactor = s.clinicTimer > 0 ? 0.45 : 1.0;
        const loss = 15.5 * severity * tierFactor * clinicFactor * amnesiaMult * dMonths;
        s.integrity = Math.max(0, s.integrity - loss);
        s.secondaryRisk = Math.min(100, s.secondaryRisk + loss * 1.15);

        if (loss > 0.05) {
          s.amnesiaFlash = Math.max(s.amnesiaFlash, 0.35);
          if (this.amnesiaSfxCooldown <= 0 && s.measlesLoad > 35) {
            this.amnesiaSfxCooldown = 3.2;
            this.callbacks.onSfx?.('amnesia_hit', 0.48);
          }
        }
      } else if (s.measlesLoad === 0 && s.secondaryRisk > 8) {
        // Slow natural recovery of secondary risk if healthy
        s.secondaryRisk = Math.max(8, s.secondaryRisk - 1.2 * dMonths);
      }
    }

    // Measles inter-sector chain-jump check (every ~0.45 simulated months)
    this.jumpCheckAccum += dMonths;
    if (this.jumpCheckAccum >= 0.45) {
      this.jumpCheckAccum -= 0.45;
      this.processTransmissionJumps();
    }

    // Secondary-infection flare-ups (every ~1.25 simulated months)
    this.secondaryCheckAccum += dMonths;
    if (this.secondaryCheckAccum >= 1.25) {
      this.secondaryCheckAccum -= 1.25;
      this.processSecondaryInfections();
    }

    const avgCov = this.getAvgCoverage();
    if (avgCov > this.stats.peakCoverage) this.stats.peakCoverage = avgCov;

    // Check Win / Loss conditions
    const avgInt = this.getAvgIntegrity();
    const aliveVaults = this.sectors.filter((s) => s.integrity > 0).length;

    if (avgInt <= 0 || aliveVaults === 0) {
      this.finishSimulation(
        false,
        'All Memory B- and T-Cell archives were wiped out by unchecked Immune Amnesia.'
      );
      return;
    }

    if (this.monthFloat >= TOTAL_MONTHS) {
      if (avgInt >= WIN_INTEGRITY_THRESHOLD) {
        this.finishSimulation(
          true,
          `You protected ${Math.round(avgInt)}% of community immune memory across 24 months by reinforcing 95% Herd-Immunity shields.`
        );
      } else {
        this.finishSimulation(
          false,
          `At Month 24, Immune Memory Integrity fell to ${Math.round(avgInt)}% (below the 50% preservation threshold), leaving the community exposed to past diseases.`
        );
      }
      return;
    }

    this.emitChange();
  }

  private spawnWave(count: number, intensity: number, label: string): void {
    // Prefer vulnerable (<70%) then partial (70-94%) sectors; 95%+ sectors resist wave sparks!
    const candidates = this.sectors
      .filter((s) => s.coverage < 95 && s.measlesLoad < 25)
      .sort((a, b) => a.coverage - b.coverage);

    if (candidates.length === 0) {
      this.setBanner('All sectors at 95%+ Herd Immunity — Measles wave completely blocked!', 'success', 4.0);
      this.callbacks.onSfx?.('threshold_lock', 0.8);
      return;
    }

    const picked = candidates.slice(0, Math.min(count, candidates.length));
    for (const target of picked) {
      target.measlesLoad = Math.min(100, Math.max(target.measlesLoad, intensity));
      target.amnesiaFlash = 0.8;
      this.callbacks.onFloatText?.(target.id, 'MEASLES OUTBREAK!', '#fb7185');
    }
    this.setBanner(label, 'danger', 5.0);
    this.callbacks.onSfx?.('outbreak_alert', 0.78);
  }

  private processTransmissionJumps(): void {
    for (const src of this.sectors) {
      if (src.measlesLoad < 24 || src.quarantineTimer > 0) continue;
      const neighbors = getNeighbors(src.id);
      for (const nId of neighbors) {
        const dst = this.sectors[nId];
        if (dst.quarantineTimer > 0 || dst.measlesLoad >= 20) continue;

        const dstTier = getShieldTier(dst.coverage);
        if (dstTier === 'bastion') {
          // 95%+ Herd Immunity blocks transmission!
          if (this.rng() < 0.28) {
            this.callbacks.onJumpArc?.(src.id, dst.id, true);
          }
          continue;
        }

        // Adjacent 95%+ bastion neighbors provide a +15% protective buffer each
        const bastionBuffer = getNeighbors(dst.id).filter(
          (id) => this.sectors[id].coverage >= 95
        ).length * 0.15;

        // Clear contrast: <70% jumps aggressively (~0.42), 70-94% still chain-jumps (~0.20)
        let jumpProb = dstTier === 'vulnerable' ? 0.42 : 0.22;
        jumpProb *= src.measlesLoad / 65;
        if (src.clinicTimer > 0) jumpProb *= 0.45;
        jumpProb = Math.max(0.04, jumpProb * Math.max(0.4, 1 - bastionBuffer));

        if (this.rng() < jumpProb) {
          dst.measlesLoad = Math.max(dst.measlesLoad, 24);
          this.callbacks.onJumpArc?.(src.id, dst.id, false);
          this.callbacks.onFloatText?.(dst.id, 'CHAIN JUMP!', '#fb7185');
          this.callbacks.onSfx?.('outbreak_alert', 0.55);
          if (dstTier === 'partial') {
            this.setBanner(
              `Measles jumped into ${dst.name} (${Math.round(dst.coverage)}%) — 70–94% partial coverage cannot stop transmission!`,
              'danger',
              4.2
            );
          }
        }
      }
    }
  }

  private processSecondaryInfections(): void {
    for (const s of this.sectors) {
      if (s.secondaryRisk >= 40 && s.integrity > 0) {
        const flareChance = (s.secondaryRisk - 30) / 100;
        if (this.rng() < flareChance) {
          const hit = Math.round(5 + (s.secondaryRisk - 35) * 0.1);
          s.integrity = Math.max(0, s.integrity - hit);
          this.rp = Math.max(0, this.rp - 4);
          this.stats.secondarySurges += 1;
          s.amnesiaFlash = 0.7;
          this.callbacks.onFloatText?.(s.id, `2ND INFECTION -${hit}%`, '#f43f5e');
          this.setBanner(
            `Secondary Infection hit ${s.name} due to Immune Amnesia! Deploy Antiviral Boosters.`,
            'danger',
            3.8
          );
          this.callbacks.onSfx?.('amnesia_hit', 0.65);
          break; // at most one flare per tick to avoid audio spam
        }
      }
    }
  }

  private finishSimulation(victory: boolean, reason: string): void {
    this.screen = 'gameover';
    this.stats.victory = victory;
    this.stats.endReason = reason;
    this.callbacks.onSfx?.(victory ? 'victory' : 'collapse', 0.85);
    this.emitChange();
  }

  setBanner(text: string, kind: 'info' | 'danger' | 'success', durationSec: number): void {
    this.bannerText = text;
    this.bannerKind = kind;
    this.bannerTimer = durationSec;
  }

  getSnapshot(): GameSnapshot {
    const nextRes = this.getNextResearchStep();
    return {
      screen: this.screen,
      monthFloat: this.monthFloat,
      monthDisplay: Math.min(TOTAL_MONTHS, Math.floor(this.monthFloat) + 1),
      totalMonths: TOTAL_MONTHS,
      paused: this.paused,
      speed: this.speed,
      rp: Math.floor(this.rp),
      monthlyIncome: this.getMonthlyIncome(),
      avgCoverage: Math.round(this.getAvgCoverage()),
      avgIntegrity: Math.round(this.getAvgIntegrity()),
      avgSecondaryRisk: Math.round(this.getAvgSecondaryRisk()),
      bastionCount: this.getBastionCount(),
      activeOutbreaks: this.getActiveOutbreakCount(),
      selectedTool: this.selectedTool,
      selectedSectorId: this.selectedSectorId,
      research: { ...this.research },
      nextResearchCost: nextRes ? nextRes.cost : 0,
      nextResearchLabel: nextRes ? nextRes.label : 'MAXED',
      sectors: this.sectors.map((s) => ({ ...s })),
      stats: { ...this.stats },
      bannerText: this.bannerText,
      bannerKind: this.bannerKind,
      bannerTimer: this.bannerTimer,
    };
  }

  private emitChange(): void {
    this.callbacks.onStateChange?.(this.getSnapshot());
  }
}
