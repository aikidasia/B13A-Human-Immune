import {
  ANTIBIOTIC_COLORS,
  ANTIBIOTIC_IDS,
  ANTIBIOTIC_NAMES,
  UPGRADE_CATALOG,
  type AlertState,
  type AntibioticCourse,
  type AntibioticId,
  type Bacterium,
  type BacteriumShape,
  type EnvState,
  type FloatingText,
  type FlushWave,
  type Particle,
  type Phage,
  type PlasmidRing,
  type ScreenState,
  type Sector,
  type ShockwaveArc,
  type UpgradeDef,
  type UpgradeId,
} from './types';
import type { SoundController } from './audio';

export const SECTOR_COUNT = 6;
const MAX_BACTERIA = 135;
const DISH_PLAY_RADIUS = 0.91;

export class Simulation {
  public screen: ScreenState = 'title';
  public round = 1;
  public roundTimer = 40;
  public roundDuration = 40;
  public health = 100;
  public credits = 65;
  public score = 0;
  public highScore = 0;
  public bestRound = 1;
  public peakResistancePct = 0;
  public time = 0;
  public shakeTimer = 0;
  public shakeIntensity = 0;

  public envState: EnvState = 'normal';
  public envTimer = 14;
  public evolutionTrapTimer = 0;
  public flareSpawnTimer = 9;

  public phageCooldown = 0;
  public phageMaxCooldown = 5.5;
  public flushCooldown = 0;
  public flushMaxCooldown = 9.0;

  public hoveredSector = -1;
  public selectedSector = 0;

  public bacteria: Bacterium[] = [];
  public phages: Phage[] = [];
  public plasmidRings: PlasmidRing[] = [];
  public particles: Particle[] = [];
  public shockwaves: ShockwaveArc[] = [];
  public floatingTexts: FloatingText[] = [];
  public flushWaves: FlushWave[] = [];
  public sectors: Sector[] = [];
  public courses: Record<AntibioticId, AntibioticCourse>;
  public upgrades: Record<UpgradeId, number>;
  public offeredUpgrades: UpgradeDef[] = [];
  public alert: AlertState = { text: '', tone: 'info', timer: 0 };

  private nextEntityId = 1;
  private sound: SoundController;
  private onStateChanged?: () => void;
  private onSaveMilestone?: () => void;

  constructor(
    sound: SoundController,
    callbacks?: { onStateChanged?: () => void; onSaveMilestone?: () => void }
  ) {
    this.sound = sound;
    this.onStateChanged = callbacks?.onStateChanged;
    this.onSaveMilestone = callbacks?.onSaveMilestone;

    this.courses = this.createInitialCourses();
    this.upgrades = this.createInitialUpgrades();
    this.sectors = this.createSectors();
    this.seedAmbientColony();
  }

  private createInitialCourses(): Record<AntibioticId, AntibioticCourse> {
    return {
      amber: {
        id: 'amber',
        active: false,
        progress: 0,
        duration: 7.5,
        cooldown: 0,
        maxCooldown: 4.0,
        cost: 18,
        suppressionTimer: 0,
      },
      magenta: {
        id: 'magenta',
        active: false,
        progress: 0,
        duration: 8.0,
        cooldown: 0,
        maxCooldown: 4.5,
        cost: 20,
        suppressionTimer: 0,
      },
      violet: {
        id: 'violet',
        active: false,
        progress: 0,
        duration: 8.5,
        cooldown: 0,
        maxCooldown: 5.0,
        cost: 22,
        suppressionTimer: 0,
      },
    };
  }

  private createInitialUpgrades(): Record<UpgradeId, number> {
    return {
      targeted_catalyst: 0,
      shielded_agar: 0,
      deep_scan: 0,
      phage_cocktail: 0,
      bio_stabilizer: 0,
      flush_nozzle: 0,
    };
  }

  private createSectors(): Sector[] {
    const out: Sector[] = [];
    const step = (Math.PI * 2) / SECTOR_COUNT;
    for (let i = 0; i < SECTOR_COUNT; i++) {
      out.push({
        index: i,
        startAngle: i * step - Math.PI / 2,
        endAngle: (i + 1) * step - Math.PI / 2,
        bufferTimer: 0,
        bufferMax: 5.5,
        flareTelegraph: 0,
        flareTelegraphMax: 3.4,
        flareActive: false,
        flareProgress: 0,
        flareBlocked: false,
        hoverAmount: 0,
      });
    }
    return out;
  }

  public seedAmbientColony(): void {
    this.bacteria = [];
    this.phages = [];
    this.plasmidRings = [];
    this.particles = [];
    this.shockwaves = [];
    this.floatingTexts = [];
    this.flushWaves = [];

    for (let i = 0; i < 24; i++) {
      const r = Math.sqrt(Math.random()) * 0.78;
      const theta = Math.random() * Math.PI * 2;
      const res: Partial<Record<AntibioticId, boolean>> = {};
      if (i < 3) res.amber = true;
      else if (i === 3) res.magenta = true;
      this.spawnBacterium(Math.cos(theta) * r, Math.sin(theta) * r, res);
    }
  }

  public startNewGame(): void {
    this.screen = 'playing';
    this.round = 1;
    this.health = 100;
    this.credits = 65;
    this.score = 0;
    this.peakResistancePct = 0;
    this.evolutionTrapTimer = 0;
    this.phageCooldown = 0;
    this.flushCooldown = 0;
    this.courses = this.createInitialCourses();
    this.upgrades = this.createInitialUpgrades();
    this.sectors = this.createSectors();
    this.startRound(1);
    this.setAlert('CONTAIN THE COLONY · FINISH FULL COURSES!', 'info', 4.0);
    this.onStateChanged?.();
  }

  public startRound(roundNum: number): void {
    this.round = roundNum;
    this.roundDuration = Math.min(55, 36 + (roundNum - 1) * 4);
    this.roundTimer = this.roundDuration;
    this.envState = 'normal';
    this.envTimer = 11 + Math.random() * 4;
    this.flareSpawnTimer = Math.max(5.5, 9.5 - roundNum * 0.6);
    this.evolutionTrapTimer = 0;
    this.phages = [];
    this.plasmidRings = [];
    this.shockwaves = [];
    this.flushWaves = [];

    for (const s of this.sectors) {
      s.bufferTimer = 0;
      s.flareTelegraph = 0;
      s.flareActive = false;
      s.flareProgress = 0;
      s.flareBlocked = false;
    }

    // Reset bacteria cleanly per round with escalating resistant strains
    this.bacteria = [];
    const baseCount = Math.min(48, 22 + roundNum * 5);
    const resistantCount = Math.min(Math.floor(baseCount * 0.45), 3 + roundNum * 2);

    for (let i = 0; i < baseCount; i++) {
      const r = 0.14 + Math.sqrt(Math.random()) * 0.72;
      const theta = Math.random() * Math.PI * 2;
      const res: Partial<Record<AntibioticId, boolean>> = {};
      if (i < resistantCount) {
        const primary = ANTIBIOTIC_IDS[i % ANTIBIOTIC_IDS.length];
        res[primary] = true;
        if (roundNum >= 3 && i % 3 === 0) {
          res[ANTIBIOTIC_IDS[(i + 1) % ANTIBIOTIC_IDS.length]] = true;
        }
      }
      this.spawnBacterium(Math.cos(theta) * r, Math.sin(theta) * r, res);
    }

    this.credits = Math.min(140, this.credits + 20);
    this.screen = 'playing';
    this.setAlert(`ROUND ${roundNum} · OBSERVE PLASMID SWAPS`, 'info', 3.4);
    this.onStateChanged?.();
  }

  private spawnBacterium(
    x: number,
    y: number,
    initialRes?: Partial<Record<AntibioticId, boolean>>
  ): Bacterium {
    const shapes: BacteriumShape[] = ['bacillus', 'coccus', 'diplococcus'];
    const shape = shapes[Math.floor(Math.random() * shapes.length)];
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.045 + Math.random() * 0.055;
    const res: Record<AntibioticId, boolean> = {
      amber: Boolean(initialRes?.amber),
      magenta: Boolean(initialRes?.magenta),
      violet: Boolean(initialRes?.violet),
    };
    const resCount = this.countResistances(res);
    const maxHp = 100 + resCount * 28;
    const b: Bacterium = {
      id: this.nextEntityId++,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      angle,
      spin: (Math.random() - 0.5) * 1.4,
      radius: shape === 'bacillus' ? 0.032 : shape === 'diplococcus' ? 0.03 : 0.026,
      shape,
      hp: maxHp,
      maxHp,
      resistances: res,
      divideTimer: 5.5 + Math.random() * 5.0,
      plasmidCooldown: 2.2 + Math.random() * 3.0,
      flashTimer: 0,
      damageFlash: 0,
      age: 0,
      sectorIndex: this.pointToSector(x, y),
      stunTimer: 0,
    };
    this.bacteria.push(b);
    return b;
  }

  public countResistances(res: Record<AntibioticId, boolean>): number {
    return (res.amber ? 1 : 0) + (res.magenta ? 1 : 0) + (res.violet ? 1 : 0);
  }

  public getResistancePct(): number {
    if (this.bacteria.length === 0) return 0;
    let resistant = 0;
    for (const b of this.bacteria) {
      if (this.countResistances(b.resistances) > 0) resistant++;
    }
    return Math.round((resistant / this.bacteria.length) * 100);
  }

  public getResistantCount(): number {
    let resistant = 0;
    for (const b of this.bacteria) {
      if (this.countResistances(b.resistances) > 0) resistant++;
    }
    return resistant;
  }

  public getActiveCourses(): AntibioticId[] {
    return ANTIBIOTIC_IDS.filter((id) => this.courses[id].active);
  }

  public getBufferCost(): number {
    return Math.max(7, Math.round(12 * Math.pow(0.75, this.upgrades.shielded_agar)));
  }

  public pointToSector(x: number, y: number): number {
    let angle = Math.atan2(y, x) + Math.PI / 2;
    if (angle < 0) angle += Math.PI * 2;
    const idx = Math.floor((angle / (Math.PI * 2)) * SECTOR_COUNT) % SECTOR_COUNT;
    return idx;
  }

  public setAlert(text: string, tone: 'danger' | 'synergy' | 'info', duration = 3.2): void {
    this.alert = { text, tone, timer: duration };
  }

  public toggleAntibiotic(id: AntibioticId): boolean {
    if (this.screen !== 'playing') return false;
    const course = this.courses[id];

    if (course.active) {
      // STOPPING A COURSE HALFWAY -> EVOLUTION TRAP!
      const wasEarly = course.progress >= 0.08 && course.progress < 0.96;
      course.active = false;
      course.progress = 0;
      course.cooldown = 2.0;

      if (wasEarly) {
        this.triggerEvolutionTrap(id);
      } else {
        this.sound.playUiClick();
      }
      this.onStateChanged?.();
      return true;
    }

    if (course.cooldown > 0) return false;
    if (this.credits < course.cost) {
      this.setAlert('INSUFFICIENT BIO-CREDITS', 'info', 1.8);
      return false;
    }

    this.credits -= course.cost;
    course.active = true;
    course.progress = 0;
    const speedBonus = Math.pow(0.8, this.upgrades.targeted_catalyst);
    course.duration = (id === 'amber' ? 7.5 : id === 'magenta' ? 8.0 : 8.5) * speedBonus;
    this.sound.playAntibioticStart(id);

    const activeNow = this.getActiveCourses();
    if (activeNow.length >= 2) {
      this.setAlert(`COMBO THERAPY ACTIVE (${activeNow.length}x SYNERGY)!`, 'synergy', 3.4);
      this.addFloatingText(0, -0.18, 'COMBO SYNERGY!', '#22e5b8');
    } else {
      this.setAlert(`${ANTIBIOTIC_NAMES[id].toUpperCase()} COURSE STARTED · DO NOT STOP EARLY`, 'info', 2.8);
    }

    this.onStateChanged?.();
    return true;
  }

  private triggerEvolutionTrap(id: AntibioticId): void {
    this.evolutionTrapTimer = 7.5;
    this.shakeTimer = 0.45;
    this.shakeIntensity = 0.018;
    this.sound.playEvolutionTrap();
    this.setAlert(
      `EVOLUTION TRAP! ${ANTIBIOTIC_NAMES[id].toUpperCase()} ABORTED — RESISTANT PLASMID SURGE!`,
      'danger',
      4.5
    );

    // Mutate up to 3 surviving bacteria to gain resistance and immediately share plasmids!
    const candidates = this.bacteria.filter((b) => !b.resistances[id]);
    const mutateCount = Math.min(3, Math.max(1, Math.ceil(candidates.length * 0.14)));
    for (let i = 0; i < mutateCount && candidates.length > 0; i++) {
      const idx = Math.floor(Math.random() * candidates.length);
      const b = candidates.splice(idx, 1)[0];
      b.resistances[id] = true;
      b.maxHp += 28;
      b.hp = b.maxHp;
      b.flashTimer = 0.9;
      b.plasmidCooldown = 0.25;
      this.plasmidRings.push({
        x: b.x,
        y: b.y,
        radius: b.radius,
        maxRadius: 0.28,
        antibiotic: id,
        alpha: 1,
      });
    }

    this.addFloatingText(0, 0, 'EVOLUTION TRAP!', '#ff4d6d');
  }

  public deployPhages(): boolean {
    if (this.screen !== 'playing') return false;
    const cost = 24;
    if (this.phageCooldown > 0 || this.credits < cost) return false;

    this.credits -= cost;
    this.phageCooldown = this.phageMaxCooldown;
    const count = 6 + this.upgrades.phage_cocktail * 4;
    const lifespan = 9.0 + this.upgrades.phage_cocktail * 2.5;

    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.3;
      this.phages.push({
        id: this.nextEntityId++,
        x: Math.cos(angle) * 0.12,
        y: Math.sin(angle) * 0.12,
        vx: Math.cos(angle) * 0.26,
        vy: Math.sin(angle) * 0.26,
        angle,
        targetId: null,
        life: lifespan,
        maxLife: lifespan,
      });
    }

    this.sound.playPhageDeploy();
    this.setAlert('PHAGE PAIRING DEPLOYED · HUNTING RESISTANT STRAINS', 'synergy', 2.8);
    this.addFloatingText(0, -0.05, `+${count} PHAGES`, '#38bdf8');
    this.onStateChanged?.();
    return true;
  }

  public deployFlush(): boolean {
    if (this.screen !== 'playing') return false;
    const cost = 28;
    if (this.flushCooldown > 0 || this.credits < cost) return false;

    this.credits -= cost;
    const cdScale = Math.pow(0.75, this.upgrades.flush_nozzle);
    this.flushCooldown = this.flushMaxCooldown * cdScale;

    this.flushWaves.push({
      radius: 0.04,
      maxRadius: 1.0,
      life: 0.75,
      maxLife: 0.75,
    });

    const clearPower = 1.0 + this.upgrades.flush_nozzle * 0.35;
    let cleared = 0;
    const survivors: Bacterium[] = [];

    for (const b of this.bacteria) {
      const resCount = this.countResistances(b.resistances);
      // Surface bacteria (susceptible or single-resistant) get heavily washed out; superbugs take heavy damage
      const damage = (resCount === 0 ? 125 : resCount === 1 ? 82 : 55) * clearPower;
      b.hp -= damage;
      b.damageFlash = 0.35;
      if (b.hp <= 0) {
        cleared++;
        this.spawnBurst(b.x, b.y, '#34d399', 5);
      } else {
        // Push outward slightly
        const dist = Math.hypot(b.x, b.y) || 0.01;
        b.vx += (b.x / dist) * 0.18;
        b.vy += (b.y / dist) * 0.18;
        survivors.push(b);
      }
    }

    this.bacteria = survivors;
    this.score += cleared * 15;
    this.sound.playEmergencyFlush();
    this.shakeTimer = 0.25;
    this.shakeIntensity = 0.01;
    this.setAlert(`EMERGENCY FLUSH CLEARED ${cleared} SURFACE BACTERIA`, 'info', 2.6);
    this.addFloatingText(0, 0.08, `FLUSH -${cleared}`, '#34d399');
    this.onStateChanged?.();
    return true;
  }

  public bufferSector(sectorIndex: number): boolean {
    if (this.screen !== 'playing') return false;
    if (sectorIndex < 0 || sectorIndex >= SECTOR_COUNT) return false;
    const sector = this.sectors[sectorIndex];
    const cost = this.getBufferCost();
    if (this.credits < cost) {
      this.setAlert('LOW BIO-CREDITS FOR BUFFER', 'info', 1.6);
      return false;
    }

    this.credits -= cost;
    const duration = 5.5 * (1 + this.upgrades.shielded_agar * 0.5);
    sector.bufferTimer = duration;
    sector.bufferMax = duration;
    this.selectedSector = sectorIndex;

    const mid = (sector.startAngle + sector.endAngle) / 2;
    this.addFloatingText(Math.cos(mid) * 0.58, Math.sin(mid) * 0.58, `S${sectorIndex + 1} BUFFERED`, '#34d399');
    this.sound.playBufferActivate();
    this.onStateChanged?.();
    return true;
  }

  public triggerFlare(forcedSector?: number): void {
    const available = this.sectors.filter((s) => !s.flareActive && s.flareTelegraph <= 0);
    if (available.length === 0) return;

    const count = this.round >= 3 && available.length >= 2 && forcedSector === undefined ? 2 : 1;
    const chosen: Sector[] = [];

    if (forcedSector !== undefined && forcedSector >= 0 && forcedSector < SECTOR_COUNT) {
      chosen.push(this.sectors[forcedSector]);
    } else {
      for (let i = 0; i < count; i++) {
        const idx = Math.floor(Math.random() * available.length);
        chosen.push(available.splice(idx, 1)[0]);
      }
    }

    const telegraphDuration = 3.2 + this.upgrades.deep_scan * 1.8;
    const labels: string[] = [];
    for (const s of chosen) {
      s.flareTelegraph = telegraphDuration;
      s.flareTelegraphMax = telegraphDuration;
      s.flareActive = false;
      s.flareProgress = 0;
      s.flareBlocked = false;
      labels.push(`S${s.index + 1}`);
    }

    this.sound.playFlareAlert();
    this.setAlert(`IMMUNE FLARE INCOMING: ${labels.join(' & ')} · CLICK TO BUFFER!`, 'danger', 3.6);
  }

  public chooseUpgrade(id: UpgradeId): void {
    if (this.screen !== 'upgrade') return;
    this.upgrades[id] = (this.upgrades[id] || 0) + 1;

    if (id === 'bio_stabilizer') {
      this.health = Math.min(100, this.health + 24);
    }

    this.sound.playUiClick();
    this.startRound(this.round + 1);
  }

  private openUpgradeShop(eradicated: boolean): void {
    this.screen = 'upgrade';
    this.bestRound = Math.max(this.bestRound, this.round + 1);
    if (eradicated) {
      this.score += 400 + this.round * 100;
      this.credits += 25;
      this.health = Math.min(100, this.health + 12);
    } else {
      this.score += 200 + this.round * 60;
      this.health = Math.min(100, this.health + 8);
    }

    this.highScore = Math.max(this.highScore, Math.round(this.score));

    // Pick 3 distinct upgrades, prioritizing signature upgrades first on Round 1
    if (this.round === 1) {
      this.offeredUpgrades = UPGRADE_CATALOG.slice(0, 3);
    } else {
      const pool = [...UPGRADE_CATALOG];
      this.offeredUpgrades = [];
      for (let i = 0; i < 3 && pool.length > 0; i++) {
        const idx = Math.floor(Math.random() * pool.length);
        this.offeredUpgrades.push(pool.splice(idx, 1)[0]);
      }
    }

    this.sound.playRoundClear();
    this.onSaveMilestone?.();
    this.onStateChanged?.();
  }

  public step(dt: number): void {
    const safeDt = Math.min(dt, 0.05);
    this.time += safeDt;

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - safeDt);
    }

    if (this.alert.timer > 0) {
      this.alert.timer = Math.max(0, this.alert.timer - safeDt);
    }

    // Hover smoothing for sectors
    for (const s of this.sectors) {
      const target = s.index === this.hoveredSector ? 1 : 0;
      s.hoverAmount += (target - s.hoverAmount) * Math.min(1, safeDt * 12);
    }

    if (this.screen === 'title') {
      this.stepAmbient(safeDt);
      return;
    }

    if (this.screen !== 'playing') {
      this.stepVisualEffects(safeDt);
      return;
    }

    // Passive Bio-Credits regeneration
    this.credits = Math.min(160, this.credits + safeDt * 5.2);

    // Cooldowns
    if (this.phageCooldown > 0) this.phageCooldown = Math.max(0, this.phageCooldown - safeDt);
    if (this.flushCooldown > 0) this.flushCooldown = Math.max(0, this.flushCooldown - safeDt);
    if (this.evolutionTrapTimer > 0) this.evolutionTrapTimer = Math.max(0, this.evolutionTrapTimer - safeDt);

    // Environmental shifts
    this.stepEnvironment(safeDt);

    // Antibiotic courses
    this.stepCourses(safeDt);

    // Immune flares & buffers
    this.stepSectorsAndFlares(safeDt);

    // Bacteria movement, division, antibiotic damage, horizontal plasmid transfer
    this.stepBacteria(safeDt);

    // Phages hunting resistant strains
    this.stepPhages(safeDt);

    // Visual effects
    this.stepVisualEffects(safeDt);

    // Patient health dynamics
    this.stepPatientHealth(safeDt);

    // Round timer & completion check
    this.roundTimer -= safeDt;
    const resistPct = this.getResistancePct();
    if (resistPct > this.peakResistancePct) this.peakResistancePct = resistPct;

    if (this.health <= 0) {
      this.health = 0;
      this.screen = 'gameover';
      this.highScore = Math.max(this.highScore, Math.round(this.score));
      this.sound.playGameOver();
      this.onSaveMilestone?.();
      this.onStateChanged?.();
      return;
    }

    if (this.bacteria.length === 0) {
      this.openUpgradeShop(true);
      return;
    }

    if (this.roundTimer <= 0) {
      this.openUpgradeShop(false);
    }
  }

  private stepAmbient(dt: number): void {
    for (const b of this.bacteria) {
      b.age += dt;
      b.angle += b.spin * dt * 0.5;
      b.x += b.vx * dt * 0.65;
      b.y += b.vy * dt * 0.65;
      const dist = Math.hypot(b.x, b.y);
      if (dist > DISH_PLAY_RADIUS) {
        const nx = b.x / dist;
        const ny = b.y / dist;
        b.x = nx * DISH_PLAY_RADIUS;
        b.y = ny * DISH_PLAY_RADIUS;
        const dot = b.vx * nx + b.vy * ny;
        b.vx -= 2 * dot * nx;
        b.vy -= 2 * dot * ny;
      }
      b.plasmidCooldown -= dt;
      if (b.plasmidCooldown <= 0 && this.countResistances(b.resistances) > 0) {
        b.plasmidCooldown = 4.5 + Math.random() * 3.5;
        const ab = ANTIBIOTIC_IDS.find((id) => b.resistances[id]) || 'amber';
        this.plasmidRings.push({
          x: b.x,
          y: b.y,
          radius: b.radius,
          maxRadius: 0.22,
          antibiotic: ab,
          alpha: 0.85,
        });
      }
    }
    this.stepVisualEffects(dt);
  }

  private stepEnvironment(dt: number): void {
    this.envTimer -= dt;
    if (this.envTimer <= 0) {
      if (this.envState === 'normal') {
        this.envState = Math.random() < 0.52 ? 'nutrient_surge' : 'temp_drop';
        this.envTimer = 9.5;
        this.sound.playEnvShift(this.envState);
        if (this.envState === 'nutrient_surge') {
          this.setAlert('NUTRIENT SURGE! BACTERIAL GROWTH ACCELERATED', 'info', 3.2);
        } else {
          this.setAlert('TEMPERATURE DROP (28°C) · METABOLISM & MUTATION SLOWED', 'info', 3.2);
        }
      } else {
        this.envState = 'normal';
        this.envTimer = 11 + Math.random() * 4;
      }
    }
  }

  private stepCourses(dt: number): void {
    for (const id of ANTIBIOTIC_IDS) {
      const c = this.courses[id];
      if (c.cooldown > 0) c.cooldown = Math.max(0, c.cooldown - dt);
      if (c.suppressionTimer > 0) c.suppressionTimer = Math.max(0, c.suppressionTimer - dt);

      if (c.active) {
        c.progress += dt / c.duration;
        if (c.progress >= 1) {
          c.active = false;
          c.progress = 0;
          c.cooldown = c.maxCooldown;
          c.suppressionTimer = 4.5;
          this.onCourseCompleted(id);
        }
      }
    }
  }

  private onCourseCompleted(id: AntibioticId): void {
    this.credits = Math.min(160, this.credits + 16);
    this.score += 140;
    this.sound.playAntibioticComplete();
    this.setAlert(`${ANTIBIOTIC_NAMES[id].toUpperCase()} FULL COURSE COMPLETE! +16 BIO-CR`, 'synergy', 3.2);
    this.addFloatingText(0, -0.14, 'FULL COURSE +16 CR', ANTIBIOTIC_COLORS[id]);

    // Sterilization surge damages weakened bacteria
    for (const b of this.bacteria) {
      if (!b.resistances[id]) {
        b.hp -= 55;
        b.damageFlash = 0.4;
      } else if (this.countResistances(b.resistances) === 1) {
        b.hp -= 20;
        b.stunTimer = 1.4;
      }
    }
  }

  private stepSectorsAndFlares(dt: number): void {
    this.flareSpawnTimer -= dt;
    if (this.flareSpawnTimer <= 0) {
      this.triggerFlare();
      this.flareSpawnTimer = Math.max(7.0, 12.5 - this.round * 0.7);
    }

    for (const s of this.sectors) {
      if (s.bufferTimer > 0) {
        s.bufferTimer = Math.max(0, s.bufferTimer - dt);
      }

      if (s.flareTelegraph > 0) {
        s.flareTelegraph -= dt;
        if (s.flareTelegraph <= 0) {
          s.flareTelegraph = 0;
          s.flareActive = true;
          s.flareProgress = 0;
          s.flareBlocked = false;
        }
      }

      if (s.flareActive) {
        s.flareProgress += dt * 0.62;

        // Check collision with active sector buffer!
        if (!s.flareBlocked && s.bufferTimer > 0 && s.flareProgress >= 0.22) {
          s.flareBlocked = true;
          s.flareActive = false;
          s.flareProgress = 0;
          this.onFlareBlocked(s);
          continue;
        }

        // Unbuffered wave sweeps through and damages patient tissue + churns bacteria
        if (s.flareProgress >= 1.0) {
          s.flareActive = false;
          s.flareProgress = 0;
          if (!s.flareBlocked) {
            const tissueDamage = Math.max(4, 9.5 * Math.pow(0.82, this.upgrades.bio_stabilizer));
            this.health = Math.max(0, this.health - tissueDamage);
            this.shakeTimer = 0.35;
            this.shakeIntensity = 0.015;
            const mid = (s.startAngle + s.endAngle) / 2;
            this.addFloatingText(
              Math.cos(mid) * 0.55,
              Math.sin(mid) * 0.55,
              `INFLAMMATION -${Math.round(tissueDamage)}%`,
              '#ff4d6d'
            );
            this.setAlert(`SECTOR S${s.index + 1} UNBUFFERED! IMMUNE FLARE DAMAGED PATIENT`, 'danger', 2.8);
          }
        }
      }
    }
  }

  private onFlareBlocked(s: Sector): void {
    this.credits = Math.min(160, this.credits + 15);
    this.score += 160;
    this.shakeTimer = 0.28;
    this.shakeIntensity = 0.012;
    this.sound.playBufferShockwave();

    // Glowing shockwave arcs!
    this.shockwaves.push({
      sectorIndex: s.index,
      radius: 0.78,
      maxRadius: 1.08,
      color: '#34d399',
      life: 0.65,
      maxLife: 0.65,
      width: 9,
    });
    this.shockwaves.push({
      sectorIndex: s.index,
      radius: 0.72,
      maxRadius: 0.14,
      color: '#6ee7b7',
      life: 0.55,
      maxLife: 0.55,
      width: 6,
    });

    // Spark particles along the sector rim
    for (let i = 0; i < 16; i++) {
      const t = i / 15;
      const ang = s.startAngle + (s.endAngle - s.startAngle) * t;
      const px = Math.cos(ang) * 0.82;
      const py = Math.sin(ang) * 0.82;
      this.particles.push({
        x: px,
        y: py,
        vx: Math.cos(ang) * (0.15 + Math.random() * 0.25),
        vy: Math.sin(ang) * (0.15 + Math.random() * 0.25),
        radius: 0.012 + Math.random() * 0.01,
        color: i % 2 === 0 ? '#34d399' : '#e0f2fe',
        life: 0.55,
        maxLife: 0.55,
      });
    }

    // Shielded Agar shockwave stuns & damages bacteria in that sector
    const stunDur = 1.6 + this.upgrades.shielded_agar * 1.4;
    for (const b of this.bacteria) {
      if (b.sectorIndex === s.index) {
        b.stunTimer = Math.max(b.stunTimer, stunDur);
        if (this.upgrades.shielded_agar > 0) {
          b.hp -= 35 * this.upgrades.shielded_agar;
          b.damageFlash = 0.35;
        }
      }
    }

    const mid = (s.startAngle + s.endAngle) / 2;
    this.addFloatingText(Math.cos(mid) * 0.52, Math.sin(mid) * 0.52, 'WAVE BLOCKED! +15 CR', '#34d399');
    this.setAlert(`SECTOR S${s.index + 1} BUFFER BLOCKED IMMUNE WAVE!`, 'synergy', 2.4);
  }

  private stepBacteria(dt: number): void {
    const activeCourses = this.getActiveCourses();
    const isCombo = activeCourses.length >= 2;
    const catalystBonus = 1 + this.upgrades.targeted_catalyst * 0.35;
    const envSpeed = this.envState === 'temp_drop' ? 0.55 : this.envState === 'nutrient_surge' ? 1.35 : 1.0;
    const envGrowth = this.envState === 'temp_drop' ? 0.5 : this.envState === 'nutrient_surge' ? 1.7 : 1.0;
    const trapMult = this.evolutionTrapTimer > 0 ? 2.6 : 1.0;
    const deepScanSlow = Math.pow(0.7, this.upgrades.deep_scan);

    const newlySpawned: Bacterium[] = [];
    const survivors: Bacterium[] = [];

    for (let i = 0; i < this.bacteria.length; i++) {
      const b = this.bacteria[i];
      b.age += dt;
      if (b.flashTimer > 0) b.flashTimer = Math.max(0, b.flashTimer - dt);
      if (b.damageFlash > 0) b.damageFlash = Math.max(0, b.damageFlash - dt);
      if (b.stunTimer > 0) b.stunTimer = Math.max(0, b.stunTimer - dt);

      const moveMult = (b.stunTimer > 0 ? 0.2 : 1.0) * envSpeed;
      b.angle += b.spin * dt * moveMult;
      b.x += b.vx * dt * moveMult;
      b.y += b.vy * dt * moveMult;

      // Gentle Brownian wander
      b.vx += (Math.random() - 0.5) * 0.08 * dt;
      b.vy += (Math.random() - 0.5) * 0.08 * dt;
      const spd = Math.hypot(b.vx, b.vy);
      if (spd > 0.14) {
        b.vx = (b.vx / spd) * 0.14;
        b.vy = (b.vy / spd) * 0.14;
      }

      // Soft dish boundary reflection
      const dist = Math.hypot(b.x, b.y);
      if (dist > DISH_PLAY_RADIUS - b.radius) {
        const nx = b.x / (dist || 1);
        const ny = b.y / (dist || 1);
        b.x = nx * (DISH_PLAY_RADIUS - b.radius);
        b.y = ny * (DISH_PLAY_RADIUS - b.radius);
        const dot = b.vx * nx + b.vy * ny;
        if (dot > 0) {
          b.vx -= 1.8 * dot * nx;
          b.vy -= 1.8 * dot * ny;
        }
      }

      b.sectorIndex = this.pointToSector(b.x, b.y);

      // Antibiotic pressure & mutation
      if (activeCourses.length > 0) {
        let effectiveDrugs = 0;
        for (const ab of activeCourses) {
          if (!b.resistances[ab]) {
            effectiveDrugs++;
          }
        }

        if (effectiveDrugs > 0) {
          const baseDps = 28 * effectiveDrugs * (isCombo ? 1.35 * catalystBonus : 1.0);
          b.hp -= baseDps * dt;
          b.damageFlash = 0.15;

          // Natural selection mutation chance (much lower under Combo Therapy or Temp Drop)
          const singleDrug = activeCourses.length === 1;
          const ab = activeCourses[0];
          const suppressed = this.courses[ab].suppressionTimer > 0;
          const mutRate =
            (singleDrug ? 0.032 : 0.008) *
            (this.envState === 'temp_drop' ? 0.45 : 1.0) *
            (suppressed ? 0.3 : 1.0) *
            (1 + (this.round - 1) * 0.12);

          if (Math.random() < mutRate * dt) {
            const targetAb = activeCourses[Math.floor(Math.random() * activeCourses.length)];
            if (!b.resistances[targetAb]) {
              b.resistances[targetAb] = true;
              b.maxHp += 28;
              b.hp = Math.min(b.maxHp, b.hp + 45);
              b.flashTimer = 0.7;
              this.plasmidRings.push({
                x: b.x,
                y: b.y,
                radius: b.radius,
                maxRadius: 0.18,
                antibiotic: targetAb,
                alpha: 0.9,
              });
            }
          }
        }
      }

      if (b.hp <= 0) {
        const resCount = this.countResistances(b.resistances);
        this.score += 18 + resCount * 16;
        this.credits = Math.min(160, this.credits + (resCount > 0 ? 2.0 : 0.8));
        this.spawnBurst(b.x, b.y, resCount > 0 ? '#ffb020' : '#22e5b8', 5);
        continue;
      }

      // Division
      const resCount = this.countResistances(b.resistances);
      const divRate = envGrowth * (resCount > 0 && this.evolutionTrapTimer > 0 ? 1.85 : 1.0);
      b.divideTimer -= dt * divRate;
      if (b.divideTimer <= 0 && this.bacteria.length + newlySpawned.length < MAX_BACTERIA) {
        b.divideTimer = Math.max(4.4, 8.2 - this.round * 0.35) + Math.random() * 2.8;
        const offsetAng = Math.random() * Math.PI * 2;
        const nx = b.x + Math.cos(offsetAng) * 0.04;
        const ny = b.y + Math.sin(offsetAng) * 0.04;
        if (Math.hypot(nx, ny) < DISH_PLAY_RADIUS - 0.04) {
          const child = this.createChildBacterium(b, nx, ny);
          newlySpawned.push(child);
        }
      }

      // Horizontal Plasmid Transfer!
      if (resCount > 0 && b.stunTimer <= 0) {
        b.plasmidCooldown -= dt * trapMult * deepScanSlow * (this.envState === 'temp_drop' ? 0.6 : 1.0);
        if (b.plasmidCooldown <= 0) {
          b.plasmidCooldown = (3.4 + Math.random() * 2.5) / Math.min(2.2, 1 + (this.round - 1) * 0.12);
          this.attemptPlasmidTransfer(b);
        }
      }

      survivors.push(b);
    }

    // Soft pair repulsion so bacteria form an organic readable colony
    for (let i = 0; i < survivors.length; i++) {
      const a = survivors[i];
      for (let j = i + 1; j < survivors.length; j++) {
        const b = survivors[j];
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minDist = (a.radius + b.radius) * 1.18;
        const dSq = dx * dx + dy * dy;
        if (dSq > 0.00001 && dSq < minDist * minDist) {
          const d = Math.sqrt(dSq);
          const push = (minDist - d) * 0.35;
          const nx = dx / d;
          const ny = dy / d;
          a.x -= nx * push;
          a.y -= ny * push;
          b.x += nx * push;
          b.y += ny * push;
        }
      }
    }

    this.bacteria = survivors.concat(newlySpawned);
  }

  private createChildBacterium(parent: Bacterium, x: number, y: number): Bacterium {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.045 + Math.random() * 0.05;
    const res: Record<AntibioticId, boolean> = { ...parent.resistances };
    const resCount = this.countResistances(res);
    const maxHp = 100 + resCount * 28;
    return {
      id: this.nextEntityId++,
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      angle,
      spin: (Math.random() - 0.5) * 1.4,
      radius: parent.radius,
      shape: parent.shape,
      hp: maxHp,
      maxHp,
      resistances: res,
      divideTimer: 6.5 + Math.random() * 4.0,
      plasmidCooldown: 2.5 + Math.random() * 3.0,
      flashTimer: 0.25,
      damageFlash: 0,
      age: 0,
      sectorIndex: this.pointToSector(x, y),
      stunTimer: 0,
    };
  }

  private attemptPlasmidTransfer(donor: Bacterium): void {
    const held = ANTIBIOTIC_IDS.filter((id) => donor.resistances[id]);
    if (held.length === 0) return;
    const plasmid = held[Math.floor(Math.random() * held.length)];

    const transferRadius = this.evolutionTrapTimer > 0 ? 0.26 : 0.19;
    let recipient: Bacterium | null = null;
    let bestDist = transferRadius;

    for (const other of this.bacteria) {
      if (other.id === donor.id || other.resistances[plasmid]) continue;
      const d = Math.hypot(other.x - donor.x, other.y - donor.y);
      if (d < bestDist) {
        bestDist = d;
        recipient = other;
      }
    }

    if (recipient) {
      recipient.resistances[plasmid] = true;
      recipient.maxHp += 28;
      recipient.hp = Math.min(recipient.maxHp, recipient.hp + 20);
      recipient.flashTimer = 0.65;

      this.plasmidRings.push({
        x: donor.x,
        y: donor.y,
        radius: donor.radius,
        maxRadius: Math.max(0.14, bestDist + 0.05),
        antibiotic: plasmid,
        alpha: 1.0,
        targetX: recipient.x,
        targetY: recipient.y,
      });

      this.sound.playPlasmidPing(plasmid);
    }
  }

  private stepPhages(dt: number): void {
    const speed = 0.48 + this.upgrades.phage_cocktail * 0.08;
    const alive: Phage[] = [];

    for (const p of this.phages) {
      p.life -= dt;
      if (p.life <= 0) continue;

      // Find best resistant target (prefer multi-resistant superbugs)
      let target: Bacterium | null = null;
      let bestScore = -Infinity;
      for (const b of this.bacteria) {
        const resCount = this.countResistances(b.resistances);
        if (resCount === 0) continue;
        const d = Math.hypot(b.x - p.x, b.y - p.y);
        const s = resCount * 1.4 - d * 2.2;
        if (s > bestScore) {
          bestScore = s;
          target = b;
        }
      }

      if (target) {
        const dx = target.x - p.x;
        const dy = target.y - p.y;
        const d = Math.hypot(dx, dy) || 0.001;
        const desiredVx = (dx / d) * speed;
        const desiredVy = (dy / d) * speed;
        p.vx += (desiredVx - p.vx) * Math.min(1, dt * 8);
        p.vy += (desiredVy - p.vy) * Math.min(1, dt * 8);

        if (d < target.radius + 0.025) {
          // Phage lysis!
          target.hp -= 145;
          target.damageFlash = 0.45;
          this.spawnBurst(target.x, target.y, '#38bdf8', 7);
          this.sound.playPhageLyse();
          if (target.hp <= 0) {
            this.score += 45;
            this.credits = Math.min(160, this.credits + 4);
            this.addFloatingText(target.x, target.y, 'LYSED!', '#38bdf8');
          }
          // Phage is consumed on lysis
          continue;
        }
      } else {
        // Patrol smoothly around dish
        const ang = Math.atan2(p.vy, p.vx) + dt * 1.5;
        p.vx = Math.cos(ang) * speed * 0.5;
        p.vy = Math.sin(ang) * speed * 0.5;
      }

      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.angle = Math.atan2(p.vy, p.vx);

      const dist = Math.hypot(p.x, p.y);
      if (dist > DISH_PLAY_RADIUS) {
        p.x = (p.x / dist) * DISH_PLAY_RADIUS;
        p.y = (p.y / dist) * DISH_PLAY_RADIUS;
      }

      alive.push(p);
    }

    this.phages = alive;
  }

  private stepPatientHealth(dt: number): void {
    const total = this.bacteria.length;
    let resistant = 0;
    let superbugs = 0;
    for (const b of this.bacteria) {
      const r = this.countResistances(b.resistances);
      if (r >= 1) resistant++;
      if (r >= 2) superbugs++;
    }

    const stabMult = Math.pow(0.75, this.upgrades.bio_stabilizer);

    // Superbugs & high bacterial load drain patient health; low load lets patient recover slightly
    const loadPressure = Math.max(0, total - 38) * 0.085;
    const resistPressure = Math.max(0, resistant - 10) * 0.14 + superbugs * 0.26;
    const drain = (loadPressure + resistPressure) * stabMult;

    if (drain > 0.05) {
      this.health = Math.max(0, this.health - drain * dt);
    } else if (total < 16) {
      this.health = Math.min(100, this.health + 1.2 * dt);
    }
  }

  private stepVisualEffects(dt: number): void {
    // Plasmid rings
    const nextRings: PlasmidRing[] = [];
    for (const ring of this.plasmidRings) {
      ring.radius += (ring.maxRadius - ring.radius) * Math.min(1, dt * 6.5) + dt * 0.08;
      ring.alpha -= dt * 1.35;
      if (ring.alpha > 0.02) nextRings.push(ring);
    }
    this.plasmidRings = nextRings;

    // Particles
    const nextParticles: Particle[] = [];
    for (const p of this.particles) {
      p.life -= dt;
      if (p.life <= 0) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      nextParticles.push(p);
    }
    this.particles = nextParticles;

    // Shockwaves
    const nextWaves: ShockwaveArc[] = [];
    for (const w of this.shockwaves) {
      w.life -= dt;
      if (w.life <= 0) continue;
      const t = 1 - w.life / w.maxLife;
      w.radius += (w.maxRadius - w.radius) * Math.min(1, dt * (5 + t * 4));
      nextWaves.push(w);
    }
    this.shockwaves = nextWaves;

    // Flush waves
    const nextFlush: FlushWave[] = [];
    for (const f of this.flushWaves) {
      f.life -= dt;
      if (f.life <= 0) continue;
      const t = 1 - f.life / f.maxLife;
      f.radius = 0.04 + (f.maxRadius - 0.04) * (1 - Math.pow(1 - t, 3));
      nextFlush.push(f);
    }
    this.flushWaves = nextFlush;

    // Floating texts
    const nextTexts: FloatingText[] = [];
    for (const ft of this.floatingTexts) {
      ft.life -= dt;
      if (ft.life <= 0) continue;
      ft.y += ft.vy * dt;
      nextTexts.push(ft);
    }
    this.floatingTexts = nextTexts;
  }

  private spawnBurst(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.08 + Math.random() * 0.22;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 0.008 + Math.random() * 0.008,
        color,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
      });
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string): void {
    this.floatingTexts.push({
      x,
      y,
      vy: -0.12,
      text,
      color,
      life: 1.25,
      maxLife: 1.25,
    });
  }
}
