import type {
  Breach,
  BreachSide,
  FibrinStrand,
  FloatingCallout,
  GameScreen,
  HudSnapshot,
  Platelet,
  RedBloodCell,
  RogueClot,
  SimEvent,
  SimParticle,
  ToolMode,
  WhiteBloodCell,
} from '../types';

export const WORLD_W = 1280;
export const WORLD_H = 720;
export const TOP_WALL_Y = 178;
export const BOT_WALL_Y = 542;
export const CONSTRICTION_X = 1070;

export const PLATELET_COST = 12;
export const STRAND_COST = 8;
export const MAX_STRAND_LEN = 250;
export const SEAL_THRESHOLD = 0.72;

export interface TriangleFill {
  ax: number;
  ay: number;
  bx: number;
  by: number;
  cx: number;
  cy: number;
  breachId: number;
  healed: boolean;
}

export class VascularSimulation {
  screen: GameScreen = 'title';
  paused = false;
  tool: ToolMode = 'weave';

  bloodVolume = 100;
  pressure = 22;
  ruptureTimer = 0;
  energy = 100;
  score = 0;
  highScore = 0;
  bestShift = 1;
  shift = 1;
  shiftsCleared = 0;
  breachesHealedInShift = 0;
  breachesTargetInShift = 2;
  totalBreachesHealed = 0;
  combo = 1;
  comboTimer = 0;

  time = 0;
  pulsePhase = 0;
  pulseIntensity = 0;
  scrollOffset = 0;
  adrenalineTimer = 0;
  nextAdrenalineIn = 18;
  nextWbcIn = 14;
  nextBreachSpawnIn = 0;
  pressureWarnCooldown = 0;
  leakFlash = 0;

  alertText = '';
  alertKind: 'normal' | 'teal' | 'danger' = 'normal';
  alertTimer = 0;
  gameOverReason = '';

  cursorWorld = { x: WORLD_W * 0.5, y: WORLD_H * 0.5 };

  breaches: Breach[] = [];
  platelets: Platelet[] = [];
  strands: FibrinStrand[] = [];
  triangles: TriangleFill[] = [];
  rbcs: RedBloodCell[] = [];
  rogueClots: RogueClot[] = [];
  wbcs: WhiteBloodCell[] = [];
  particles: SimParticle[] = [];
  callouts: FloatingCallout[] = [];
  events: SimEvent[] = [];

  private nextId = 1;
  private lastBreachSide: BreachSide = 'bottom';
  private rngState = 133791;

  constructor() {
    this.seedAmbientWorld();
  }

  private rand(): number {
    this.rngState = (this.rngState * 1664525 + 1013904223) >>> 0;
    return this.rngState / 4294967296;
  }

  private randRange(min: number, max: number): number {
    return min + this.rand() * (max - min);
  }

  setRecords(highScore: number, bestShift: number): void {
    this.highScore = Math.max(this.highScore, highScore);
    this.bestShift = Math.max(this.bestShift, bestShift);
  }

  seedAmbientWorld(): void {
    this.breaches = [];
    this.platelets = [];
    this.strands = [];
    this.triangles = [];
    this.rogueClots = [];
    this.wbcs = [];
    this.particles = [];
    this.callouts = [];
    this.rbcs = [];
    for (let i = 0; i < 42; i++) {
      this.rbcs.push(this.createRbc(this.randRange(0, WORLD_W)));
    }
  }

  startNewRun(): void {
    this.screen = 'playing';
    this.paused = false;
    this.tool = 'weave';
    this.bloodVolume = 100;
    this.pressure = 22;
    this.ruptureTimer = 0;
    this.energy = 100;
    this.score = 0;
    this.shift = 1;
    this.shiftsCleared = 0;
    this.breachesHealedInShift = 0;
    this.breachesTargetInShift = 2;
    this.totalBreachesHealed = 0;
    this.combo = 1;
    this.comboTimer = 0;
    this.adrenalineTimer = 0;
    this.nextAdrenalineIn = 20;
    this.nextWbcIn = 15;
    this.nextBreachSpawnIn = 0;
    this.pressureWarnCooldown = 0;
    this.leakFlash = 0;
    this.gameOverReason = '';
    this.alertText = '';
    this.alertTimer = 0;

    this.seedAmbientWorld();
    // Spawn initial breach with 2 starter anchor platelets so player can immediately weave
    const first = this.spawnBreach('top', 580, 175);
    if (first) {
      this.forceAddPlatelet(first.x - first.width * 0.44, TOP_WALL_Y + 4, first.id);
      this.forceAddPlatelet(first.x + first.width * 0.44, TOP_WALL_Y + 4, first.id);
    }
    this.showAlert('SHIFT 1 • SEAL THE BREACH!', 'normal', 2.6);
  }

  private createRbc(x: number): RedBloodCell {
    const laneY = this.randRange(TOP_WALL_Y + 26, BOT_WALL_Y - 26);
    const centerDist = Math.abs(laneY - WORLD_H * 0.5) / ((BOT_WALL_Y - TOP_WALL_Y) * 0.5);
    const speedFactor = 1.15 - 0.35 * centerDist * centerDist;
    const scale = this.randRange(0.145, 0.19);
    return {
      id: this.nextId++,
      x,
      y: laneY,
      vx: this.randRange(118, 165) * speedFactor,
      vy: this.randRange(-8, 8),
      radius: 256 * scale * 0.42,
      angle: this.randRange(0, Math.PI * 2),
      spin: this.randRange(-1.8, 1.8),
      scale,
      leakingBreachId: null,
      escaped: false,
    };
  }

  private spawnBreach(forcedSide?: BreachSide, forcedX?: number, forcedWidth?: number): Breach | null {
    const side: BreachSide = forcedSide ?? (this.lastBreachSide === 'top' ? 'bottom' : 'top');
    this.lastBreachSide = side;

    const width = forcedWidth ?? Math.min(225, 165 + this.shift * 10 + this.randRange(-10, 16));
    let x = forcedX ?? this.randRange(320, 820);

    // Avoid overlapping existing breaches on the same side
    for (let attempt = 0; attempt < 10 && forcedX === undefined; attempt++) {
      const candidate = this.randRange(300, 840);
      const conflict = this.breaches.some(
        (b) => b.side === side && Math.abs(b.x - candidate) < (b.width + width) * 0.65 + 45
      );
      if (!conflict) {
        x = candidate;
        break;
      }
    }

    const breach: Breach = {
      id: this.nextId++,
      side,
      x,
      width,
      depth: 62,
      sealCoverage: 0,
      regenProgress: 0,
      state: 'open',
      triangleCount: 0,
      leakRate: 1,
      pulseGlow: 1,
      dissolveFlash: 0,
    };
    this.breaches.push(breach);
    this.events.push({ type: 'breach_open', x: breach.x, y: side === 'top' ? TOP_WALL_Y : BOT_WALL_Y });
    return breach;
  }

  private forceAddPlatelet(x: number, y: number, breachId: number): Platelet {
    const p: Platelet = {
      id: this.nextId++,
      x,
      y,
      breachId,
      radius: 17,
      pulsePhase: this.randRange(0, Math.PI * 2),
      bornAt: this.time,
    };
    this.platelets.push(p);
    return p;
  }

  showAlert(text: string, kind: 'normal' | 'teal' | 'danger' = 'normal', duration = 2.6): void {
    this.alertText = text;
    this.alertKind = kind;
    this.alertTimer = duration;
  }

  addCallout(x: number, y: number, text: string, color = '#ffe598'): void {
    this.callouts.push({ x, y, text, color, life: 1.15, maxLife: 1.15 });
  }

  spawnParticles(x: number, y: number, count: number, color: number, speed = 110): void {
    for (let i = 0; i < count; i++) {
      const a = this.randRange(0, Math.PI * 2);
      const sp = this.randRange(speed * 0.35, speed);
      const life = this.randRange(0.28, 0.65);
      this.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life,
        maxLife: life,
        size: this.randRange(2.5, 6.5),
        color,
      });
    }
    if (this.particles.length > 260) {
      this.particles.splice(0, this.particles.length - 260);
    }
  }

  getAdrenalineOffset(): { dx: number; dy: number } {
    if (this.adrenalineTimer <= 0 || this.screen !== 'playing') {
      return { dx: 0, dy: 0 };
    }
    return {
      dx: Math.sin(this.time * 29) * 9 + Math.cos(this.time * 43) * 5,
      dy: Math.cos(this.time * 33) * 9 + Math.sin(this.time * 47) * 5,
    };
  }

  findPlateletAt(x: number, y: number, extraRadius = 18): Platelet | null {
    let best: Platelet | null = null;
    let bestDist = Infinity;
    for (const p of this.platelets) {
      const d = Math.hypot(p.x - x, p.y - y);
      if (d <= p.radius + extraRadius && d < bestDist) {
        best = p;
        bestDist = d;
      }
    }
    return best;
  }

  findBreachForAnchor(x: number, y: number): { breach: Breach; clampedX: number; clampedY: number } | null {
    for (const b of this.breaches) {
      const wallY = b.side === 'top' ? TOP_WALL_Y : BOT_WALL_Y;
      const halfW = b.width * 0.5 + 54;
      if (x < b.x - halfW || x > b.x + halfW) continue;

      const minY = b.side === 'top' ? wallY - b.depth - 14 : wallY - 46;
      const maxY = b.side === 'top' ? wallY + 46 : wallY + b.depth + 14;
      if (y >= minY && y <= maxY) {
        const clampedX = Math.max(b.x - halfW + 6, Math.min(b.x + halfW - 6, x));
        const clampedY = Math.max(minY + 6, Math.min(maxY - 6, y));
        return { breach: b, clampedX, clampedY };
      }
    }
    return null;
  }

  findHealedBreachAt(x: number, y: number): Breach | null {
    for (const b of this.breaches) {
      if (b.state !== 'healed') continue;
      const wallY = b.side === 'top' ? TOP_WALL_Y : BOT_WALL_Y;
      const cy = b.side === 'top' ? wallY - 12 : wallY + 12;
      if (Math.abs(x - b.x) <= b.width * 0.68 + 30 && Math.abs(y - cy) <= 95) {
        return b;
      }
    }
    return null;
  }

  tryInteractHazardAt(x: number, y: number, isPlasmin: boolean): boolean {
    // 1. Check Rogue Clots first (high priority!)
    for (let i = this.rogueClots.length - 1; i >= 0; i--) {
      const c = this.rogueClots[i];
      if (Math.hypot(c.x - x, c.y - y) <= c.radius + 26) {
        c.hp -= isPlasmin ? 2 : 1;
        c.hitFlash = 0.22;
        if (c.hp <= 0) {
          this.rogueClots.splice(i, 1);
          this.pressure = Math.max(18, this.pressure - (c.lodged ? 20 : 8));
          const pts = 60;
          this.addScore(pts);
          this.energy = Math.min(100, this.energy + 6);
          this.spawnParticles(c.x, c.y, 18, isPlasmin ? 0x4ef2d2 : 0xff7b54, 140);
          this.addCallout(c.x, c.y - 16, `CLOT CLEARED +${pts}`, isPlasmin ? '#7cfce5' : '#ffd166');
          this.events.push({ type: isPlasmin ? 'plasmin' : 'shoo', x: c.x, y: c.y });
        } else {
          this.spawnParticles(c.x, c.y, 8, 0xffa94d, 90);
          this.addCallout(c.x, c.y - 14, 'CRACKED!', '#ffb76b');
          this.events.push({ type: 'shoo', x: c.x, y: c.y });
        }
        return true;
      }
    }

    // 2. Check White Blood Cells (shoo/deflect!)
    for (const w of this.wbcs) {
      if (Math.hypot(w.x - x, w.y - y) <= w.radius + 24) {
        w.shooedTimer = 3.2;
        w.targetStrandId = null;
        w.hitFlash = 0.25;
        const pushAngle = Math.atan2(w.y - y, w.x - x);
        w.vx = Math.cos(pushAngle) * 190 + 130;
        w.vy = Math.sin(pushAngle) * 160;
        this.addScore(35);
        this.spawnParticles(w.x, w.y, 12, 0xb8f3ff, 120);
        this.addCallout(w.x, w.y - 20, 'WBC SHOOED +35', '#c4f6ff');
        this.events.push({ type: 'shoo', x: w.x, y: w.y });
        return true;
      }
    }

    return false;
  }

  tryPlacePlatelet(x: number, y: number): Platelet | null {
    if (this.screen !== 'playing' || this.paused) return null;
    const existing = this.findPlateletAt(x, y, 10);
    if (existing) return existing;

    const spot = this.findBreachForAnchor(x, y);
    if (!spot) return null;

    if (this.energy < PLATELET_COST) {
      this.addCallout(x, y - 16, 'LOW ATP ENERGY', '#ff8c7a');
      return null;
    }

    this.energy -= PLATELET_COST;
    const p = this.forceAddPlatelet(spot.clampedX, spot.clampedY, spot.breach.id);
    this.spawnParticles(p.x, p.y, 10, 0xf7c95c, 85);
    this.events.push({ type: 'platelet', x: p.x, y: p.y });
    return p;
  }

  tryWeaveStrand(aId: number, bId: number): FibrinStrand | null {
    if (this.screen !== 'playing' || this.paused) return null;
    if (aId === bId) return null;

    const a = this.platelets.find((p) => p.id === aId);
    const b = this.platelets.find((p) => p.id === bId);
    if (!a || !b) return null;

    const dist = Math.hypot(a.x - b.x, a.y - b.y);
    if (dist > MAX_STRAND_LEN || dist < 18) {
      this.addCallout((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, 'TOO FAR TO WEAVE', '#ffb478');
      return null;
    }

    const exists = this.strands.some(
      (s) => (s.aId === aId && s.bId === bId) || (s.aId === bId && s.bId === aId)
    );
    if (exists) return null;

    if (this.energy < STRAND_COST) {
      this.addCallout((a.x + b.x) * 0.5, (a.y + b.y) * 0.5, 'LOW ATP ENERGY', '#ff8c7a');
      return null;
    }

    this.energy -= STRAND_COST;
    const breachId = a.breachId;
    const prevTriangles = this.triangles.length;

    const strand: FibrinStrand = {
      id: this.nextId++,
      aId,
      bId,
      breachId,
      health: 100,
      maxHealth: 100,
      tension: 0,
      triangulated: false,
      vibration: 1,
      wbcNibbled: 0,
    };
    this.strands.push(strand);
    this.recomputeTrusses();

    const midX = (a.x + b.x) * 0.5;
    const midY = (a.y + b.y) * 0.5;
    this.spawnParticles(midX, midY, 12, 0xffe598, 95);

    if (this.triangles.length > prevTriangles) {
      this.addScore(45);
      this.addCallout(midX, midY - 14, 'TRUSS LOCK! +45', '#ffe598');
      this.events.push({ type: 'truss', x: midX, y: midY });
    } else {
      this.addScore(15);
      this.events.push({ type: 'weave', x: midX, y: midY });
    }

    return strand;
  }

  tryApplyPlasminAt(x: number, y: number): boolean {
    if (this.screen !== 'playing' || this.paused) return false;

    // Plasmin can dissolve a rogue clot in one click!
    if (this.tryInteractHazardAt(x, y, true)) {
      return true;
    }

    const healed = this.findHealedBreachAt(x, y);
    if (healed) {
      this.dissolveBreach(healed);
      return true;
    }

    // Check if player tapped a sealed-but-still-healing breach
    for (const b of this.breaches) {
      const wallY = b.side === 'top' ? TOP_WALL_Y : BOT_WALL_Y;
      if (Math.abs(x - b.x) <= b.width * 0.65 && Math.abs(y - wallY) <= 90) {
        if (b.state === 'sealed') {
          this.addCallout(b.x, wallY, `HEALING ${Math.round(b.regenProgress * 100)}%`, '#98f5e1');
          return true;
        }
      }
    }
    return false;
  }

  private dissolveBreach(breach: Breach): void {
    const wallY = breach.side === 'top' ? TOP_WALL_Y : BOT_WALL_Y;
    // Remove all platelets and strands belonging to this breach with sparkling plasmin particles
    for (const p of this.platelets) {
      if (p.breachId === breach.id) {
        this.spawnParticles(p.x, p.y, 10, 0x4ef2d2, 110);
      }
    }
    this.platelets = this.platelets.filter((p) => p.breachId !== breach.id);
    this.strands = this.strands.filter((s) => s.breachId !== breach.id);
    this.breaches = this.breaches.filter((b) => b.id !== breach.id);
    this.recomputeTrusses();

    // Rewards
    const pts = Math.round(250 * this.combo);
    this.addScore(pts);
    this.combo = Math.min(4, this.combo + 0.5);
    this.comboTimer = 14;
    this.energy = Math.min(100, this.energy + 34);
    this.bloodVolume = Math.min(100, this.bloodVolume + 8);
    this.pressure = Math.max(18, this.pressure - 12);

    this.breachesHealedInShift += 1;
    this.totalBreachesHealed += 1;

    this.spawnParticles(breach.x, wallY, 28, 0x4ef2d2, 165);
    this.spawnParticles(breach.x, wallY, 16, 0xffe598, 120);
    this.addCallout(breach.x, wallY + (breach.side === 'top' ? 28 : -28), `CLEAN DISSOLVE +${pts}`, '#7cfce5');
    this.events.push({ type: 'plasmin', x: breach.x, y: wallY });
    this.events.push({ type: 'bonus', x: breach.x, y: wallY });

    // Check shift advancement
    if (this.breachesHealedInShift >= this.breachesTargetInShift) {
      this.advanceShift();
    } else if (this.breaches.length === 0) {
      this.nextBreachSpawnIn = 1.2;
    }
  }

  private advanceShift(): void {
    this.shiftsCleared += 1;
    this.shift += 1;
    this.bestShift = Math.max(this.bestShift, this.shift);
    this.breachesHealedInShift = 0;
    this.breachesTargetInShift = Math.min(6, 2 + this.shift);
    const bonus = 200 * this.shiftsCleared;
    this.addScore(bonus);
    this.energy = Math.min(100, this.energy + 25);
    this.bloodVolume = Math.min(100, this.bloodVolume + 12);
    this.showAlert(`SHIFT ${this.shift} • +${bonus} SHIFT BONUS!`, 'teal', 3.0);
    this.events.push({ type: 'shift_clear' });
    this.nextBreachSpawnIn = 1.5;
  }

  private addScore(points: number): void {
    this.score += points;
    if (this.score > this.highScore) {
      this.highScore = this.score;
    }
  }

  recomputeTrusses(): void {
    const adj = new Map<number, Set<number>>();
    for (const s of this.strands) {
      s.triangulated = false;
      if (!adj.has(s.aId)) adj.set(s.aId, new Set());
      if (!adj.has(s.bId)) adj.set(s.bId, new Set());
      adj.get(s.aId)!.add(s.bId);
      adj.get(s.bId)!.add(s.aId);
    }

    const plateletMap = new Map<number, Platelet>();
    for (const p of this.platelets) plateletMap.set(p.id, p);

    const triKeys = new Set<string>();
    const newTriangles: TriangleFill[] = [];
    const breachTriCounts = new Map<number, number>();

    for (const s of this.strands) {
      const neighborsA = adj.get(s.aId);
      const neighborsB = adj.get(s.bId);
      if (!neighborsA || !neighborsB) continue;

      for (const cId of neighborsA) {
        if (cId !== s.bId && neighborsB.has(cId)) {
          s.triangulated = true;
          const sorted = [s.aId, s.bId, cId].sort((u, v) => u - v);
          const key = `${sorted[0]}_${sorted[1]}_${sorted[2]}`;
          if (!triKeys.has(key)) {
            triKeys.add(key);
            const pa = plateletMap.get(sorted[0]);
            const pb = plateletMap.get(sorted[1]);
            const pc = plateletMap.get(sorted[2]);
            if (pa && pb && pc) {
              const breach = this.breaches.find((b) => b.id === s.breachId);
              newTriangles.push({
                ax: pa.x,
                ay: pa.y,
                bx: pb.x,
                by: pb.y,
                cx: pc.x,
                cy: pc.y,
                breachId: s.breachId,
                healed: breach?.state === 'healed',
              });
              breachTriCounts.set(s.breachId, (breachTriCounts.get(s.breachId) ?? 0) + 1);
            }
          }
        }
      }
    }

    this.triangles = newTriangles;

    // Recompute breach seal coverage
    for (const b of this.breaches) {
      b.triangleCount = breachTriCounts.get(b.id) ?? 0;
      const wallY = b.side === 'top' ? TOP_WALL_Y : BOT_WALL_Y;
      const breachStrands = this.strands.filter((s) => s.breachId === b.id);
      if (breachStrands.length === 0) {
        b.sealCoverage = 0;
        if (b.state === 'sealed') b.state = 'open';
        continue;
      }

      const samples = 14;
      let covered = 0;
      for (let i = 0; i < samples; i++) {
        const sx = b.x - b.width * 0.46 + (i / (samples - 1)) * (b.width * 0.92);
        let sampleWeight = 0;
        for (const s of breachStrands) {
          const pa = plateletMap.get(s.aId);
          const pb = plateletMap.get(s.bId);
          if (!pa || !pb) continue;
          const d = pointToSegmentDist(sx, wallY, pa.x, pa.y, pb.x, pb.y);
          if (d < 42) {
            sampleWeight = Math.max(sampleWeight, s.triangulated ? 1.25 : 0.92);
          }
        }
        covered += Math.min(1, sampleWeight);
      }

      const triBonus = Math.min(0.24, b.triangleCount * 0.12);
      b.sealCoverage = Math.min(1, covered / samples + triBonus);

      if (b.state === 'open' && b.sealCoverage >= SEAL_THRESHOLD) {
        b.state = 'sealed';
        this.addCallout(b.x, wallY + (b.side === 'top' ? 28 : -28), 'BREACH SEALED! HEALING...', '#ffe598');
      } else if (b.state === 'sealed' && b.sealCoverage < SEAL_THRESHOLD * 0.72) {
        b.state = 'open';
      }
    }
  }

  step(rawDt: number): void {
    const dt = Math.min(0.05, Math.max(0, rawDt));
    if (dt <= 0) return;

    // Even on title screen, animate heartbeat & flowing RBCs!
    this.time += dt;
    const bpm = (this.adrenalineTimer > 0 ? 116 : 74 + Math.min(26, (this.shift - 1) * 5));
    this.pulsePhase += (dt * bpm) / 60;
    const beatFrac = this.pulsePhase % 1;
    // Double-peak systolic heartbeat curve
    const peak1 = Math.exp(-Math.pow((beatFrac - 0.14) / 0.065, 2));
    const peak2 = 0.55 * Math.exp(-Math.pow((beatFrac - 0.30) / 0.08, 2));
    this.pulseIntensity = Math.min(1, peak1 + peak2);

    const flowSpeed = 1 + this.pulseIntensity * 0.75 + (this.adrenalineTimer > 0 ? 0.3 : 0);
    this.scrollOffset = (this.scrollOffset + dt * 52 * flowSpeed) % 2048;

    this.updateParticlesAndCallouts(dt);

    if (this.screen !== 'playing' || this.paused) {
      this.updateRbcs(dt, flowSpeed, false);
      return;
    }

    // Alert timer & combo decay
    if (this.alertTimer > 0) this.alertTimer = Math.max(0, this.alertTimer - dt);
    if (this.leakFlash > 0) this.leakFlash = Math.max(0, this.leakFlash - dt * 2.5);
    if (this.pressureWarnCooldown > 0) this.pressureWarnCooldown = Math.max(0, this.pressureWarnCooldown - dt);
    if (this.comboTimer > 0) {
      this.comboTimer -= dt;
      if (this.comboTimer <= 0) this.combo = 1;
    }

    // Regenerate ATP energy smoothly
    const energyRegen = 6.2 + (this.shift > 2 ? 1.0 : 0);
    this.energy = Math.min(100, this.energy + energyRegen * dt);

    // Spawn breaches according to shift cadence
    const maxConcurrent = this.shift === 1 ? 1 : this.shift === 2 ? 2 : Math.min(3, 2 + Math.floor((this.shift - 2) / 2));
    const remainingToSpawn = this.breachesTargetInShift - this.breachesHealedInShift - this.breaches.length;
    if (remainingToSpawn > 0 && this.breaches.length < maxConcurrent) {
      this.nextBreachSpawnIn -= dt;
      if (this.nextBreachSpawnIn <= 0) {
        this.spawnBreach();
        this.nextBreachSpawnIn = Math.max(5.5, 10.5 - this.shift * 0.8);
      }
    }

    // Mid-shift disruption 1: Adrenaline surges (Shift 2+)
    if (this.shift >= 2) {
      if (this.adrenalineTimer > 0) {
        this.adrenalineTimer = Math.max(0, this.adrenalineTimer - dt);
      } else {
        this.nextAdrenalineIn -= dt;
        if (this.nextAdrenalineIn <= 0) {
          this.adrenalineTimer = 4.5;
          this.nextAdrenalineIn = Math.max(15, 24 - this.shift * 1.4);
          this.showAlert('ADRENALINE SURGE! AIM ERRATIC', 'danger', 3.4);
          this.events.push({ type: 'adrenaline' });
        }
      }
    }

    // Mid-shift disruption 2: Overzealous WBC patrols
    if (this.shift >= 2 || this.breachesHealedInShift >= 1) {
      this.nextWbcIn -= dt;
      if (this.nextWbcIn <= 0 && this.wbcs.length < (this.shift >= 3 ? 2 : 1) && this.strands.length > 0) {
        this.spawnWbc();
        this.nextWbcIn = Math.max(10, 18 - this.shift * 1.3);
      }
    }

    // Update breaches (regeneration & healed state)
    let healedCount = 0;
    for (const b of this.breaches) {
      if (b.state === 'sealed') {
        const regenSpeed = 0.135 + Math.min(0.05, b.triangleCount * 0.02);
        b.regenProgress = Math.min(1, b.regenProgress + regenSpeed * dt);
        if (b.regenProgress >= 1) {
          b.state = 'healed';
          for (const tri of this.triangles) {
            if (tri.breachId === b.id) tri.healed = true;
          }
          const wallY = b.side === 'top' ? TOP_WALL_Y : BOT_WALL_Y;
          this.addCallout(b.x, wallY + (b.side === 'top' ? 30 : -30), 'HEALED! APPLY PLASMIN', '#7cfce5');
          this.showAlert('TISSUE HEALED • APPLY PLASMIN [E / RIGHT-CLICK]', 'teal', 3.2);
          this.events.push({ type: 'bonus', x: b.x, y: wallY });
        }
      } else if (b.state === 'healed') {
        healedCount += 1;
      }
    }

    // Update Fibrin strand stress from systolic pulse
    this.updateStrands(dt);

    // Update RBCs (flow, leak, deflect)
    this.updateRbcs(dt, flowSpeed, true);

    // Update Rogue Clots & Vessel Pressure
    this.updateRogueClotsAndPressure(dt, flowSpeed, healedCount);

    // Update WBC patrols
    this.updateWbcs(dt);

    // Check loss conditions
    if (this.bloodVolume <= 0) {
      this.bloodVolume = 0;
      this.triggerGameOver('Critical blood loss from unsealed vascular breaches.');
    } else if (this.ruptureTimer >= 1) {
      this.triggerGameOver('Vessel ruptured under extreme downstream clot pressure!');
    }
  }

  private updateStrands(dt: number): void {
    const plateletMap = new Map<number, Platelet>();
    for (const p of this.platelets) plateletMap.set(p.id, p);

    const snapped: FibrinStrand[] = [];
    for (const s of this.strands) {
      const breach = this.breaches.find((b) => b.id === s.breachId);
      const isHealed = breach?.state === 'healed';
      s.vibration = Math.max(0, s.vibration - dt * 2.8);
      s.wbcNibbled = Math.max(0, s.wbcNibbled - dt * 2.5);

      if (!isHealed) {
        // Systolic pulse + pressure stress; triangulated trusses resist 45% more!
        const resistance = s.triangulated ? 0.48 : 1.0;
        const pressureMult = 0.6 + (this.pressure / 100) * 1.45;
        const adrenalineMult = this.adrenalineTimer > 0 ? 1.45 : 1.0;
        const wear = (0.7 + this.pulseIntensity * 3.8) * resistance * pressureMult * adrenalineMult;
        s.health -= wear * dt;
        s.tension = Math.min(1, (1 - s.health / s.maxHealth) * 0.85 + this.pulseIntensity * 0.25);
        if (s.health <= 0) {
          snapped.push(s);
        }
      } else {
        s.tension = 0.08;
      }
    }

    if (snapped.length > 0) {
      const snappedIds = new Set(snapped.map((s) => s.id));
      this.strands = this.strands.filter((s) => !snappedIds.has(s.id));
      for (const s of snapped) {
        const pa = plateletMap.get(s.aId);
        const pb = plateletMap.get(s.bId);
        if (pa && pb) {
          const mx = (pa.x + pb.x) * 0.5;
          const my = (pa.y + pb.y) * 0.5;
          this.spawnParticles(mx, my, 16, 0xff5a5f, 130);
          this.addCallout(mx, my - 10, 'STRAND SNAPPED!', '#ff7675');
          this.events.push({ type: 'snap', x: mx, y: my });
          // Spawn a rogue clot drifting downstream!
          this.spawnRogueClot(mx, Math.max(TOP_WALL_Y + 35, Math.min(BOT_WALL_Y - 35, my)));
        }
      }
      this.recomputeTrusses();
    }
  }

  spawnRogueClot(x: number, y: number): void {
    if (this.rogueClots.length >= 4) return;
    this.rogueClots.push({
      id: this.nextId++,
      x,
      y,
      vx: this.randRange(68, 92),
      vy: (WORLD_H * 0.5 - y) * 0.25,
      radius: 26,
      hp: 2,
      maxHp: 2,
      lodged: false,
      angle: this.randRange(0, Math.PI * 2),
      hitFlash: 0,
    });
    this.showAlert('ROGUE CLOT DRIFTING! CLICK TO BREAK UP', 'danger', 2.6);
  }

  private spawnWbc(): void {
    const y = this.randRange(TOP_WALL_Y + 60, BOT_WALL_Y - 60);
    this.wbcs.push({
      id: this.nextId++,
      x: -40,
      y,
      vx: 72,
      vy: 0,
      radius: 28,
      targetStrandId: null,
      shooedTimer: 0,
      wobblePhase: this.randRange(0, Math.PI * 2),
      hitFlash: 0,
    });
    this.showAlert('WHITE BLOOD CELL PATROL • CLICK TO SHOO!', 'normal', 2.5);
  }

  private updateRbcs(dt: number, flowSpeed: number, interactive: boolean): void {
    const plateletMap = new Map<number, Platelet>();
    if (interactive) {
      for (const p of this.platelets) plateletMap.set(p.id, p);
    }

    for (const r of this.rbcs) {
      r.angle += r.spin * dt;
      const prevX = r.x;
      const prevY = r.y;

      // Base laminar flow + heartbeat surge
      r.x += r.vx * flowSpeed * dt;
      r.y += r.vy * dt;

      if (interactive) {
        // Check proximity to open breaches
        let pulled = false;
        for (const b of this.breaches) {
          if (b.state !== 'open') continue;
          const wallY = b.side === 'top' ? TOP_WALL_Y : BOT_WALL_Y;
          const dx = Math.abs(r.x - b.x);
          const dy = Math.abs(r.y - wallY);
          if (dx < b.width * 0.52 && dy < 155) {
            const suction = (1 - dy / 155) * (1 - b.sealCoverage * 0.88) * 320;
            const dir = b.side === 'top' ? -1 : 1;
            r.vy += dir * suction * dt;
            r.leakingBreachId = b.id;
            pulled = true;
            break;
          }
        }
        if (!pulled) {
          // Gentle centering back into lumen
          r.vy *= 0.94;
          r.leakingBreachId = null;
        }

        // Deflect off Fibrin strands!
        if (r.leakingBreachId !== null) {
          for (const s of this.strands) {
            if (s.breachId !== r.leakingBreachId) continue;
            const pa = plateletMap.get(s.aId);
            const pb = plateletMap.get(s.bId);
            if (!pa || !pb) continue;
            const d = pointToSegmentDist(r.x, r.y, pa.x, pa.y, pb.x, pb.y);
            if (d < r.radius + 7) {
              const b = this.breaches.find((br) => br.id === s.breachId);
              const bounceDir = b?.side === 'top' ? 1 : -1;
              r.vy = bounceDir * Math.max(95, Math.abs(r.vy) * 0.9);
              r.y = prevY + bounceDir * 6;
              s.vibration = Math.min(1, s.vibration + 0.55);
              s.health -= s.triangulated ? 0.55 : 1.25;
              break;
            }
          }
        }

        // Wall containment vs Breach escape
        if (r.y < TOP_WALL_Y + r.radius * 0.6) {
          const openTop = this.breaches.find(
            (b) => b.side === 'top' && b.state === 'open' && Math.abs(r.x - b.x) < b.width * 0.45
          );
          if (openTop) {
            if (r.y < TOP_WALL_Y - openTop.depth) {
              // Escaped! Blood loss!
              this.bloodVolume = Math.max(0, this.bloodVolume - 2.4);
              this.leakFlash = 1;
              this.spawnParticles(r.x, TOP_WALL_Y - openTop.depth + 8, 5, 0xff384c, 70);
              this.respawnRbc(r);
              continue;
            }
          } else {
            r.y = TOP_WALL_Y + r.radius * 0.6;
            r.vy = Math.abs(r.vy) * 0.5;
          }
        } else if (r.y > BOT_WALL_Y - r.radius * 0.6) {
          const openBot = this.breaches.find(
            (b) => b.side === 'bottom' && b.state === 'open' && Math.abs(r.x - b.x) < b.width * 0.45
          );
          if (openBot) {
            if (r.y > BOT_WALL_Y + openBot.depth) {
              this.bloodVolume = Math.max(0, this.bloodVolume - 2.4);
              this.leakFlash = 1;
              this.spawnParticles(r.x, BOT_WALL_Y + openBot.depth - 8, 5, 0xff384c, 70);
              this.respawnRbc(r);
              continue;
            }
          } else {
            r.y = BOT_WALL_Y - r.radius * 0.6;
            r.vy = -Math.abs(r.vy) * 0.5;
          }
        }
      } else {
        // Title screen gentle wave
        r.y += Math.sin(this.time * 2 + r.id) * 14 * dt;
        r.y = Math.max(TOP_WALL_Y + 24, Math.min(BOT_WALL_Y - 24, r.y));
      }

      if (r.x > WORLD_W + 40) {
        this.respawnRbc(r);
      } else if (Number.isNaN(r.x) || Number.isNaN(r.y)) {
        r.x = prevX;
        r.y = WORLD_H * 0.5;
      }
    }
  }

  private respawnRbc(r: RedBloodCell): void {
    r.x = -this.randRange(20, 75);
    r.y = this.randRange(TOP_WALL_Y + 26, BOT_WALL_Y - 26);
    r.vy = this.randRange(-10, 10);
    r.leakingBreachId = null;
  }

  private updateRogueClotsAndPressure(dt: number, flowSpeed: number, healedCount: number): void {
    let lodgedCount = 0;
    for (const c of this.rogueClots) {
      c.hitFlash = Math.max(0, c.hitFlash - dt);
      if (!c.lodged) {
        c.angle += dt * 1.4;
        c.x += c.vx * flowSpeed * dt;
        c.y += c.vy * dt;
        c.y += (WORLD_H * 0.5 - c.y) * 0.5 * dt;
        if (c.x >= CONSTRICTION_X) {
          c.lodged = true;
          c.x = CONSTRICTION_X + this.randRange(-14, 24);
          this.showAlert('DOWNSTREAM BLOCKAGE! PRESSURE SPIKING!', 'danger', 3.0);
          this.events.push({ type: 'pulse_warn' });
        }
      } else {
        lodgedCount += 1;
        c.angle += Math.sin(this.time * 18) * 0.04;
      }
    }

    // Compute target baseline pressure
    const basePressure = 22 + this.shift * 3 + (this.adrenalineTimer > 0 ? 14 : 0) + healedCount * 7;
    if (lodgedCount > 0) {
      this.pressure = Math.min(100, this.pressure + (10.5 * lodgedCount) * dt);
    } else {
      this.pressure += (basePressure - this.pressure) * Math.min(1, dt * 1.6);
    }

    // Critical pressure rupture countdown + heartbeat warning
    if (this.pressure >= 78 && this.pressureWarnCooldown <= 0) {
      this.events.push({ type: 'pulse_warn' });
      this.pressureWarnCooldown = 1.05;
    }

    if (this.pressure >= 96) {
      this.ruptureTimer = Math.min(1, this.ruptureTimer + dt * 0.28);
    } else {
      this.ruptureTimer = Math.max(0, this.ruptureTimer - dt * 0.45);
    }
  }

  private updateWbcs(dt: number): void {
    const plateletMap = new Map<number, Platelet>();
    for (const p of this.platelets) plateletMap.set(p.id, p);

    for (let i = this.wbcs.length - 1; i >= 0; i--) {
      const w = this.wbcs[i];
      w.wobblePhase += dt * 4.5;
      w.hitFlash = Math.max(0, w.hitFlash - dt);

      if (w.shooedTimer > 0) {
        w.shooedTimer -= dt;
        w.x += w.vx * dt;
        w.y += w.vy * dt;
        w.vx *= 0.97;
        w.vy *= 0.96;
        if (w.x > WORLD_W + 70 || w.y < -60 || w.y > WORLD_H + 60) {
          this.wbcs.splice(i, 1);
        }
        continue;
      }

      // Seek nearest active fibrin strand
      let target: FibrinStrand | null = null;
      let targetX = WORLD_W + 120;
      let targetY = w.y;
      let bestDist = Infinity;

      for (const s of this.strands) {
        const pa = plateletMap.get(s.aId);
        const pb = plateletMap.get(s.bId);
        if (!pa || !pb) continue;
        const mx = (pa.x + pb.x) * 0.5;
        const my = (pa.y + pb.y) * 0.5;
        const d = Math.hypot(mx - w.x, my - w.y);
        if (d < bestDist) {
          bestDist = d;
          target = s;
          targetX = mx;
          targetY = my;
        }
      }

      if (target) {
        w.targetStrandId = target.id;
        const dx = targetX - w.x;
        const dy = targetY - w.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 34) {
          const speed = 78;
          w.vx += ((dx / dist) * speed - w.vx) * Math.min(1, dt * 3.5);
          w.vy += ((dy / dist) * speed - w.vy) * Math.min(1, dt * 3.5);
          w.x += w.vx * dt;
          w.y += w.vy * dt;
        } else {
          // Nibbling scaffolding!
          target.health -= 18 * dt;
          target.wbcNibbled = 1;
          target.vibration = 0.85;
          w.x += Math.sin(w.wobblePhase * 2) * 14 * dt;
          w.y += Math.cos(w.wobblePhase * 2) * 14 * dt;
        }
      } else {
        // Drift downstream peacefully
        w.x += 85 * dt;
        w.y += Math.sin(w.wobblePhase) * 20 * dt;
      }

      if (w.x > WORLD_W + 80) {
        this.wbcs.splice(i, 1);
      }
    }
  }

  private updateParticlesAndCallouts(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      p.life -= dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.y -= 28 * dt;
      c.life -= dt;
      if (c.life <= 0) this.callouts.splice(i, 1);
    }
  }

  private triggerGameOver(reason: string): void {
    this.screen = 'gameover';
    this.gameOverReason = reason;
    this.events.push({ type: 'gameover' });
  }

  consumeEvents(): SimEvent[] {
    if (this.events.length === 0) return [];
    const copy = this.events;
    this.events = [];
    return copy;
  }

  getContextualHint(isTouch: boolean): string {
    const tapVerb = isTouch ? 'Tap' : 'Click';
    const hasLodgedClot = this.rogueClots.some((c) => c.lodged);
    if (hasLodgedClot) {
      return `URGENT: ${tapVerb} the lodged Rogue Clot on the right to relieve pressure!`;
    }
    if (this.rogueClots.length > 0) {
      return `${tapVerb} the drifting Rogue Clot before it blocks the downstream vessel!`;
    }
    if (this.wbcs.length > 0) {
      return `Overzealous WBC patrolling! ${tapVerb} it to shoo it away from your Fibrin mesh.`;
    }
    const hasHealed = this.breaches.some((b) => b.state === 'healed');
    if (hasHealed) {
      return isTouch
        ? 'Tissue healed! Switch to PLASMIN and tap the glowing teal patch to dissolve it.'
        : 'Tissue healed! Press [E] or Right-Click the glowing teal patch to dissolve with Plasmin.';
    }
    const open = this.breaches.find((b) => b.state === 'open');
    if (open) {
      if (this.strands.length === 0) {
        return `Drag between golden Platelets—or ${tapVerb.toLowerCase()} breach edges to anchor more—to weave Fibrin!`;
      }
      if (open.triangleCount === 0) {
        return 'Triangulate 3 Fibrin strands across the breach to lock a reinforced Truss!';
      }
      return `Weave more Fibrin across the breach (${Math.round(open.sealCoverage * 100)}% sealed) to stop blood loss.`;
    }
    return 'Breach sealed! Watch endothelial tissue regenerate, then dissolve with Plasmin.';
  }

  getHudSnapshot(isTouch: boolean): HudSnapshot {
    return {
      screen: this.screen,
      paused: this.paused,
      tool: this.tool,
      bloodVolume: this.bloodVolume,
      pressure: this.pressure,
      ruptureTimer: this.ruptureTimer,
      energy: this.energy,
      score: this.score,
      highScore: this.highScore,
      shift: this.shift,
      bestShift: this.bestShift,
      breachesHealedInShift: this.breachesHealedInShift,
      breachesTargetInShift: this.breachesTargetInShift,
      totalBreachesHealed: this.totalBreachesHealed,
      shiftsCleared: this.shiftsCleared,
      combo: this.combo,
      adrenalineActive: this.adrenalineTimer > 0,
      hasHealedBreach: this.breaches.some((b) => b.state === 'healed'),
      hasRogueClot: this.rogueClots.length > 0,
      hasWbc: this.wbcs.length > 0,
      alertText: this.alertTimer > 0 ? this.alertText : '',
      alertKind: this.alertKind,
      hintText: this.getContextualHint(isTouch),
      gameOverReason: this.gameOverReason,
    };
  }
}

function pointToSegmentDist(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-4) return Math.hypot(px - ax, py - ay);
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / lenSq));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
