import EventEmitter from 'eventemitter3';
import { CONFIG } from './config';
import type { SfxName } from './audio';
import type {
  CellNode,
  GameScreen,
  HudSnapshot,
  MicroProbe,
  ToolId,
  UpgradeOption,
  VfxEvent,
} from './types';

interface SimEvents {
  vfx: (ev: VfxEvent) => void;
  sfx: (name: SfxName) => void;
  hud: (snapshot: HudSnapshot) => void;
  decadeComplete: (decade: number, options: UpgradeOption[]) => void;
  gameOver: (summary: { age: number; decades: number; purged: number; reason: string }) => void;
}

const HEX_DIRS: ReadonlyArray<[number, number]> = [
  [1, 0],
  [1, -1],
  [0, -1],
  [-1, 0],
  [-1, 1],
  [0, 1],
];

export class TissueSimulation extends EventEmitter<SimEvents> {
  public cells: CellNode[] = [];
  public probes: MicroProbe[] = [];

  public screen: GameScreen = 'title';
  public decade = 1;
  public decadeElapsed = 0;
  public totalAge: number = CONFIG.START_AGE;
  public energy: number = CONFIG.START_ENERGY;
  public maxEnergy: number = CONFIG.BASE_MAX_ENERGY;
  public stability: number = CONFIG.START_STABILITY;

  public selectedTool: ToolId = 'repair';
  public burstCooldown = 0;
  public paused = false;
  public speed: 1 | 2 = 1;

  public score = 0;
  public purgedCount = 0;
  public repairedCount = 0;
  public recycledCount = 0;
  public alertMessage: string | null = null;
  private alertTimer = 0;

  private divisionTimer = 0;
  private rogueEscalationTimer = 0;
  private simTime = 0;
  private hudEmitAccum = 0;
  private rngState = 133742;

  // Upgradeable modifiers
  private telomereLossMult = 1.0;
  private energyRegenBonus = 0;
  private senolyticCostDiscount = 0;
  private probeFireMult = 1.0;
  private autophagyBonus = 0;

  constructor() {
    super();
    this.buildHexLattice();
    this.seedTitleState();
  }

  private rand(): number {
    // Deterministic mulberry32-style PRNG for repeatable sim(seconds)
    this.rngState = (this.rngState + 0x6d2b79f5) | 0;
    let t = Math.imul(this.rngState ^ (this.rngState >>> 15), 1 | this.rngState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  private buildHexLattice(): void {
    this.cells = [];
    const coordToId = new Map<string, number>();
    const R = CONFIG.HEX_RADIUS;

    let id = 0;
    for (let q = -R; q <= R; q++) {
      const r1 = Math.max(-R, -q - R);
      const r2 = Math.min(R, -q + R);
      for (let r = r1; r <= r2; r++) {
        coordToId.set(`${q},${r}`, id);
        this.cells.push({
          id,
          q,
          r,
          neighbors: [],
          kind: 'healthy',
          telomere: 100,
          inflammation: 0,
          regenProgress: 0,
          stasisTimer: 0,
          autophagyCooldown: 0,
          spreadTimer: 0,
          hp: 1,
          phase: (id * 0.618) % (Math.PI * 2),
          glitchSeed: id * 17.3,
        });
        id++;
      }
    }

    for (const cell of this.cells) {
      for (const [dq, dr] of HEX_DIRS) {
        const nid = coordToId.get(`${cell.q + dq},${cell.r + dr}`);
        if (nid !== undefined) {
          cell.neighbors.push(nid);
        }
      }
    }
  }

  private seedTitleState(): void {
    this.screen = 'title';
    this.probes = [];
    for (const cell of this.cells) {
      cell.kind = 'healthy';
      cell.telomere = 70 + this.rand() * 30;
      cell.inflammation = 0;
      cell.regenProgress = 0;
      cell.stasisTimer = 0;
      cell.autophagyCooldown = 0;
      cell.spreadTimer = 0;
      cell.hp = 1;
    }
    // Add 2 illustrative senescent cells on the title backdrop so the aesthetic reads immediately
    if (this.cells.length > 20) {
      this.cells[4].kind = 'senescent';
      this.cells[4].telomere = 0;
      this.cells[4].inflammation = 75;
      this.cells[31].kind = 'senescent';
      this.cells[31].telomere = 0;
      this.cells[31].inflammation = 65;
    }
    this.addProbe();
  }

  public startNewRun(): void {
    this.rngState = 133742 + Math.floor(Date.now() % 10000);
    this.screen = 'playing';
    this.decade = 1;
    this.decadeElapsed = 0;
    this.totalAge = CONFIG.START_AGE;
    this.maxEnergy = CONFIG.BASE_MAX_ENERGY;
    this.energy = CONFIG.START_ENERGY;
    this.stability = CONFIG.START_STABILITY;
    this.selectedTool = 'repair';
    this.burstCooldown = 0;
    this.paused = false;
    this.speed = 1;
    this.score = 0;
    this.purgedCount = 0;
    this.repairedCount = 0;
    this.recycledCount = 0;
    this.alertMessage = null;
    this.alertTimer = 0;
    this.divisionTimer = 3.2;
    this.rogueEscalationTimer = 9.5;
    this.simTime = 0;

    this.telomereLossMult = 1.0;
    this.energyRegenBonus = 0;
    this.senolyticCostDiscount = 0;
    this.probeFireMult = 1.0;
    this.autophagyBonus = 0;

    this.probes = [];

    for (const cell of this.cells) {
      cell.kind = 'healthy';
      cell.telomere = 66 + this.rand() * 34;
      cell.inflammation = 0;
      cell.regenProgress = 0;
      cell.stasisTimer = 0;
      cell.autophagyCooldown = 0;
      cell.spreadTimer = 0;
      cell.hp = 1;
    }

    // Seed a couple of frayed cells & 1 early senescent cell so the player can act right away
    const frayedIndices = [6, 14, 24, 29];
    for (const idx of frayedIndices) {
      if (this.cells[idx]) {
        this.cells[idx].telomere = 36 + this.rand() * 14;
      }
    }
    if (this.cells[2]) {
      this.cells[2].kind = 'senescent';
      this.cells[2].telomere = 0;
      this.cells[2].inflammation = 55;
      this.cells[2].hp = 1;
    }

    this.emitHud();
  }

  public addProbe(): void {
    if (this.probes.length >= CONFIG.MAX_PROBES) return;
    const idx = this.probes.length;
    this.probes.push({
      id: idx,
      angle: (idx * Math.PI * 2) / Math.max(1, idx + 1),
      orbitRadiusFactor: 0.92 + (idx % 2) * 0.14,
      speed: (idx % 2 === 0 ? 1 : -1) * (0.48 + idx * 0.05),
      fireCooldown: 1.0 + idx * 0.4,
      x: 0,
      y: 0,
      targetCellId: null,
      beamTimer: 0,
      beamTargetX: 0,
      beamTargetY: 0,
    });
  }

  public getRepairCost(): number {
    return CONFIG.REPAIR_COST;
  }

  public getSenolyticCost(): number {
    return Math.max(12, CONFIG.SENOLYTIC_COST - this.senolyticCostDiscount);
  }

  public getAutophagyGain(): number {
    return CONFIG.AUTOPHAGY_GAIN + this.autophagyBonus;
  }

  public selectTool(tool: ToolId): void {
    if (this.selectedTool === tool) return;
    this.selectedTool = tool;
    this.emit('sfx', 'click');
    this.emitHud();
  }

  public togglePause(): void {
    if (this.screen !== 'playing') return;
    this.paused = !this.paused;
    this.emit('sfx', 'click');
    this.emitHud();
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    this.emitHud();
  }

  public toggleSpeed(): void {
    if (this.screen !== 'playing') return;
    this.speed = this.speed === 1 ? 2 : 1;
    this.emit('sfx', 'click');
    this.emitHud();
  }

  public getCellsInRadius(centerId: number, radius: number): number[] {
    const center = this.cells[centerId];
    if (!center) return [];
    const result: number[] = [];
    for (const c of this.cells) {
      const dq = c.q - center.q;
      const dr = c.r - center.r;
      const dist = (Math.abs(dq) + Math.abs(dq + dr) + Math.abs(dr)) / 2;
      if (dist <= radius) {
        result.push(c.id);
      }
    }
    return result;
  }

  public useToolAtCell(cellId: number): boolean {
    if (this.screen !== 'playing' || this.paused) return false;
    const cell = this.cells[cellId];
    if (!cell) return false;

    if (this.selectedTool === 'repair') {
      const cost = this.getRepairCost();
      if (cell.kind !== 'healthy') return false;
      if (cell.telomere >= 98 && cell.inflammation < 5) return false;
      if (this.energy < cost) return false;

      this.energy -= cost;
      cell.telomere = Math.min(100, cell.telomere + CONFIG.REPAIR_TELOMERE_AMOUNT);
      cell.inflammation = Math.max(0, cell.inflammation - CONFIG.REPAIR_INFLAMMATION_REDUCE);
      this.repairedCount++;
      this.score += 15;
      this.emit('sfx', 'repair');
      this.emit('vfx', { type: 'repair', cellId });
      this.emit('vfx', { type: 'floatingText', cellId, text: 'REPAIRED', color: '#2ee8d5' });
      this.emitHud();
      return true;
    }

    if (this.selectedTool === 'autophagy') {
      if (cell.autophagyCooldown > 0) return false;
      const gain = this.getAutophagyGain();

      if (cell.kind === 'healthy' && (cell.telomere <= CONFIG.AUTOPHAGY_TELOMERE_THRESHOLD || cell.inflammation >= 18)) {
        cell.telomere = Math.min(100, cell.telomere + 34);
        cell.inflammation = 0;
        cell.autophagyCooldown = CONFIG.AUTOPHAGY_COOLDOWN;
        this.energy = Math.min(this.maxEnergy, this.energy + gain);
        this.recycledCount++;
        this.score += 20;
        this.emit('sfx', 'autophagy');
        this.emit('vfx', { type: 'autophagy', cellId });
        this.emit('vfx', { type: 'floatingText', cellId, text: `+${gain} ATP`, color: '#6cf0a8' });
        this.emitHud();
        return true;
      }

      if (cell.kind === 'senescent') {
        // Strips inflammatory goo and yields partial ATP; weakens stubborn zombie
        cell.inflammation = Math.max(0, cell.inflammation - 50);
        cell.autophagyCooldown = CONFIG.AUTOPHAGY_COOLDOWN;
        const partialGain = Math.round(gain * 0.6);
        this.energy = Math.min(this.maxEnergy, this.energy + partialGain);
        cell.hp -= 1;
        if (cell.hp <= 0) {
          this.clearCellToRegenerate(cell);
          this.purgedCount++;
          this.score += 35;
          this.emit('vfx', { type: 'floatingText', cellId, text: `RECYCLED +${partialGain}`, color: '#6cf0a8' });
        } else {
          this.emit('vfx', { type: 'floatingText', cellId, text: `GOO CLEARED +${partialGain}`, color: '#ffb830' });
        }
        this.emit('sfx', 'autophagy');
        this.emit('vfx', { type: 'autophagy', cellId });
        this.emitHud();
        return true;
      }

      return false;
    }

    if (this.selectedTool === 'senolytic') {
      const cost = this.getSenolyticCost();
      if (this.energy < cost) return false;

      const affected = this.getCellsInRadius(cellId, 1);
      let clearedAny = 0;
      let hitHealthyOnly = true;

      for (const id of affected) {
        const c = this.cells[id];
        if (c.kind === 'senescent' || c.kind === 'rogue') {
          hitHealthyOnly = false;
          const wasRogue = c.kind === 'rogue';
          this.clearCellToRegenerate(c);
          clearedAny++;
          this.purgedCount++;
          this.score += wasRogue ? 75 : 40;
        } else if (c.kind === 'healthy') {
          c.inflammation = Math.max(0, c.inflammation - 45);
        }
      }

      this.energy -= cost;
      if (hitHealthyOnly) {
        this.stability = Math.max(0, this.stability - CONFIG.SENOLYTIC_HEALTHY_STABILITY_PENALTY);
        this.emit('vfx', { type: 'floatingText', cellId, text: 'HEALTHY HIT -3%', color: '#ff8a65' });
      } else {
        this.emit('vfx', {
          type: 'floatingText',
          cellId,
          text: clearedAny > 1 ? `PURGED x${clearedAny}` : 'PURGED',
          color: '#ffb830',
        });
      }

      this.emit('sfx', 'senolytic');
      this.emit('vfx', { type: 'senolytic', cellId, radiusCells: 1 });
      this.emitHud();
      return true;
    }

    if (this.selectedTool === 'burst') {
      if (this.burstCooldown > 0) return false;
      this.burstCooldown = CONFIG.BURST_COOLDOWN;
      this.energy = Math.min(this.maxEnergy, this.energy + CONFIG.BURST_BONUS_ENERGY);

      const affected = this.getCellsInRadius(cellId, 2);
      for (const id of affected) {
        const c = this.cells[id];
        c.stasisTimer = Math.max(c.stasisTimer, CONFIG.BURST_STASIS_DURATION);
        c.inflammation = Math.max(0, c.inflammation - 35);
      }

      this.score += 30;
      this.emit('sfx', 'burst');
      this.emit('vfx', { type: 'burst', cellId, radiusCells: 2 });
      this.emit('vfx', {
        type: 'floatingText',
        cellId,
        text: `STASIS +${CONFIG.BURST_BONUS_ENERGY} ATP`,
        color: '#62f2ff',
      });
      this.emitHud();
      return true;
    }

    return false;
  }

  private clearCellToRegenerate(cell: CellNode): void {
    cell.kind = 'regenerating';
    cell.telomere = 0;
    cell.inflammation = 0;
    cell.regenProgress = 0;
    cell.spreadTimer = 0;
    cell.hp = 1;
  }

  public step(rawDt: number): void {
    const dt = Math.min(rawDt, 0.1);
    this.simTime += dt;

    // On title screen, animate gentle ambient breathing + probe orbit only
    if (this.screen === 'title') {
      this.updateProbesVisualOnly(dt);
      return;
    }

    if (this.screen !== 'playing' || this.paused) {
      return;
    }

    const scaledDt = dt * this.speed;

    // Alert banner fade
    if (this.alertTimer > 0) {
      this.alertTimer = Math.max(0, this.alertTimer - dt);
      if (this.alertTimer === 0) {
        this.alertMessage = null;
      }
    }

    // Cooldowns
    if (this.burstCooldown > 0) {
      this.burstCooldown = Math.max(0, this.burstCooldown - scaledDt);
    }

    // Decade progression
    this.decadeElapsed += scaledDt;
    const decadeFrac = Math.min(1, this.decadeElapsed / CONFIG.DECADE_DURATION_SEC);
    this.totalAge = CONFIG.START_AGE + (this.decade - 1 + decadeFrac) * CONFIG.YEARS_PER_DECADE;

    // Division clockwork wave
    const divInterval = Math.max(
      CONFIG.MIN_DIVISION_INTERVAL,
      CONFIG.BASE_DIVISION_INTERVAL - (this.decade - 1) * 0.35
    );
    this.divisionTimer -= scaledDt;
    if (this.divisionTimer <= 0) {
      this.divisionTimer += divInterval;
      this.runDivisionCycle();
    }

    // Escalating rogue node pressure
    this.rogueEscalationTimer -= scaledDt;
    if (this.rogueEscalationTimer <= 0) {
      const nextCheck = Math.max(4.0, 9.5 - (this.decade - 1) * 0.9);
      this.rogueEscalationTimer = nextCheck;
      this.tryEscalateRogue();
    }

    // Per-cell simulation
    let healthyCount = 0;
    let senescentCount = 0;
    let rogueCount = 0;

    const spreadInterval = Math.max(
      CONFIG.ROGUE_MIN_SPREAD_INTERVAL,
      CONFIG.ROGUE_SPREAD_BASE_INTERVAL - (this.decade - 1) * 0.32
    );

    for (const cell of this.cells) {
      if (cell.stasisTimer > 0) {
        cell.stasisTimer = Math.max(0, cell.stasisTimer - scaledDt);
      }
      if (cell.autophagyCooldown > 0) {
        cell.autophagyCooldown = Math.max(0, cell.autophagyCooldown - scaledDt);
      }

      const stasisMult = cell.stasisTimer > 0 ? 0.25 : 1.0;

      if (cell.kind === 'healthy') {
        healthyCount++;
        // Natural slow telomere wear accelerated by local inflammation
        const inflWear = (cell.inflammation / 100) * 5.2;
        cell.telomere = Math.max(0, cell.telomere - (0.55 + inflWear) * this.telomereLossMult * stasisMult * scaledDt);
        cell.inflammation = Math.max(0, cell.inflammation - CONFIG.INFLAMMATION_DECAY_RATE * scaledDt);

        if (cell.telomere <= 0) {
          cell.kind = 'senescent';
          cell.inflammation = 45;
          cell.hp = this.decade >= 3 ? 2 : 1;
        }
      } else if (cell.kind === 'senescent') {
        senescentCount++;
        cell.inflammation = Math.min(100, cell.inflammation + 4.5 * stasisMult * scaledDt);

        // Leak inflammatory goo onto all neighbors
        for (const nid of cell.neighbors) {
          const nb = this.cells[nid];
          if (nb.kind === 'healthy') {
            nb.inflammation = Math.min(100, nb.inflammation + CONFIG.INFLAMMATION_LEAK_RATE * stasisMult * scaledDt);
          }
        }
      } else if (cell.kind === 'rogue') {
        rogueCount++;
        cell.inflammation = 100;
        cell.spreadTimer += scaledDt * stasisMult;

        if (cell.spreadTimer >= spreadInterval) {
          cell.spreadTimer = 0;
          this.spreadRogueFrom(cell);
        }
      } else if (cell.kind === 'regenerating') {
        // Regenerate faster when surrounded by healthy neighbors
        let healthyNeighbors = 0;
        for (const nid of cell.neighbors) {
          if (this.cells[nid].kind === 'healthy') healthyNeighbors++;
        }
        const regenSpeed = 0.24 + healthyNeighbors * 0.08;
        cell.regenProgress += regenSpeed * scaledDt;
        if (cell.regenProgress >= 1) {
          cell.kind = 'healthy';
          cell.telomere = 84 + this.rand() * 14;
          cell.inflammation = 0;
          cell.regenProgress = 0;
          cell.hp = 1;
        }
      }
    }

    // Update automated micro-probes
    this.updateProbes(scaledDt);

    // Energy regeneration
    const energyGain =
      (CONFIG.PASSIVE_ENERGY_REGEN +
        healthyCount * CONFIG.BASE_ENERGY_REGEN_PER_HEALTHY +
        this.energyRegenBonus) *
      scaledDt;
    this.energy = Math.min(this.maxEnergy, this.energy + energyGain);

    // Tissue stability balance
    const drain =
      senescentCount * CONFIG.STABILITY_DRAIN_PER_SENESCENT +
      rogueCount * CONFIG.STABILITY_DRAIN_PER_ROGUE;
    const healthyRatio = healthyCount / this.cells.length;
    const recovery = rogueCount === 0 && healthyRatio > 0.65 ? CONFIG.STABILITY_RECOVERY_MAX * healthyRatio : 0;
    this.stability = Math.max(0, Math.min(100, this.stability + (recovery - drain) * scaledDt));

    // Score passively climbs with healthy cells
    this.score += healthyCount * 0.15 * scaledDt;

    // Check game over
    if (this.stability <= 0 || (healthyCount === 0 && senescentCount + rogueCount > 0)) {
      this.stability = 0;
      this.screen = 'gameover';
      const reason =
        rogueCount >= 3
          ? 'Fast-spreading rogue mutations destabilized the tissue matrix.'
          : 'Senescent inflammatory cascades overwhelmed cellular renewal.';
      this.emitHud();
      this.emit('gameOver', {
        age: Math.floor(this.totalAge),
        decades: this.decade,
        purged: this.purgedCount,
        reason,
      });
      return;
    }

    // Check decade completion
    if (this.decadeElapsed >= CONFIG.DECADE_DURATION_SEC) {
      this.completeDecade();
      return;
    }

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private runDivisionCycle(): void {
    const baseLoss = (CONFIG.BASE_TELOMERE_LOSS_PER_DIVISION + (this.decade - 1) * 1.4) * this.telomereLossMult;
    this.emit('vfx', { type: 'divisionWave' });

    for (const cell of this.cells) {
      if (cell.kind !== 'healthy') continue;
      const stasisMult = cell.stasisTimer > 0 ? 0.25 : 1.0;
      const loss = baseLoss * (0.8 + this.rand() * 0.4) * stasisMult;
      cell.telomere = Math.max(0, cell.telomere - loss);

      if (cell.telomere <= 12 && this.rand() < 0.55) {
        cell.kind = 'senescent';
        cell.telomere = 0;
        cell.inflammation = 45;
        cell.hp = this.decade >= 3 ? 2 : 1;
      }
    }
  }

  private tryEscalateRogue(): void {
    // Pick the most inflamed senescent cell (or in Decade 2+ a heavily frayed cell if none)
    let candidate: CellNode | null = null;
    for (const c of this.cells) {
      if (c.kind === 'senescent' && c.stasisTimer <= 0) {
        if (!candidate || c.inflammation > candidate.inflammation) {
          candidate = c;
        }
      }
    }

    if (candidate && (candidate.inflammation >= 72 || this.decade >= 2)) {
      candidate.kind = 'rogue';
      candidate.hp = this.decade >= 3 ? 2 : 1;
      candidate.spreadTimer = 0;
      this.triggerAlert('ROGUE NODE MUTATION DETECTED');
      this.emit('sfx', 'rogueAlert');
      this.emit('vfx', { type: 'rogueSpawn', cellId: candidate.id });
    }
  }

  private spreadRogueFrom(source: CellNode): void {
    // Prefer healthy or senescent neighbors not in stasis
    const targets = source.neighbors
      .map((id) => this.cells[id])
      .filter((c) => (c.kind === 'healthy' || c.kind === 'senescent') && c.stasisTimer <= 0);

    if (targets.length === 0) return;
    const chosen = targets[Math.floor(this.rand() * targets.length)];
    if (chosen.kind === 'healthy' && chosen.telomere > 55) {
      // High telomere caps resist direct rogue conversion once, turning senescent instead
      chosen.kind = 'senescent';
      chosen.telomere = 0;
      chosen.inflammation = 80;
    } else {
      chosen.kind = 'rogue';
      chosen.telomere = 0;
      chosen.inflammation = 100;
      chosen.spreadTimer = 0;
      chosen.hp = 1;
      this.triggerAlert('ROGUE CLUSTER SPREADING');
      this.emit('sfx', 'rogueAlert');
      this.emit('vfx', { type: 'rogueSpawn', cellId: chosen.id });
    }
  }

  private updateProbesVisualOnly(dt: number): void {
    for (const p of this.probes) {
      p.angle += p.speed * dt;
      if (p.beamTimer > 0) p.beamTimer = Math.max(0, p.beamTimer - dt);
    }
  }

  private updateProbes(dt: number): void {
    const fireInterval = Math.max(1.1, CONFIG.PROBE_BASE_FIRE_INTERVAL * this.probeFireMult);

    for (const p of this.probes) {
      p.angle += p.speed * dt;
      if (p.beamTimer > 0) {
        p.beamTimer = Math.max(0, p.beamTimer - dt);
      }

      p.fireCooldown -= dt;
      if (p.fireCooldown <= 0) {
        const target = this.pickProbeTarget();
        if (target) {
          p.fireCooldown = fireInterval;
          p.targetCellId = target.id;
          p.beamTimer = 0.28;

          const wasRogue = target.kind === 'rogue';
          target.hp -= 1;
          if (target.hp <= 0) {
            this.clearCellToRegenerate(target);
            this.purgedCount++;
            this.score += wasRogue ? 60 : 30;
            this.emit('vfx', {
              type: 'floatingText',
              cellId: target.id,
              text: 'PROBE PURGE',
              color: '#ffb830',
            });
          } else {
            target.inflammation = Math.max(0, target.inflammation - 35);
          }

          this.emit('sfx', 'probeZap');
          this.emit('vfx', {
            type: 'probeZap',
            cellId: target.id,
            fromX: p.x,
            fromY: p.y,
          });
        } else {
          p.fireCooldown = 0.4;
        }
      }
    }
  }

  private pickProbeTarget(): CellNode | null {
    // Priority 1: Rogue nodes (most dangerous / stubborn)
    let bestRogue: CellNode | null = null;
    for (const c of this.cells) {
      if (c.kind === 'rogue') {
        if (!bestRogue || c.spreadTimer > bestRogue.spreadTimer) {
          bestRogue = c;
        }
      }
    }
    if (bestRogue) return bestRogue;

    // Priority 2: Most inflamed senescent cell
    let bestSenescent: CellNode | null = null;
    for (const c of this.cells) {
      if (c.kind === 'senescent') {
        if (!bestSenescent || c.inflammation > bestSenescent.inflammation) {
          bestSenescent = c;
        }
      }
    }
    return bestSenescent;
  }

  public completeDecade(): void {
    if (this.screen !== 'playing') return;
    this.screen = 'upgrade';
    this.decadeElapsed = CONFIG.DECADE_DURATION_SEC;
    this.totalAge = CONFIG.START_AGE + this.decade * CONFIG.YEARS_PER_DECADE;
    this.score += 150 * this.decade;
    this.emit('sfx', 'decade');

    const options = this.buildUpgradeOptions();
    this.emitHud();
    this.emit('decadeComplete', this.decade, options);
  }

  private buildUpgradeOptions(): UpgradeOption[] {
    const options: UpgradeOption[] = [];

    if (this.probes.length < CONFIG.MAX_PROBES) {
      options.push({
        id: 'deploy_probe',
        tag: `Automated Drone (${this.probes.length}/${CONFIG.MAX_PROBES})`,
        title: 'Deploy Micro-Probe',
        description:
          'Launch an orbiting clockwork probe that automatically targets and clears stubborn rogue nodes and senescent cells.',
        cta: 'Deploy Probe',
        apply: () => {
          this.addProbe();
        },
      });
    } else {
      options.push({
        id: 'overclock_probes',
        tag: 'Probe Fleet',
        title: 'Overclock Micro-Probes',
        description: 'Boost all active micro-probe targeting cadence by 25% for faster rogue suppression.',
        cta: 'Overclock',
        apply: () => {
          this.probeFireMult *= 0.78;
        },
      });
    }

    const pool: UpgradeOption[] = [
      {
        id: 'telomerase_shield',
        tag: 'DNA Resilience',
        title: 'Telomerase Stabilizer',
        description: 'Reduces telomere cap fraying during cellular divisions by 18% and restores +15% Tissue Stability.',
        cta: 'Install',
        apply: () => {
          this.telomereLossMult *= 0.82;
          this.stability = Math.min(100, this.stability + 15);
        },
      },
      {
        id: 'atp_capacitor',
        tag: 'Metabolic Reserve',
        title: 'ATP Flux Capacitor',
        description: 'Increases max Repair Energy by +25, boosts passive regeneration, and refills +35 ATP immediately.',
        cta: 'Upgrade',
        apply: () => {
          this.maxEnergy += 25;
          this.energyRegenBonus += 1.6;
          this.energy = Math.min(this.maxEnergy, this.energy + 35);
        },
      },
      {
        id: 'senolytic_precision',
        tag: 'Targeted Cleanup',
        title: 'Senolytic Tuning',
        description: 'Reduces Senolytic Pulse energy cost by 4 ATP and boosts Autophagy recycle yield by +6 ATP.',
        cta: 'Calibrate',
        apply: () => {
          this.senolyticCostDiscount += 4;
          this.autophagyBonus += 6;
        },
      },
      {
        id: 'probe_overclock_alt',
        tag: 'Automation',
        title: 'Probe Resonator',
        description: 'Increases micro-probe fire rate by 22% (and deploys 1 probe if none are active yet).',
        cta: 'Enhance',
        apply: () => {
          if (this.probes.length === 0) this.addProbe();
          this.probeFireMult *= 0.8;
        },
      },
    ];

    // Pick 2 distinct upgrades from pool
    const startIdx = this.decade % pool.length;
    options.push(pool[startIdx]);
    options.push(pool[(startIdx + 1) % pool.length]);
    return options;
  }

  public chooseUpgrade(option: UpgradeOption): void {
    if (this.screen !== 'upgrade') return;
    option.apply();
    this.decade += 1;
    this.decadeElapsed = 0;
    this.screen = 'playing';
    this.divisionTimer = 3.0;
    this.rogueEscalationTimer = Math.max(4.0, 7.5 - this.decade * 0.5);
    this.burstCooldown = Math.max(0, this.burstCooldown - 5);
    this.emit('sfx', 'click');
    this.emitHud();
  }

  private triggerAlert(msg: string): void {
    this.alertMessage = msg;
    this.alertTimer = 3.4;
  }

  public getSnapshot(): HudSnapshot {
    let healthyCount = 0;
    let senescentCount = 0;
    let rogueCount = 0;
    for (const c of this.cells) {
      if (c.kind === 'healthy') healthyCount++;
      else if (c.kind === 'senescent') senescentCount++;
      else if (c.kind === 'rogue') rogueCount++;
    }

    return {
      screen: this.screen,
      decade: this.decade,
      age: Math.floor(this.totalAge),
      decadeProgress: Math.min(1, this.decadeElapsed / CONFIG.DECADE_DURATION_SEC),
      energy: Math.floor(this.energy),
      maxEnergy: this.maxEnergy,
      stability: Math.round(this.stability),
      healthyCount,
      senescentCount,
      rogueCount,
      probeCount: this.probes.length,
      purgedCount: this.purgedCount,
      score: Math.floor(this.score),
      selectedTool: this.selectedTool,
      burstCooldown: this.burstCooldown,
      burstMaxCooldown: CONFIG.BURST_COOLDOWN,
      repairCost: this.getRepairCost(),
      senolyticCost: this.getSenolyticCost(),
      autophagyGain: this.getAutophagyGain(),
      paused: this.paused,
      speed: this.speed,
      alertMessage: this.alertMessage,
    };
  }

  public emitHud(): void {
    this.emit('hud', this.getSnapshot());
  }
}
