import { bioAudio } from './audio';
import { ARMOR_COLORS, ARMOR_SHAPES, COLORS, getWaveConfig, UNIT_CONFIG } from './config';
import {
  ArmorShape,
  ComplementRing,
  CytokineWave,
  FloatingText,
  ImmuneUnit,
  PanelId,
  PanelStatus,
  Particle,
  Pathogen,
  ScreenState,
  SkinBreach,
  UnitType,
  WaveConfig,
} from './types';

export interface SimCallbacks {
  onBanner: (text: string, alert?: boolean) => void;
  onWaveClear: (wave: number) => void;
  onVictory: () => void;
  onGameOver: () => void;
}

export class ImmuneSimulation {
  public screen: ScreenState = 'title';
  public score = 0;
  public bestScore = 0;
  public wave = 1;
  public endless = false;
  public integrity = 100; // 0..100
  public fever = 14; // 0..100 (maps to 36.6°C .. 41.6°C)
  public atp = 100; // 0..100 resource for summoning
  public selectedUnit: UnitType = 'macrophage';
  public selectedArmor: ArmorShape = 'triangle';
  public time = 0;

  public breaches: SkinBreach[] = [];
  public complementRings: ComplementRing[] = [];
  public pathogens: Pathogen[] = [];
  public units: ImmuneUnit[] = [];
  public cytokines: CytokineWave[] = [];
  public particles: Particle[] = [];
  public floatingTexts: FloatingText[] = [];

  public panels: Record<PanelId, PanelStatus> = {
    skin: this.createPanelStatus(),
    frontline: this.createPanelStatus(),
    lymph: this.createPanelStatus(),
    treg: this.createPanelStatus(),
  };

  public unitCooldowns: Record<UnitType, number> = {
    macrophage: 0,
    neutrophil: 0,
    antibody: 0,
    treg: 0,
  };

  private nextId = 1;
  private waveConfig: WaveConfig = getWaveConfig(1);
  private spawnedInWave = 0;
  private clearedInWave = 0;
  private spawnTimer = 0.8;
  private breachTimer = 2.0;
  private cytokineTimer = 3.0;
  private mutationTimer = 5.5;
  private necrosisCooldown = 4.0;
  private waveTransitionTimer = 0;
  private callbacks: SimCallbacks;

  constructor(callbacks: SimCallbacks) {
    this.callbacks = callbacks;
    this.seedAmbientScene();
  }

  private createPanelStatus(): PanelStatus {
    return {
      necrosis: false,
      necrosisTimer: 0,
      stabilizeProgress: 0,
      biolumPulse: 0,
      biolumColor: COLORS.cyan,
      flashDanger: 0,
    };
  }

  private seedAmbientScene(): void {
    this.breaches = [];
    this.complementRings = [];
    this.pathogens = [];
    this.units = [];
    this.cytokines = [];
    this.particles = [];
    this.floatingTexts = [];

    // Seed decorative living entities so title screen is rich and alive
    for (let i = 0; i < 3; i++) {
      this.units.push({
        id: this.nextId++,
        panel: 'frontline',
        type: i === 0 ? 'macrophage' : i === 1 ? 'neutrophil' : 'antibody',
        nx: 0.25 + i * 0.25,
        ny: 0.45 + (i % 2) * 0.2,
        vx: (i % 2 === 0 ? 1 : -1) * 0.04,
        vy: 0.03,
        life: 99,
        maxLife: 99,
        radius: 0.055,
        actionCooldown: 0,
        armorMatch: 'triangle',
        pulsePhase: i * 1.8,
        engulfCount: 0,
      });
    }
    for (let i = 0; i < 3; i++) {
      this.units.push({
        id: this.nextId++,
        panel: 'treg',
        type: 'treg',
        nx: 0.25 + i * 0.25,
        ny: 0.55,
        vx: 0.03,
        vy: -0.02,
        life: 99,
        maxLife: 99,
        radius: 0.05,
        actionCooldown: 0,
        pulsePhase: i * 2.1,
        engulfCount: 0,
      });
    }
    for (let i = 0; i < 4; i++) {
      this.pathogens.push({
        id: this.nextId++,
        panel: i < 2 ? 'skin' : 'frontline',
        kind: i % 2 === 0 ? 'bacteria' : 'virus',
        nx: 0.2 + i * 0.2,
        ny: 0.52,
        vx: 0.035,
        vy: 0.025,
        hp: 2,
        maxHp: 2,
        radius: 0.035,
        tagged: i === 1,
        armor: i === 3 ? 'triangle' : null,
        armorHp: i === 3 ? 1 : 0,
        wobblePhase: i * 1.4,
        hitFlash: 0,
        mutatedRecently: 0,
      });
    }
  }

  public startNewGame(): void {
    this.screen = 'playing';
    this.score = 0;
    this.wave = 1;
    this.endless = false;
    this.integrity = 100;
    this.fever = 15;
    this.atp = 100;
    this.selectedUnit = 'macrophage';
    this.selectedArmor = 'triangle';
    this.breaches = [];
    this.complementRings = [];
    this.pathogens = [];
    this.units = [];
    this.cytokines = [];
    this.particles = [];
    this.floatingTexts = [];
    this.panels = {
      skin: this.createPanelStatus(),
      frontline: this.createPanelStatus(),
      lymph: this.createPanelStatus(),
      treg: this.createPanelStatus(),
    };
    this.unitCooldowns = { macrophage: 0, neutrophil: 0, antibody: 0, treg: 0 };
    this.setupWave(1);

    // Give the player a helpful starting Macrophage and Treg so panels immediately feel active
    this.spawnUnitInternal('frontline', 'macrophage', 0.42, 0.56);
    this.spawnUnitInternal('treg', 'treg', 0.5, 0.58);
  }

  public startEndless(): void {
    this.endless = true;
    this.screen = 'playing';
    this.integrity = Math.min(100, this.integrity + 35);
    this.fever = Math.max(15, this.fever - 25);
    this.atp = 100;
    this.setupWave(this.wave + 1);
  }

  private setupWave(waveNum: number): void {
    this.wave = waveNum;
    this.waveConfig = getWaveConfig(waveNum);
    this.spawnedInWave = 0;
    this.clearedInWave = 0;
    this.spawnTimer = 0.7;
    this.breachTimer = 1.2;
    this.cytokineTimer = 2.6;
    this.mutationTimer = Math.max(3.5, 6.2 - waveNum * 0.45);
    this.waveTransitionTimer = 0;

    // Open initial breach on wave start
    this.createBreach();
    this.callbacks.onBanner(`Wave ${waveNum} — ${this.waveConfig.name}`);
  }

  public getClearancePercent(): number {
    if (this.waveConfig.totalSpawns <= 0) return 0;
    return Math.min(100, Math.round((this.clearedInWave / this.waveConfig.totalSpawns) * 100));
  }

  public getFeverCelsius(): number {
    // 0..100 -> 36.5°C .. 41.5°C
    return 36.5 + (this.fever / 100) * 5.0;
  }

  public getNecrosisPanels(): PanelId[] {
    return (Object.keys(this.panels) as PanelId[]).filter((id) => this.panels[id].necrosis);
  }

  public getArmoredCounts(): Record<ArmorShape, number> {
    const counts: Record<ArmorShape, number> = { triangle: 0, circle: 0, diamond: 0 };
    for (const p of this.pathogens) {
      if (p.armor) counts[p.armor]++;
    }
    return counts;
  }

  public step(dt: number): void {
    const clampedDt = Math.min(0.05, Math.max(0.001, dt));
    this.time += clampedDt;

    if (this.screen !== 'playing') {
      this.stepAmbient(clampedDt);
      return;
    }

    // Regenerate ATP
    this.atp = Math.min(100, this.atp + 12.5 * clampedDt);

    // Tick unit cooldowns
    for (const k of Object.keys(this.unitCooldowns) as UnitType[]) {
      if (this.unitCooldowns[k] > 0) {
        this.unitCooldowns[k] = Math.max(0, this.unitCooldowns[k] - clampedDt);
      }
    }

    // Tick panel pulses & necrosis timers
    for (const id of Object.keys(this.panels) as PanelId[]) {
      const st = this.panels[id];
      if (st.biolumPulse > 0) st.biolumPulse = Math.max(0, st.biolumPulse - clampedDt * 1.45);
      if (st.flashDanger > 0) st.flashDanger = Math.max(0, st.flashDanger - clampedDt * 2.2);
      if (st.necrosis) {
        st.necrosisTimer += clampedDt;
        // Passive stabilization when fever & integrity are healthy
        if (this.fever < 62 && this.integrity > 35) {
          st.stabilizeProgress += clampedDt * 0.14;
          if (st.stabilizeProgress >= 1) {
            this.clearNecrosis(id);
          }
        }
        // Necrosis slowly drains integrity
        this.integrity = Math.max(0, this.integrity - 1.35 * clampedDt);
      }
    }

    // Wave transition pause
    if (this.waveTransitionTimer > 0) {
      this.waveTransitionTimer -= clampedDt;
      if (this.waveTransitionTimer <= 0) {
        this.setupWave(this.wave + 1);
      }
    } else {
      this.updateSpawners(clampedDt);
    }

    this.updateBreaches(clampedDt);
    this.updateComplementRings(clampedDt);
    this.updatePathogens(clampedDt);
    this.updateUnits(clampedDt);
    this.updateCytokines(clampedDt);
    this.updateParticlesAndText(clampedDt);
    this.updateSystemHomeostasis(clampedDt);
    this.checkWaveAndEndState();
  }

  private stepAmbient(dt: number): void {
    for (const p of this.pathogens) {
      p.wobblePhase += dt * 3;
      p.nx += p.vx * dt;
      p.ny += p.vy * dt;
      if (p.nx < 0.1 || p.nx > 0.9) p.vx *= -1;
      if (p.ny < 0.28 || p.ny > 0.88) p.vy *= -1;
    }
    for (const u of this.units) {
      u.pulsePhase += dt * 2.6;
      u.nx += u.vx * dt;
      u.ny += u.vy * dt;
      if (u.nx < 0.12 || u.nx > 0.88) u.vx *= -1;
      if (u.ny < 0.28 || u.ny > 0.86) u.vy *= -1;
    }
  }

  private updateSpawners(dt: number): void {
    // Open skin breaches periodically
    this.breachTimer -= dt;
    if (this.breachTimer <= 0 && this.breaches.length < this.waveConfig.maxBreaches) {
      this.createBreach();
      this.breachTimer = Math.max(3.4, 6.2 - this.wave * 0.5);
    }

    // Spawn pathogens from breaches (or top of skin panel)
    if (this.spawnedInWave < this.waveConfig.totalSpawns) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0) {
        this.spawnWavePathogen();
        this.spawnTimer = this.waveConfig.spawnInterval * (0.82 + Math.random() * 0.36);
      }
    }

    // Mid-battle mutation: give an unarmored pathogen temporary geometric armor
    this.mutationTimer -= dt;
    if (this.mutationTimer <= 0) {
      this.mutationTimer = Math.max(3.8, 7.2 - this.wave * 0.55);
      const candidates = this.pathogens.filter((p) => !p.armor && p.panel === 'frontline');
      if (candidates.length > 0 && Math.random() < this.waveConfig.armorChance + 0.15) {
        const target = candidates[Math.floor(Math.random() * candidates.length)];
        const shape = ARMOR_SHAPES[Math.floor(Math.random() * ARMOR_SHAPES.length)];
        target.armor = shape;
        target.armorHp = 1;
        target.mutatedRecently = 1.0;
        this.addFloatingText(target.panel, target.nx, target.ny - 0.05, 'MUTATED!', ARMOR_COLORS[shape]);
        this.spawnBurst(target.panel, target.nx, target.ny, ARMOR_COLORS[shape], 8, true);
      }
    }

    // Cytokine storm wave spawner (driven by wave intensity + viral load)
    const viralCount = this.pathogens.filter((p) => p.kind === 'virus').length;
    const rate = this.waveConfig.cytokineRate + viralCount * 0.08;
    this.cytokineTimer -= dt * rate;
    if (this.cytokineTimer <= 0 && this.cytokines.length < 7) {
      this.spawnCytokineWave(0.65 + Math.random() * 0.55);
      this.cytokineTimer = 3.2;
    }
  }

  private createBreach(): void {
    // Spread breaches across the upper epithelial wall of Panel 1
    let nx = 0.18 + Math.random() * 0.64;
    for (let tries = 0; tries < 6; tries++) {
      const candidate = 0.16 + Math.random() * 0.68;
      if (this.breaches.every((b) => Math.abs(b.nx - candidate) > 0.16)) {
        nx = candidate;
        break;
      }
    }
    this.breaches.push({
      id: this.nextId++,
      nx,
      ny: 0.29,
      severity: 0.7 + Math.random() * 0.3,
      sealProgress: 0,
      pulsePhase: Math.random() * Math.PI * 2,
    });
  }

  private spawnWavePathogen(): void {
    this.spawnedInWave++;
    const kind = Math.random() < this.waveConfig.virusRatio ? 'virus' : 'bacteria';
    const breach = this.breaches.length > 0
      ? this.breaches[Math.floor(Math.random() * this.breaches.length)]
      : null;

    const nx = breach ? breach.nx + (Math.random() - 0.5) * 0.06 : 0.2 + Math.random() * 0.6;
    const ny = breach ? breach.ny + 0.04 : 0.32;

    const hasArmor = Math.random() < this.waveConfig.armorChance * 0.65;
    const armor = hasArmor ? ARMOR_SHAPES[Math.floor(Math.random() * ARMOR_SHAPES.length)] : null;
    const maxHp = kind === 'bacteria' ? 2.4 : 1.9;

    this.pathogens.push({
      id: this.nextId++,
      panel: 'skin',
      kind,
      nx: Math.max(0.1, Math.min(0.9, nx)),
      ny,
      vx: (Math.random() - 0.5) * 0.08,
      vy: 0.085 + Math.random() * 0.045,
      hp: maxHp,
      maxHp,
      radius: kind === 'bacteria' ? 0.036 : 0.032,
      tagged: false,
      armor,
      armorHp: armor ? 1 : 0,
      wobblePhase: Math.random() * Math.PI * 2,
      hitFlash: 0,
      mutatedRecently: 0,
    });
  }

  private spawnCytokineWave(intensity: number): void {
    const angle = Math.random() * Math.PI * 2;
    this.cytokines.push({
      id: this.nextId++,
      nx: 0.18 + Math.random() * 0.64,
      ny: 0.3 + Math.random() * 0.54,
      vx: Math.cos(angle) * 0.055,
      vy: Math.sin(angle) * 0.055,
      intensity,
      radius: 0.042 + intensity * 0.014,
      phase: Math.random() * Math.PI * 2,
    });
  }

  private updateBreaches(dt: number): void {
    for (const b of this.breaches) {
      b.pulsePhase += dt * 4.2;
      // Open breaches slowly wear tissue integrity
      this.integrity = Math.max(0, this.integrity - 0.32 * b.severity * dt);
    }
  }

  private updateComplementRings(dt: number): void {
    for (let i = this.complementRings.length - 1; i >= 0; i--) {
      const r = this.complementRings[i];
      r.radius += dt * 0.42;
      r.alpha = Math.max(0, 1 - r.radius / r.maxRadius);

      // Tag any pathogen inside the skin panel touched by the complement ring
      for (const p of this.pathogens) {
        if (p.panel !== 'skin' || p.tagged) continue;
        const dist = Math.hypot(p.nx - r.nx, p.ny - r.ny);
        if (dist <= r.radius + p.radius) {
          p.tagged = true;
          this.score += 10;
          this.addFloatingText('skin', p.nx, p.ny - 0.04, 'C3b TAG', COLORS.cyan);
        }
      }

      if (r.radius >= r.maxRadius) {
        this.complementRings.splice(i, 1);
      }
    }
  }

  private updatePathogens(dt: number): void {
    for (let i = this.pathogens.length - 1; i >= 0; i--) {
      const p = this.pathogens[i];
      p.wobblePhase += dt * (p.kind === 'virus' ? 5.2 : 3.4);
      if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt * 4);
      if (p.mutatedRecently > 0) p.mutatedRecently = Math.max(0, p.mutatedRecently - dt * 1.4);

      if (p.panel === 'skin') {
        p.nx += p.vx * dt + Math.sin(p.wobblePhase) * 0.015 * dt;
        p.ny += p.vy * dt;
        if (p.nx < 0.09 || p.nx > 0.91) p.vx *= -1;

        // Migrates from Skin barrier into Frontline Tactics battlefield
        if (p.ny > 0.92) {
          p.panel = 'frontline';
          p.nx = 0.08 + Math.random() * 0.14;
          p.ny = 0.28 + Math.random() * 0.56;
          p.vx = 0.045 + Math.random() * 0.05;
          p.vy = (Math.random() - 0.5) * 0.06;
        }
      } else if (p.panel === 'frontline') {
        p.nx += p.vx * dt + Math.cos(p.wobblePhase) * 0.018 * dt;
        p.ny += p.vy * dt + Math.sin(p.wobblePhase * 0.8) * 0.018 * dt;

        if (p.nx < 0.08) {
          p.nx = 0.08;
          p.vx = Math.abs(p.vx);
        } else if (p.nx > 0.92) {
          p.nx = 0.92;
          p.vx = -Math.abs(p.vx);
        }
        if (p.ny < 0.24) {
          p.ny = 0.24;
          p.vy = Math.abs(p.vy);
        } else if (p.ny > 0.9) {
          p.ny = 0.9;
          p.vy = -Math.abs(p.vy);
        }

        // Active pathogens in frontline tissue deal steady damage & raise mild fever
        const dmg = (p.kind === 'virus' ? 0.55 : 0.45) * (p.armor ? 1.25 : 1);
        this.integrity = Math.max(0, this.integrity - dmg * dt);
        this.fever = Math.min(100, this.fever + (p.kind === 'virus' ? 0.35 : 0.2) * dt);
      }
    }
  }

  private updateUnits(dt: number): void {
    for (let i = this.units.length - 1; i >= 0; i--) {
      const u = this.units[i];
      u.life -= dt;
      u.pulsePhase += dt * 4;
      if (u.actionCooldown > 0) u.actionCooldown -= dt;

      if (u.life <= 0) {
        this.units.splice(i, 1);
        continue;
      }

      // Necrotic panel suppresses units inside it
      if (this.panels[u.panel].necrosis) continue;

      if (u.type === 'macrophage') {
        this.updateMacrophage(u, dt);
      } else if (u.type === 'neutrophil') {
        this.updateNeutrophil(u, dt);
      } else if (u.type === 'antibody') {
        this.updateAntibody(u, dt);
      } else if (u.type === 'treg') {
        this.updateTreg(u, dt);
      }
    }
  }

  private updateMacrophage(u: ImmuneUnit, dt: number): void {
    // Seek nearest pathogen in same panel (prefer tagged & unarmored)
    let best: Pathogen | null = null;
    let bestScore = Infinity;
    for (const p of this.pathogens) {
      if (p.panel !== u.panel) continue;
      const d = Math.hypot(p.nx - u.nx, p.ny - u.ny);
      const weight = (p.tagged ? 0.55 : 1.0) * (p.armor ? 2.2 : 1.0);
      if (d * weight < bestScore) {
        bestScore = d * weight;
        best = p;
      }
    }

    if (best) {
      const dx = best.nx - u.nx;
      const dy = best.ny - u.ny;
      const dist = Math.hypot(dx, dy) || 0.001;
      const speed = 0.22;
      u.nx += (dx / dist) * speed * dt;
      u.ny += (dy / dist) * speed * dt;

      if (dist < u.radius + best.radius + 0.015 && u.actionCooldown <= 0) {
        const dmg = best.armor ? 0.28 : best.tagged ? 2.6 : 1.35;
        best.hp -= dmg;
        best.hitFlash = 1;
        u.actionCooldown = 0.42;
        if (best.armor) {
          this.addFloatingText(u.panel, best.nx, best.ny - 0.04, 'ARMORED!', ARMOR_COLORS[best.armor]);
        } else if (best.hp <= 0) {
          this.eliminatePathogen(best, 'engulf');
          u.engulfCount++;
          this.integrity = Math.min(100, this.integrity + 0.6);
        } else {
          bioAudio.playEngulf();
        }
      }
    } else {
      // Gentle patrol
      u.nx += Math.cos(u.pulsePhase * 0.4) * 0.03 * dt;
      u.ny += Math.sin(u.pulsePhase * 0.35) * 0.03 * dt;
    }
    this.clampToPanel(u);
  }

  private updateNeutrophil(u: ImmuneUnit, dt: number): void {
    // Fast hunter that releases area NET bursts
    let target: Pathogen | null = null;
    let minD = Infinity;
    for (const p of this.pathogens) {
      if (p.panel !== u.panel) continue;
      const d = Math.hypot(p.nx - u.nx, p.ny - u.ny);
      if (d < minD) {
        minD = d;
        target = p;
      }
    }

    if (target) {
      const dx = target.nx - u.nx;
      const dy = target.ny - u.ny;
      const dist = Math.hypot(dx, dy) || 0.001;
      u.nx += (dx / dist) * 0.31 * dt;
      u.ny += (dy / dist) * 0.31 * dt;

      if (dist < 0.14 && u.actionCooldown <= 0) {
        // NET Burst! Clears cluster in radius 0.19
        u.actionCooldown = 1.15;
        bioAudio.playNeutrophilBurst();
        this.spawnBurst(u.panel, u.nx, u.ny, COLORS.amber, 14, true);

        let hits = 0;
        for (let j = this.pathogens.length - 1; j >= 0; j--) {
          const p = this.pathogens[j];
          if (p.panel !== u.panel) continue;
          if (Math.hypot(p.nx - u.nx, p.ny - u.ny) <= 0.19) {
            const dmg = p.armor ? 0.55 : p.tagged ? 3.2 : 2.1;
            p.hp -= dmg;
            p.hitFlash = 1;
            hits++;
            if (p.hp <= 0) {
              this.eliminatePathogen(p, 'net');
            }
          }
        }
        if (hits > 0) {
          // NET bursts raise local inflammation slightly
          this.fever = Math.min(100, this.fever + 2.2);
          if (Math.random() < 0.45 && this.cytokines.length < 7) {
            this.spawnCytokineWave(0.8);
          }
        }
      }
    } else {
      u.nx += Math.sin(u.pulsePhase * 0.6) * 0.04 * dt;
      u.ny += Math.cos(u.pulsePhase * 0.5) * 0.04 * dt;
    }
    this.clampToPanel(u);
  }

  private updateAntibody(u: ImmuneUnit, dt: number): void {
    const matchShape = u.armorMatch ?? this.selectedArmor;

    // Seek matching armored pathogen first, otherwise any pathogen
    let target: Pathogen | null = null;
    let bestScore = Infinity;
    for (const p of this.pathogens) {
      if (p.panel !== u.panel) continue;
      const d = Math.hypot(p.nx - u.nx, p.ny - u.ny);
      const priority = p.armor === matchShape ? 0.2 : p.armor ? 1.5 : 0.9;
      if (d * priority < bestScore) {
        bestScore = d * priority;
        target = p;
      }
    }

    if (target) {
      const dx = target.nx - u.nx;
      const dy = target.ny - u.ny;
      const dist = Math.hypot(dx, dy) || 0.001;
      u.nx += (dx / dist) * 0.38 * dt;
      u.ny += (dy / dist) * 0.38 * dt;

      if (dist < u.radius + target.radius + 0.02) {
        if (target.armor && target.armor === matchShape) {
          // MATCHING ANTIBODY ARMOR PIERCE! Neon bioluminescent pulse + deep bass thrum!
          const armorColor = ARMOR_COLORS[matchShape];
          target.armor = null;
          target.armorHp = 0;
          target.tagged = true;
          target.hp -= 1.4;
          target.hitFlash = 1;

          // Trigger panel-wide neon bioluminescent pulse!
          this.panels[u.panel].biolumPulse = 1.0;
          this.panels[u.panel].biolumColor = armorColor;
          this.panels.lymph.biolumPulse = 0.85;
          this.panels.lymph.biolumColor = armorColor;

          bioAudio.playArmorPierce();
          this.score += 75;
          this.atp = Math.min(100, this.atp + 10);
          this.spawnBurst(u.panel, target.nx, target.ny, armorColor, 20, true);
          this.addFloatingText(u.panel, target.nx, target.ny - 0.05, 'ARMOR PIERCED! +75', armorColor);

          if (target.hp <= 0) {
            this.eliminatePathogen(target, 'antibody');
          }
          u.life = 0;
        } else if (!target.armor) {
          // Neutralize unarmored virus/bacteria cleanly
          target.hp -= target.kind === 'virus' ? 2.4 : 1.5;
          target.tagged = true;
          target.hitFlash = 1;
          this.spawnBurst(u.panel, target.nx, target.ny, COLORS.magenta, 8, false);
          if (target.hp <= 0) {
            this.eliminatePathogen(target, 'antibody');
          } else {
            bioAudio.playComplementPop();
          }
          u.life = 0;
        } else {
          // Mismatched armor bounces off with hint
          this.addFloatingText(u.panel, target.nx, target.ny - 0.05, 'MATCH SHAPE IN HUB', COLORS.coral);
          u.life = 0;
        }
      }
    } else {
      u.nx += Math.cos(u.pulsePhase * 0.7) * 0.05 * dt;
      u.ny += Math.sin(u.pulsePhase * 0.7) * 0.05 * dt;
    }
    this.clampToPanel(u);
  }

  private updateTreg(u: ImmuneUnit, dt: number): void {
    // Calm fever steadily while active
    this.fever = Math.max(8, this.fever - 2.4 * dt);

    // Seek nearest cytokine wave in Treg panel
    if (u.panel === 'treg' && this.cytokines.length > 0) {
      let best: CytokineWave | null = null;
      let minD = Infinity;
      for (const c of this.cytokines) {
        const d = Math.hypot(c.nx - u.nx, c.ny - u.ny);
        if (d < minD) {
          minD = d;
          best = c;
        }
      }
      if (best) {
        const dx = best.nx - u.nx;
        const dy = best.ny - u.ny;
        const dist = Math.hypot(dx, dy) || 0.001;
        u.nx += (dx / dist) * 0.25 * dt;
        u.ny += (dy / dist) * 0.25 * dt;

        if (dist < u.radius + best.radius + 0.025 && u.actionCooldown <= 0) {
          best.intensity -= 0.75;
          u.actionCooldown = 0.55;
          this.fever = Math.max(8, this.fever - 5.5);
          this.spawnBurst('treg', best.nx, best.ny, COLORS.lime, 10, true);
          bioAudio.playStabilize();

          if (best.intensity <= 0.15) {
            const idx = this.cytokines.indexOf(best);
            if (idx >= 0) this.cytokines.splice(idx, 1);
            this.score += 35;
            this.atp = Math.min(100, this.atp + 6);
            this.addFloatingText('treg', best.nx, best.ny - 0.04, 'CALMED +35', COLORS.lime);
          }
        }
      }
    } else {
      u.nx += Math.cos(u.pulsePhase * 0.45) * 0.03 * dt;
      u.ny += Math.sin(u.pulsePhase * 0.45) * 0.03 * dt;
    }
    this.clampToPanel(u);
  }

  private updateCytokines(dt: number): void {
    for (const c of this.cytokines) {
      c.phase += dt * 4.5;
      c.nx += c.vx * dt;
      c.ny += c.vy * dt;
      if (c.nx < 0.1 || c.nx > 0.9) c.vx *= -1;
      if (c.ny < 0.24 || c.ny > 0.88) c.vy *= -1;

      // Active cytokine storms push fever upward
      this.fever = Math.min(100, this.fever + 1.05 * c.intensity * dt);
    }
  }

  private updateSystemHomeostasis(dt: number): void {
    // Natural mild fever cooling if no cytokines exist
    if (this.cytokines.length === 0) {
      this.fever = Math.max(12, this.fever - 1.2 * dt);
    }

    // High fever damages tissue integrity directly
    if (this.fever > 75) {
      this.integrity = Math.max(0, this.integrity - ((this.fever - 70) * 0.075) * dt);
    }

    // Localized Necrosis trigger when Tissue Integrity < 30% OR Fever > 78%
    this.necrosisCooldown -= dt;
    const inDanger = this.integrity < 30 || this.fever > 78;
    if (inDanger && this.necrosisCooldown <= 0) {
      const candidateOrder: PanelId[] =
        this.fever > 78
          ? ['frontline', 'skin', 'lymph', 'treg']
          : ['skin', 'frontline', 'treg', 'lymph'];
      const target = candidateOrder.find((id) => !this.panels[id].necrosis);
      if (target) {
        this.triggerNecrosis(target);
        this.necrosisCooldown = 9.0;
      }
    }
  }

  private triggerNecrosis(panel: PanelId): void {
    const st = this.panels[panel];
    st.necrosis = true;
    st.necrosisTimer = 0;
    st.stabilizeProgress = 0;
    st.flashDanger = 1;
    bioAudio.playNecrosisAlarm();
    const labelMap: Record<PanelId, string> = {
      skin: 'SKIN BARRIER',
      frontline: 'FRONTLINE TISSUE',
      lymph: 'LYMPH NODE',
      treg: 'TREG CHAMBER',
    };
    this.callbacks.onBanner(`NECROSIS LOCKDOWN — ${labelMap[panel]}! TAP TO CLEAR`, true);
  }

  private clearNecrosis(panel: PanelId): void {
    const st = this.panels[panel];
    st.necrosis = false;
    st.stabilizeProgress = 0;
    st.biolumPulse = 0.8;
    st.biolumColor = COLORS.lime;
    this.integrity = Math.min(100, this.integrity + 8);
    this.fever = Math.max(12, this.fever - 8);
    this.score += 60;
    bioAudio.playStabilize();
    this.addFloatingText(panel, 0.5, 0.5, 'PANEL STABILIZED!', COLORS.lime);
  }

  private eliminatePathogen(p: Pathogen, source: 'engulf' | 'net' | 'antibody'): void {
    const idx = this.pathogens.indexOf(p);
    if (idx >= 0) this.pathogens.splice(idx, 1);
    this.clearedInWave++;
    const pts = p.kind === 'virus' ? 45 : 30;
    this.score += pts;
    this.atp = Math.min(100, this.atp + 4.5);
    const color = source === 'engulf' ? COLORS.cyan : source === 'net' ? COLORS.amber : COLORS.magenta;
    this.spawnBurst(p.panel, p.nx, p.ny, color, 10, false);
    if (source === 'engulf') {
      bioAudio.playEngulf();
    }
  }

  private checkWaveAndEndState(): void {
    const allNecrotic = (Object.keys(this.panels) as PanelId[]).every((id) => this.panels[id].necrosis);
    if (this.integrity <= 0 || allNecrotic) {
      this.integrity = 0;
      this.screen = 'gameover';
      this.bestScore = Math.max(this.bestScore, this.score);
      this.callbacks.onGameOver();
      return;
    }

    if (
      this.waveTransitionTimer <= 0 &&
      this.spawnedInWave >= this.waveConfig.totalSpawns &&
      this.pathogens.length === 0
    ) {
      this.score += 150 + this.wave * 50;
      this.integrity = Math.min(100, this.integrity + 12);
      this.fever = Math.max(14, this.fever - 16);
      this.atp = 100;
      bioAudio.playWaveClear();
      this.callbacks.onWaveClear(this.wave);

      if (!this.endless && this.wave >= 5) {
        this.screen = 'victory';
        this.bestScore = Math.max(this.bestScore, this.score);
        this.callbacks.onVictory();
      } else {
        this.waveTransitionTimer = 2.2;
        this.callbacks.onBanner(`Wave ${this.wave} Cleared! Preparing Wave ${this.wave + 1}...`);
      }
    }
  }

  private updateParticlesAndText(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.nx += pt.vx * dt;
      pt.ny += pt.vy * dt;
      pt.vx *= 0.96;
      pt.vy *= 0.96;
    }

    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.life -= dt;
      ft.ny -= 0.055 * dt;
      if (ft.life <= 0) {
        this.floatingTexts.splice(i, 1);
      }
    }
  }

  // --- PLAYER ACTIONS ---

  public handleTap(panel: PanelId, nx: number, ny: number): void {
    if (this.screen !== 'playing') return;

    // 1) If panel is in Localized Necrosis -> pump stabilization progress!
    if (this.panels[panel].necrosis) {
      this.pumpNecrosisStabilization(panel, nx, ny, 0.34);
      return;
    }

    // 2) Panel 1 (Skin & Complement): seal nearby breach or pulse complement ring
    if (panel === 'skin') {
      const hitBreach = this.breaches.find((b) => Math.hypot(b.nx - nx, b.ny - ny) < 0.14);
      if (hitBreach) {
        this.sealBreach(hitBreach);
        return;
      }
      // Trigger complement cascade ring on tap in Skin panel
      this.triggerComplementCascade(nx, ny);
      return;
    }

    // 3) Panel 3 (Lymph Node Hub): check if tapping one of the 3 geometric armor recipe hubs
    if (panel === 'lymph') {
      const nodePositions: { shape: ArmorShape; x: number; y: number }[] = [
        { shape: 'triangle', x: 0.24, y: 0.62 },
        { shape: 'circle', x: 0.5, y: 0.62 },
        { shape: 'diamond', x: 0.76, y: 0.62 },
      ];
      for (const node of nodePositions) {
        if (Math.hypot(node.x - nx, node.y - ny) < 0.15) {
          this.selectArmorAndDispatch(node.shape);
          return;
        }
      }
      // Otherwise deploy antibody volley using currently selected armor
      this.selectArmorAndDispatch(this.selectedArmor);
      return;
    }

    // 4) Panel 4 (Treg Storm Control): tapping a cytokine wave cools it or deploys Treg
    if (panel === 'treg') {
      const hitCyto = this.cytokines.find((c) => Math.hypot(c.nx - nx, c.ny - ny) < 0.13);
      if (hitCyto) {
        this.deployUnit('treg', 'treg', nx, ny);
        return;
      }
      this.deployUnit(this.selectedUnit === 'treg' ? 'treg' : 'treg', 'treg', nx, ny);
      return;
    }

    // 5) Panel 2 (Frontline): deploy currently selected unit
    this.deployUnit(this.selectedUnit, panel, nx, ny);
  }

  public handleGesture(panel: PanelId, unit: UnitType, nx: number, ny: number, label: string): void {
    if (this.screen !== 'playing') return;

    // Drawing on a necrotic panel pumps extra stabilization
    if (this.panels[panel].necrosis) {
      this.pumpNecrosisStabilization(panel, nx, ny, 0.52);
      return;
    }

    this.selectedUnit = unit;

    // If player draws a Treg wave anywhere, route it to Treg chamber if drawn on Treg or cool globally
    if (unit === 'treg') {
      const targetPanel: PanelId = panel === 'treg' ? 'treg' : 'treg';
      this.deployUnit('treg', targetPanel, panel === 'treg' ? nx : 0.3 + Math.random() * 0.4, panel === 'treg' ? ny : 0.56, label);
      return;
    }

    // If player draws an Antibody triangle on Lymph Node, dispatch volley to Frontline
    if (unit === 'antibody' && panel === 'lymph') {
      this.selectArmorAndDispatch(this.selectedArmor);
      return;
    }

    // If player draws Circle over a Skin breach, seal it + spawn macrophage
    if (unit === 'macrophage' && panel === 'skin') {
      const hitBreach = this.breaches.find((b) => Math.hypot(b.nx - nx, b.ny - ny) < 0.18);
      if (hitBreach) {
        this.sealBreach(hitBreach);
        return;
      }
    }

    // Default: deploy unit right in the panel drawn (or Frontline if drawn on Lymph/Treg)
    const deployPanel: PanelId = panel === 'lymph' || panel === 'treg' ? 'frontline' : panel;
    const dx = deployPanel === panel ? nx : 0.3 + Math.random() * 0.4;
    const dy = deployPanel === panel ? ny : 0.4 + Math.random() * 0.35;
    this.deployUnit(unit, deployPanel, dx, dy, label);
  }

  public selectArmorAndDispatch(shape: ArmorShape): void {
    this.selectedArmor = shape;
    this.selectedUnit = 'antibody';
    bioAudio.playUiClick();

    // Synthesize & dispatch matching antibody to Frontline (or Skin if armored pathogen is there)
    const armoredInSkin = this.pathogens.some((p) => p.panel === 'skin' && p.armor === shape);
    const targetPanel: PanelId = armoredInSkin ? 'skin' : 'frontline';
    const deployed = this.deployUnit(
      'antibody',
      targetPanel,
      0.22 + Math.random() * 0.56,
      0.42 + Math.random() * 0.32,
      `Ab ${shape.toUpperCase()}`,
    );
    if (deployed) {
      this.panels.lymph.biolumPulse = 0.55;
      this.panels.lymph.biolumColor = ARMOR_COLORS[shape];
      this.spawnBurst('lymph', shape === 'triangle' ? 0.24 : shape === 'circle' ? 0.5 : 0.76, 0.62, ARMOR_COLORS[shape], 10, true);
    }
  }

  public deployUnit(
    type: UnitType,
    panel: PanelId,
    nx: number,
    ny: number,
    callout?: string,
  ): boolean {
    if (this.panels[panel].necrosis) {
      this.pumpNecrosisStabilization(panel, nx, ny, 0.35);
      return false;
    }

    const cfg = UNIT_CONFIG[type];
    if (this.unitCooldowns[type] > 0) return false;
    if (this.atp < cfg.cost) {
      this.addFloatingText(panel, nx, ny, 'LOW ATP', COLORS.coral);
      return false;
    }

    this.atp -= cfg.cost;
    this.unitCooldowns[type] = cfg.cooldown;
    this.fever = Math.max(8, Math.min(100, this.fever + cfg.feverDelta));

    if (type === 'neutrophil' && this.cytokines.length < 7) {
      this.spawnCytokineWave(0.95);
    }

    this.spawnUnitInternal(panel, type, nx, ny);
    bioAudio.playUnitSummon(type);
    this.spawnBurst(panel, nx, ny, cfg.color, 12, true);
    this.addFloatingText(panel, nx, ny - 0.05, callout ?? cfg.name.toUpperCase(), cfg.color);
    return true;
  }

  private spawnUnitInternal(panel: PanelId, type: UnitType, nx: number, ny: number): void {
    const cfg = UNIT_CONFIG[type];
    const radiusMap: Record<UnitType, number> = {
      macrophage: 0.056,
      neutrophil: 0.044,
      antibody: 0.034,
      treg: 0.048,
    };

    const count = type === 'antibody' ? 2 : 1;
    for (let i = 0; i < count; i++) {
      this.units.push({
        id: this.nextId++,
        panel,
        type,
        nx: Math.max(0.1, Math.min(0.9, nx + (i === 1 ? 0.05 : 0))),
        ny: Math.max(0.24, Math.min(0.88, ny + (i === 1 ? -0.04 : 0))),
        vx: 0,
        vy: 0,
        life: cfg.life,
        maxLife: cfg.life,
        radius: radiusMap[type],
        actionCooldown: 0.12,
        armorMatch: type === 'antibody' ? this.selectedArmor : undefined,
        pulsePhase: Math.random() * Math.PI * 2,
        engulfCount: 0,
      });
    }
  }

  private sealBreach(breach: SkinBreach): void {
    const idx = this.breaches.indexOf(breach);
    if (idx >= 0) this.breaches.splice(idx, 1);
    this.score += 40;
    this.atp = Math.min(100, this.atp + 10);
    this.integrity = Math.min(100, this.integrity + 2.5);
    this.triggerComplementCascade(breach.nx, breach.ny + 0.05);
    this.addFloatingText('skin', breach.nx, breach.ny + 0.06, 'BREACH SEALED! +40', COLORS.lime);
  }

  private triggerComplementCascade(nx: number, ny: number): void {
    this.complementRings.push({
      id: this.nextId++,
      nx,
      ny: Math.max(0.28, ny),
      radius: 0.03,
      maxRadius: 0.34,
      alpha: 1,
    });
    bioAudio.playComplementPop();
    this.spawnBurst('skin', nx, ny, COLORS.cyan, 10, true);
  }

  private pumpNecrosisStabilization(panel: PanelId, nx: number, ny: number, amount: number): void {
    const st = this.panels[panel];
    st.stabilizeProgress = Math.min(1, st.stabilizeProgress + amount);
    this.spawnBurst(panel, nx, ny, COLORS.lime, 10, true);
    bioAudio.playStabilize();
    if (st.stabilizeProgress >= 1) {
      this.clearNecrosis(panel);
    } else {
      this.addFloatingText(panel, nx, ny - 0.04, `STABILIZING ${Math.round(st.stabilizeProgress * 100)}%`, COLORS.lime);
    }
  }

  private clampToPanel(u: ImmuneUnit): void {
    u.nx = Math.max(0.08, Math.min(0.92, u.nx));
    u.ny = Math.max(0.24, Math.min(0.9, u.ny));
  }

  private spawnBurst(
    panel: PanelId,
    nx: number,
    ny: number,
    color: string,
    count: number,
    withRing: boolean,
  ): void {
    if (withRing) {
      this.particles.push({
        panel,
        nx,
        ny,
        vx: 0,
        vy: 0,
        radius: 0.02,
        color,
        life: 0.42,
        maxLife: 0.42,
        ring: true,
      });
    }
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 0.08 + Math.random() * 0.16;
      this.particles.push({
        panel,
        nx,
        ny,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        radius: 0.007 + Math.random() * 0.008,
        color,
        life: 0.35 + Math.random() * 0.25,
        maxLife: 0.6,
      });
    }
  }

  private addFloatingText(panel: PanelId, nx: number, ny: number, text: string, color: string): void {
    this.floatingTexts.push({
      panel,
      nx: Math.max(0.14, Math.min(0.86, nx)),
      ny: Math.max(0.22, Math.min(0.88, ny)),
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
    });
  }
}
