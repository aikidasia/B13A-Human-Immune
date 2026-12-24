import Phaser from 'phaser';
import type { BoneAudio } from '../audio';
import { PALETTE, edgeKey } from '../config';
import type { BoneTrussSim } from '../simulation';
import type { EnvironmentMode } from '../types';

interface WorkerVfx {
  sprite: Phaser.GameObjects.Image;
  ax: number;
  ay: number;
  bx: number;
  by: number;
  t: number;
  duration: number;
}

interface SparkParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: number;
  size: number;
}

interface ShockwaveRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  life: number;
  maxLife: number;
}

interface TractorBeam {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  life: number;
  maxLife: number;
}

export class TrussScene extends Phaser.Scene {
  private sim!: BoneTrussSim;
  private audio!: BoneAudio;
  private onReady?: () => void;
  private onHudFrame?: () => void;

  private bgEarth!: Phaser.GameObjects.Image;
  private bgSpace!: Phaser.GameObjects.Image;
  private spaceBlend = 0;

  private gLattice!: Phaser.GameObjects.Graphics;
  private gVectors!: Phaser.GameObjects.Graphics;
  private gStruts!: Phaser.GameObjects.Graphics;
  private gNodes!: Phaser.GameObjects.Graphics;
  private gOverlay!: Phaser.GameObjects.Graphics;

  private meteorSprites = new Map<number, Phaser.GameObjects.Image>();
  private workers: WorkerVfx[] = [];
  private sparks: SparkParticle[] = [];
  private rings: ShockwaveRing[] = [];
  private beams: TractorBeam[] = [];

  // Chamber layout rect in viewport pixels
  private chamber = { x: 100, y: 100, w: 800, h: 400 };

  // Pointer interaction state
  private dragStartNode: number | null = null;
  private dragCurrentX = 0;
  private dragCurrentY = 0;
  private hoveredNode: number | null = null;
  private hoveredEdge: [number, number] | null = null;
  private sweepActive = false;
  private sweepTrail: Array<{ x: number; y: number }> = [];

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'TrussScene' });
  }

  configure(
    sim: BoneTrussSim,
    audio: BoneAudio,
    onReady: () => void,
    onHudFrame: () => void
  ): void {
    this.sim = sim;
    this.audio = audio;
    this.onReady = onReady;
    this.onHudFrame = onHudFrame;
  }

  preload(): void {
    this.load.image('bg_earth', 'assets/backgrounds/bg_earth.png');
    this.load.image('bg_space', 'assets/backgrounds/bg_space.png');
    this.load.image('osteoblast', 'assets/sprites/osteoblast.png');
    this.load.image('osteoclast', 'assets/sprites/osteoclast.png');
    this.load.image('micrometeorite', 'assets/sprites/micrometeorite.png');
  }

  create(): void {
    this.dragStartNode = null;
    this.hoveredNode = null;
    this.hoveredEdge = null;
    this.sweepActive = false;
    this.sweepTrail = [];
    this.workers = [];
    this.sparks = [];
    this.rings = [];
    this.beams = [];
    this.meteorSprites.clear();

    this.bgEarth = this.add.image(0, 0, 'bg_earth').setOrigin(0.5, 0.5).setDepth(0);
    this.bgSpace = this.add
      .image(0, 0, 'bg_space')
      .setOrigin(0.5, 0.5)
      .setDepth(1)
      .setAlpha(0);

    this.gLattice = this.add.graphics().setDepth(3);
    this.gVectors = this.add.graphics().setDepth(4);
    this.gStruts = this.add.graphics().setDepth(5);
    this.gNodes = this.add.graphics().setDepth(6);
    this.gOverlay = this.add.graphics().setDepth(9);

    this.updateLayout(this.scale.width, this.scale.height);

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.updateLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.bindInput();
    this.bindSimEvents();

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      this.unbindSimEvents();
    });

    this.onReady?.();
  }

  private onStrutBuilt = (payload: {
    a: number;
    b: number;
    level: number;
    aligned: boolean;
    cost: number;
  }): void => {
    this.audio.playBuild(payload.aligned, payload.level);
    const pA = this.nodePos(payload.a);
    const pB = this.nodePos(payload.b);
    const mx = (pA.x + pB.x) * 0.5;
    const my = (pA.y + pB.y) * 0.5;

    // Spawn an Osteoblast worker cell zipping along the strut
    const sprite = this.add
      .image(pA.x, pA.y, 'osteoblast')
      .setDepth(8)
      .setScale(0.18);
    this.workers.push({
      sprite,
      ax: pA.x,
      ay: pA.y,
      bx: pB.x,
      by: pB.y,
      t: 0,
      duration: 0.42,
    });

    this.emitSparks(mx, my, payload.aligned ? PALETTE.cyan : PALETTE.ivory, 12);
    if (payload.aligned) {
      this.spawnCallout(mx, my - 12, '+50% ALIGNED', '#22E5F2');
    } else if (payload.level > 1) {
      this.spawnCallout(mx, my - 12, `TIER ${payload.level}`, '#F5F0E6');
    }
  };

  private onStrutDissolved = (payload: {
    a: number;
    b: number;
    reclaimed: number;
  }): void => {
    this.audio.playDissolve();
    const pA = this.nodePos(payload.a);
    const pB = this.nodePos(payload.b);
    const mx = (pA.x + pB.x) * 0.5;
    const my = (pA.y + pB.y) * 0.5;

    const sprite = this.add
      .image(mx, my, 'osteoclast')
      .setDepth(8)
      .setScale(0.2);
    this.workers.push({
      sprite,
      ax: pA.x,
      ay: pA.y,
      bx: pB.x,
      by: pB.y,
      t: 0,
      duration: 0.38,
    });

    this.emitSparks(mx, my, PALETTE.amber, 14);
    this.spawnCallout(mx, my - 10, `+${payload.reclaimed} Ca`, '#FF9F1C');
  };

  private onWorkoutPulse = (payload: {
    kind: 'primary' | 'secondary' | 'vitd';
    environment: EnvironmentMode;
    bonusCalcium: number;
    bonusDensity: number;
  }): void => {
    this.audio.playWorkout(payload.kind);
    const cx = this.chamber.x + this.chamber.w * 0.5;
    const cy = this.chamber.y + this.chamber.h * 0.5;
    const color =
      payload.kind === 'vitd'
        ? PALETTE.emerald
        : payload.kind === 'secondary'
          ? PALETTE.amber
          : PALETTE.cyan;

    this.rings.push({
      x: cx,
      y: cy,
      radius: 28,
      maxRadius: Math.max(this.chamber.w, this.chamber.h) * 0.65,
      color,
      life: 0,
      maxLife: 0.72,
    });

    if (payload.bonusCalcium > 0) {
      this.spawnCallout(cx, cy - 26, `+${payload.bonusCalcium} Ca`, '#22E5F2');
    }
    if (payload.bonusDensity > 0) {
      this.spawnCallout(
        cx,
        cy + 4,
        `DENSITY +${payload.bonusDensity.toFixed(1)}%`,
        '#6CE5A4'
      );
    }
  };

  private onMeteorIntercepted = (payload: {
    id: number;
    nx: number;
    ny: number;
    calcium: number;
    vitD: number;
  }): void => {
    this.audio.playIntercept();
    const x = this.chamber.x + payload.nx * this.chamber.w;
    const y = this.chamber.y + payload.ny * this.chamber.h;

    this.beams.push({
      x1: this.scale.width * 0.5,
      y1: this.chamber.y + this.chamber.h + 18,
      x2: x,
      y2: y,
      life: 0,
      maxLife: 0.32,
    });
    this.emitSparks(x, y, PALETTE.cyan, 16);
    this.emitSparks(x, y, PALETTE.ivory, 8);
    this.spawnCallout(x, y - 14, `+${payload.calcium} Ca  +${payload.vitD} Vit-D`, '#6CE5A4');
  };

  private onCycleChanged = (): void => {
    this.audio.playCycleComplete();
    const cx = this.chamber.x + this.chamber.w * 0.5;
    const cy = this.chamber.y + this.chamber.h * 0.5;
    this.rings.push({
      x: cx,
      y: cy,
      radius: 40,
      maxRadius: this.chamber.w * 0.72,
      color: PALETTE.ivory,
      life: 0,
      maxLife: 0.9,
    });
  };

  private onWarning = (reason: 'low-density' | 'drought' | 'no-calcium' | 'no-vitd'): void => {
    if (reason === 'low-density' || reason === 'drought') {
      this.audio.playWarning();
    } else {
      this.audio.playError();
    }
  };

  private bindSimEvents(): void {
    this.sim.on('strut-built', this.onStrutBuilt);
    this.sim.on('strut-dissolved', this.onStrutDissolved);
    this.sim.on('workout-pulse', this.onWorkoutPulse);
    this.sim.on('meteor-intercepted', this.onMeteorIntercepted);
    this.sim.on('cycle-changed', this.onCycleChanged);
    this.sim.on('warning', this.onWarning);
  }

  private unbindSimEvents(): void {
    this.sim.off('strut-built', this.onStrutBuilt);
    this.sim.off('strut-dissolved', this.onStrutDissolved);
    this.sim.off('workout-pulse', this.onWorkoutPulse);
    this.sim.off('meteor-intercepted', this.onMeteorIntercepted);
    this.sim.off('cycle-changed', this.onCycleChanged);
    this.sim.off('warning', this.onWarning);
  }

  private updateLayout(width: number, height: number): void {
    const w = Math.max(320, width);
    const h = Math.max(240, height);

    // Cover background cleanly
    const coverScale = Math.max(w / 2048, h / 1024);
    this.bgEarth.setPosition(w * 0.5, h * 0.5).setScale(coverScale);
    this.bgSpace.setPosition(w * 0.5, h * 0.5).setScale(coverScale);

    // Safe central trabecular chamber avoiding top HUD & bottom action dock
    const topSafe = Math.max(76, h * 0.145);
    const bottomSafe = Math.max(82, h * 0.165);
    const sidePad = Math.max(28, w * 0.065);
    const availW = w - sidePad * 2;
    const availH = Math.max(160, h - topSafe - bottomSafe);

    // Keep balanced chamber aspect ratio so trusses never look squashed
    const targetW = Math.min(availW, availH * 2.15);
    const targetH = Math.min(availH, targetW * 0.62);

    this.chamber = {
      x: (w - targetW) * 0.5,
      y: topSafe + (availH - targetH) * 0.5,
      w: targetW,
      h: targetH,
    };
  }

  private nodePos(id: number): { x: number; y: number } {
    const n = this.sim.nodes[id];
    return {
      x: this.chamber.x + n.nx * this.chamber.w,
      y: this.chamber.y + n.ny * this.chamber.h,
    };
  }

  private findNearestNode(x: number, y: number, maxDist: number): number | null {
    let bestId: number | null = null;
    let bestD2 = maxDist * maxDist;
    for (const n of this.sim.nodes) {
      const p = this.nodePos(n.id);
      const dx = p.x - x;
      const dy = p.y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestId = n.id;
      }
    }
    return bestId;
  }

  private findNearestEdge(
    x: number,
    y: number,
    maxDist: number,
    existingOnly: boolean
  ): [number, number] | null {
    let bestEdge: [number, number] | null = null;
    let bestDist = maxDist;

    for (const [a, b] of this.sim.validEdges) {
      const k = edgeKey(a, b);
      if (existingOnly && !this.sim.struts.has(k)) continue;
      const pA = this.nodePos(a);
      const pB = this.nodePos(b);
      const d = pointToSegmentDist(x, y, pA.x, pA.y, pB.x, pB.y);
      if (d < bestDist) {
        bestDist = d;
        bestEdge = [a, b];
      }
    }
    return bestEdge;
  }

  private tryInterceptMeteorAt(x: number, y: number): boolean {
    const hitRadius = Math.max(38, Math.min(this.chamber.w, this.chamber.h) * 0.11);
    for (const m of this.sim.meteorites) {
      const mx = this.chamber.x + m.nx * this.chamber.w;
      const my = this.chamber.y + m.ny * this.chamber.h;
      const d = Math.hypot(mx - x, my - y);
      if (d <= hitRadius) {
        return this.sim.interceptMeteorite(m.id);
      }
    }
    return false;
  }

  private bindInput(): void {
    this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
      void this.audio.initAndUnlock();
      if (this.sim.screen !== 'playing') return;

      // Priority 1: Intercept drifting orbital micrometeorite
      if (this.tryInterceptMeteorAt(ptr.x, ptr.y)) {
        return;
      }

      this.dragCurrentX = ptr.x;
      this.dragCurrentY = ptr.y;

      if (this.sim.tool === 'osteoclast') {
        this.sweepActive = true;
        this.sweepTrail = [{ x: ptr.x, y: ptr.y }];
        const edge = this.findNearestEdge(ptr.x, ptr.y, 26, true);
        if (edge) {
          this.sim.dissolveStrut(edge[0], edge[1]);
        }
        return;
      }

      // Osteoblast mode: check if clicking a node to start drag-build
      const nodeId = this.findNearestNode(ptr.x, ptr.y, 30);
      if (nodeId !== null) {
        this.dragStartNode = nodeId;
        return;
      }

      // Or single-click directly on a glowing force vector / existing strut to quick-build/reinforce
      const edge = this.findNearestEdge(ptr.x, ptr.y, 24, false);
      if (edge) {
        this.sim.buildOrReinforceStrut(edge[0], edge[1]);
      }
    });

    this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => {
      this.dragCurrentX = ptr.x;
      this.dragCurrentY = ptr.y;

      if (this.sim.screen !== 'playing') return;

      if (this.sweepActive && ptr.isDown && this.sim.tool === 'osteoclast') {
        this.sweepTrail.push({ x: ptr.x, y: ptr.y });
        if (this.sweepTrail.length > 14) this.sweepTrail.shift();
        const edge = this.findNearestEdge(ptr.x, ptr.y, 24, true);
        if (edge) {
          this.sim.dissolveStrut(edge[0], edge[1]);
        }
        return;
      }

      this.hoveredNode = this.findNearestNode(ptr.x, ptr.y, 28);
      this.hoveredEdge =
        this.hoveredNode === null
          ? this.findNearestEdge(ptr.x, ptr.y, 22, this.sim.tool === 'osteoclast')
          : null;
    });

    this.input.on('pointerup', (ptr: Phaser.Input.Pointer) => {
      if (this.sweepActive) {
        this.sweepActive = false;
        this.sweepTrail = [];
      }

      if (this.dragStartNode !== null && this.sim.screen === 'playing') {
        const endNode = this.findNearestNode(ptr.x, ptr.y, 34);
        if (endNode !== null && endNode !== this.dragStartNode) {
          this.sim.buildOrReinforceStrut(this.dragStartNode, endNode);
        }
        this.dragStartNode = null;
      }
    });
  }

  private emitSparks(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 35 + Math.random() * 95;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.25,
        color,
        size: 2 + Math.random() * 2.5,
      });
    }
  }

  private spawnCallout(x: number, y: number, label: string, colorHex: string): void {
    const txt = this.add
      .text(x, y, label, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: colorHex,
        stroke: '#07222B',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(12);

    this.tweens.add({
      targets: txt,
      y: y - 34,
      alpha: 0,
      duration: 850,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }

  override update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.sim.step(dt);

    // Smooth Earth <-> Space backdrop crossfade
    const targetSpace = this.sim.currentCycle.environment === 'space' ? 1 : 0;
    this.spaceBlend += (targetSpace - this.spaceBlend) * Math.min(1, dt * 3.2);
    this.bgSpace.setAlpha(this.spaceBlend);

    this.updateWorkersAndVfx(dt);
    this.syncMeteorSprites(dt);
    this.renderLattice();
    this.renderForceVectors();
    this.renderStruts();
    this.renderNodes();
    this.renderOverlay();

    this.onHudFrame?.();
  }

  private updateWorkersAndVfx(dt: number): void {
    for (let i = this.workers.length - 1; i >= 0; i--) {
      const w = this.workers[i];
      w.t += dt / w.duration;
      if (w.t >= 1) {
        w.sprite.destroy();
        this.workers.splice(i, 1);
        continue;
      }
      const ease = 1 - Math.pow(1 - w.t, 2);
      w.sprite.setPosition(
        Phaser.Math.Linear(w.ax, w.bx, ease),
        Phaser.Math.Linear(w.ay, w.by, ease)
      );
      w.sprite.setAlpha(w.t > 0.72 ? (1 - w.t) / 0.28 : 1);
      w.sprite.setRotation(w.t * Math.PI * 1.4);
    }

    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.life += dt;
      if (s.life >= s.maxLife) {
        this.sparks.splice(i, 1);
        continue;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.94;
      s.vy *= 0.94;
    }

    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.life += dt;
      if (r.life >= r.maxLife) {
        this.rings.splice(i, 1);
        continue;
      }
      const p = r.life / r.maxLife;
      r.radius = Phaser.Math.Linear(24, r.maxRadius, 1 - Math.pow(1 - p, 2));
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.life += dt;
      if (b.life >= b.maxLife) {
        this.beams.splice(i, 1);
      }
    }
  }

  private syncMeteorSprites(dt: number): void {
    const aliveIds = new Set<number>();
    const baseScale = Math.max(0.18, Math.min(0.28, this.chamber.h / 1450));

    for (const m of this.sim.meteorites) {
      aliveIds.add(m.id);
      const x = this.chamber.x + m.nx * this.chamber.w;
      const y = this.chamber.y + m.ny * this.chamber.h;
      let spr = this.meteorSprites.get(m.id);
      if (!spr) {
        spr = this.add.image(x, y, 'micrometeorite').setDepth(8).setScale(baseScale);
        this.meteorSprites.set(m.id, spr);
      }
      spr.setPosition(x, y);
      spr.setScale(baseScale * (1 + 0.06 * Math.sin(this.sim.elapsedTotal * 5 + m.id)));
      spr.rotation += m.rotSpeed * dt;
    }

    for (const [id, spr] of this.meteorSprites.entries()) {
      if (!aliveIds.has(id)) {
        spr.destroy();
        this.meteorSprites.delete(id);
      }
    }
  }

  private renderLattice(): void {
    const g = this.gLattice;
    g.clear();

    // Subtle structural blueprint guidelines for all valid node pairs
    g.lineStyle(1, PALETTE.cyan, 0.11);
    for (const [a, b] of this.sim.validEdges) {
      const pA = this.nodePos(a);
      const pB = this.nodePos(b);
      g.lineBetween(pA.x, pA.y, pB.x, pB.y);
    }

    // Cortical anchor arcs along top and bottom rows
    g.lineStyle(2.5, PALETTE.ivoryWarm, 0.32);
    for (let c = 0; c < 4; c++) {
      const t1 = this.nodePos(c);
      const t2 = this.nodePos(c + 1);
      g.lineBetween(t1.x, t1.y, t2.x, t2.y);

      const b1 = this.nodePos(15 + c);
      const b2 = this.nodePos(16 + c);
      g.lineBetween(b1.x, b1.y, b2.x, b2.y);
    }
  }

  private renderForceVectors(): void {
    const g = this.gVectors;
    g.clear();
    const t = this.sim.elapsedTotal;

    for (const seg of this.sim.activeSegments.values()) {
      const pA = this.nodePos(seg.a);
      const pB = this.nodePos(seg.b);
      const unsupported = seg.supportRatio < 0.35;
      const stressed = seg.supportRatio >= 0.35 && seg.supportRatio < 0.75;

      const pulse = 0.55 + 0.45 * Math.sin(t * (unsupported ? 7.5 : 3.6));
      const color = unsupported
        ? PALETTE.red
        : stressed
          ? PALETTE.amber
          : PALETTE.cyan;

      // Outer luminous aura
      g.lineStyle(unsupported ? 18 : 13, color, (unsupported ? 0.28 : 0.18) * pulse);
      g.lineBetween(pA.x, pA.y, pB.x, pB.y);

      // Core glowing vector stream
      g.lineStyle(unsupported ? 4 : 3, color, unsupported ? 0.92 : 0.68);
      g.lineBetween(pA.x, pA.y, pB.x, pB.y);

      // Animated flowing force-vector chevrons along the segment
      const dx = pB.x - pA.x;
      const dy = pB.y - pA.y;
      const len = Math.hypot(dx, dy);
      if (len > 1) {
        const ux = dx / len;
        const uy = dy / len;
        const px = -uy;
        const py = ux;

        for (let k = 0; k < 2; k++) {
          const frac = ((t * 0.65 + k * 0.5) % 1);
          const cx = pA.x + dx * frac;
          const cy = pA.y + dy * frac;
          const sz = unsupported ? 7 : 5.5;
          g.lineStyle(2, color, 0.9);
          g.beginPath();
          g.moveTo(cx - ux * sz + px * sz * 0.65, cy - uy * sz + py * sz * 0.65);
          g.lineTo(cx + ux * 2, cy + uy * 2);
          g.lineTo(cx - ux * sz - px * sz * 0.65, cy - uy * sz - py * sz * 0.65);
          g.strokePath();
        }
      }

      // Pulsing target ring at midpoint of unsupported gaps so players spot them immediately
      if (unsupported && this.sim.screen === 'playing') {
        const mx = (pA.x + pB.x) * 0.5;
        const my = (pA.y + pB.y) * 0.5;
        g.lineStyle(2, PALETTE.amber, 0.45 + 0.45 * pulse);
        g.strokeCircle(mx, my, 9 + pulse * 5);
      }
    }
  }

  private renderStruts(): void {
    const g = this.gStruts;
    g.clear();

    for (const strut of this.sim.struts.values()) {
      const pA = this.nodePos(strut.a);
      const pB = this.nodePos(strut.b);
      const baseWidth = 5.5 + (strut.level - 1) * 3.2;
      const integrityScale = 0.55 + (strut.integrity / 100) * 0.45;
      const w = baseWidth * integrityScale;

      const isWeak = strut.integrity < 45;
      const isIdle = !strut.aligned;

      // Subtle dark teal drop-outline for crisp biomechanical depth
      g.lineStyle(w + 4, 0x051c24, 0.68);
      g.lineBetween(pA.x, pA.y, pB.x, pB.y);

      // Main warm-ivory trabecular bone beam
      const bodyColor = isWeak
        ? PALETTE.amber
        : isIdle
          ? PALETTE.ivoryMuted
          : strut.flashTimer > 0
            ? 0xffffff
            : PALETTE.ivory;
      g.lineStyle(w, bodyColor, isIdle ? 0.66 : 0.96);
      g.lineBetween(pA.x, pA.y, pB.x, pB.y);

      // Inner luminous mineralization vein on aligned struts
      if (strut.aligned) {
        g.lineStyle(Math.max(1.5, w * 0.3), PALETTE.cyan, 0.78);
        g.lineBetween(pA.x, pA.y, pB.x, pB.y);
      }

      // Level 2 & 3 trabecular cross-bands at midpoint
      if (strut.level >= 2) {
        const mx = (pA.x + pB.x) * 0.5;
        const my = (pA.y + pB.y) * 0.5;
        const dx = pB.x - pA.x;
        const dy = pB.y - pA.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        const px = (-dy / len) * (w * 0.65);
        const py = (dx / len) * (w * 0.65);
        g.lineStyle(2, strut.aligned ? PALETTE.cyan : PALETTE.ivoryWarm, 0.85);
        g.lineBetween(mx - px, my - py, mx + px, my + py);
        if (strut.level === 3) {
          const ux = (dx / len) * 8;
          const uy = (dy / len) * 8;
          g.lineBetween(mx + ux - px, my + uy - py, mx + ux + px, my + uy + py);
          g.lineBetween(mx - ux - px, my - uy - py, mx - ux + px, my - uy + py);
        }
      }
    }
  }

  private renderNodes(): void {
    const g = this.gNodes;
    g.clear();

    for (const n of this.sim.nodes) {
      const p = this.nodePos(n.id);
      const isStart = this.dragStartNode === n.id;
      const isHover = this.hoveredNode === n.id;
      const isValidTarget =
        this.dragStartNode !== null && this.sim.isValidEdge(this.dragStartNode, n.id);

      const radius = n.cortical ? 8.5 : 7;

      // Highlight valid drag targets
      if (isValidTarget) {
        const aligned = this.sim.activeSegments.has(edgeKey(this.dragStartNode!, n.id));
        g.lineStyle(2.5, aligned ? PALETTE.cyan : PALETTE.ivoryWarm, 0.85);
        g.strokeCircle(p.x, p.y, radius + 6);
      }

      // Outer osteon ring
      g.fillStyle(0x07232c, 0.95);
      g.fillCircle(p.x, p.y, radius + 2.5);

      g.fillStyle(isStart || isHover ? PALETTE.cyan : PALETTE.ivory, 1);
      g.fillCircle(p.x, p.y, radius);

      g.fillStyle(n.cortical ? PALETTE.tealMid : PALETTE.tealDeep, 1);
      g.fillCircle(p.x, p.y, radius * 0.45);
    }
  }

  private renderOverlay(): void {
    const g = this.gOverlay;
    g.clear();

    // Drag-to-build preview line
    if (this.dragStartNode !== null && this.sim.tool === 'osteoblast') {
      const pStart = this.nodePos(this.dragStartNode);
      const snapTarget = this.findNearestNode(this.dragCurrentX, this.dragCurrentY, 34);
      const valid =
        snapTarget !== null && this.sim.isValidEdge(this.dragStartNode, snapTarget);
      const pEnd = valid ? this.nodePos(snapTarget!) : { x: this.dragCurrentX, y: this.dragCurrentY };
      const aligned =
        valid && this.sim.activeSegments.has(edgeKey(this.dragStartNode, snapTarget!));

      g.lineStyle(
        valid ? 6 : 3,
        aligned ? PALETTE.cyan : valid ? PALETTE.ivory : PALETTE.amber,
        valid ? 0.85 : 0.45
      );
      g.lineBetween(pStart.x, pStart.y, pEnd.x, pEnd.y);
    }

    // Hover edge highlight (quick-build or osteoclast target)
    if (this.hoveredEdge && this.dragStartNode === null && this.sim.screen === 'playing') {
      const pA = this.nodePos(this.hoveredEdge[0]);
      const pB = this.nodePos(this.hoveredEdge[1]);
      const color = this.sim.tool === 'osteoclast' ? PALETTE.amber : PALETTE.cyan;
      g.lineStyle(3, color, 0.72);
      g.lineBetween(pA.x, pA.y, pB.x, pB.y);
    }

    // Osteoclast dissolution sweep trail
    if (this.sweepTrail.length > 1) {
      g.lineStyle(5, PALETTE.amber, 0.8);
      g.beginPath();
      g.moveTo(this.sweepTrail[0].x, this.sweepTrail[0].y);
      for (let i = 1; i < this.sweepTrail.length; i++) {
        g.lineTo(this.sweepTrail[i].x, this.sweepTrail[i].y);
      }
      g.strokePath();
    }

    // Orbital micrometeorite capture reticles
    for (const m of this.sim.meteorites) {
      const x = this.chamber.x + m.nx * this.chamber.w;
      const y = this.chamber.y + m.ny * this.chamber.h;
      const pulse = 0.5 + 0.5 * Math.sin(this.sim.elapsedTotal * 6 + m.id);
      g.lineStyle(2, PALETTE.cyan, 0.45 + 0.45 * pulse);
      g.strokeCircle(x, y, 28 + pulse * 6);
    }

    // Tractor capture beams
    for (const b of this.beams) {
      const alpha = 1 - b.life / b.maxLife;
      g.lineStyle(7, PALETTE.cyan, alpha * 0.35);
      g.lineBetween(b.x1, b.y1, b.x2, b.y2);
      g.lineStyle(2.5, PALETTE.ivory, alpha * 0.95);
      g.lineBetween(b.x1, b.y1, b.x2, b.y2);
    }

    // Workout shockwave rings
    for (const r of this.rings) {
      const alpha = 1 - r.life / r.maxLife;
      g.lineStyle(4 * alpha + 1, r.color, alpha * 0.65);
      g.strokeCircle(r.x, r.y, r.radius);
    }

    // Mineralization / dissolution sparks
    for (const s of this.sparks) {
      const alpha = 1 - s.life / s.maxLife;
      g.fillStyle(s.color, alpha);
      g.fillCircle(s.x, s.y, s.size * alpha);
    }
  }
}

function pointToSegmentDist(
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const l2 = dx * dx + dy * dy;
  if (l2 === 0) return Math.hypot(px - x1, py - y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  const projX = x1 + t * dx;
  const projY = y1 + t * dy;
  return Math.hypot(px - projX, py - projY);
}
