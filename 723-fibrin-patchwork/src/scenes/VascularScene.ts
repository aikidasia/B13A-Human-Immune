import Phaser from 'phaser';
import type { VascularAudio } from '../audio';
import { loadRecords, saveRecords } from '../storage';
import {
  BOT_WALL_Y,
  CONSTRICTION_X,
  MAX_STRAND_LEN,
  TOP_WALL_Y,
  VascularSimulation,
  WORLD_H,
  WORLD_W,
} from '../systems/Simulation';
import type { HudSnapshot, ToolMode } from '../types';

export class VascularScene extends Phaser.Scene {
  readonly sim = new VascularSimulation();
  private audio!: VascularAudio;
  private onHudUpdate?: (snapshot: HudSnapshot) => void;

  private bgTile!: Phaser.GameObjects.TileSprite;
  private vesselGfx!: Phaser.GameObjects.Graphics;
  private meshGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;

  private rbcSprites = new Map<number, Phaser.GameObjects.Image>();
  private plateletSprites = new Map<number, Phaser.GameObjects.Image>();
  private clotSprites = new Map<number, Phaser.GameObjects.Image>();
  private wbcSprites = new Map<number, Phaser.GameObjects.Image>();
  private breachLabels = new Map<number, Phaser.GameObjects.Text>();
  private calloutPool: Phaser.GameObjects.Text[] = [];

  private dragStartPlateletId: number | null = null;
  private pointerWorld = { x: WORLD_W * 0.5, y: WORLD_H * 0.5 };
  private pointerDown = false;
  private isTouch = false;
  private hudEmitAccum = 0;
  private cameraShake = 0;

  private onResizeBound?: () => void;

  constructor() {
    super({ key: 'VascularScene' });
  }

  configure(audio: VascularAudio, onHudUpdate: (snapshot: HudSnapshot) => void): void {
    this.audio = audio;
    this.onHudUpdate = onHudUpdate;
  }

  preload(): void {
    this.load.image('vascular_bg', 'assets/backgrounds/vascular_bg.png');
    this.load.image('rbc', 'assets/sprites/rbc.png');
    this.load.image('platelet', 'assets/sprites/platelet.png');
    this.load.image('wbc', 'assets/sprites/wbc.png');
    this.load.image('rogue_clot', 'assets/sprites/rogue_clot.png');
  }

  create(): void {
    this.isTouch = window.matchMedia?.('(pointer: coarse)').matches ?? false;

    // Reset display object pools on scene create/restart
    this.rbcSprites.clear();
    this.plateletSprites.clear();
    this.clotSprites.clear();
    this.wbcSprites.clear();
    this.breachLabels.clear();
    this.calloutPool = [];
    this.dragStartPlateletId = null;
    this.pointerDown = false;

    // Background seamless scrolling tile
    this.bgTile = this.add.tileSprite(WORLD_W * 0.5, WORLD_H * 0.5, WORLD_W + 400, WORLD_H + 300, 'vascular_bg');
    this.bgTile.setDepth(0);
    this.bgTile.setTint(0xc87878);

    // Layered graphics
    this.vesselGfx = this.add.graphics().setDepth(2);
    this.meshGfx = this.add.graphics().setDepth(12);
    this.fxGfx = this.add.graphics().setDepth(24);

    // Pre-allocate callout text pool
    for (let i = 0; i < 14; i++) {
      const txt = this.add
        .text(0, 0, '', {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '18px',
          color: '#ffe598',
          stroke: '#24060c',
          strokeThickness: 4,
        })
        .setOrigin(0.5)
        .setDepth(30)
        .setVisible(false);
      this.calloutPool.push(txt);
    }

    // Load persistent records
    loadRecords().then((rec) => {
      this.sim.setRecords(rec.highScore, rec.bestShift);
      this.emitHud();
    });

    // Prevent browser context menu so right-click works cleanly for Plasmin
    this.input.mouse?.disableContextMenu();

    // Pointer input
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (pointer.wasTouch) this.isTouch = true;
      this.audio?.unlockAndStartBgm();
      this.updatePointerWorld(pointer);
      this.pointerDown = true;

      if (this.sim.screen !== 'playing' || this.sim.paused) return;

      const aim = this.getAimPoint();

      // Right-click triggers quick Plasmin anywhere!
      if (pointer.rightButtonDown() || this.sim.tool === 'plasmin') {
        this.sim.tryApplyPlasminAt(aim.x, aim.y);
        this.emitHud();
        return;
      }

      // Priority 1: Click/tap rogue clots or WBCs to clear/shoo them
      if (this.sim.tryInteractHazardAt(aim.x, aim.y, false)) {
        this.emitHud();
        return;
      }

      // Priority 2: Start dragging from an existing platelet
      const existing = this.sim.findPlateletAt(aim.x, aim.y, 20);
      if (existing) {
        this.dragStartPlateletId = existing.id;
        return;
      }

      // Priority 3: Anchor a new platelet on a breach rim and immediately allow dragging from it!
      const placed = this.sim.tryPlacePlatelet(aim.x, aim.y);
      if (placed) {
        this.dragStartPlateletId = placed.id;
        this.emitHud();
      }
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.updatePointerWorld(pointer);
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      this.updatePointerWorld(pointer);
      this.pointerDown = false;

      if (this.sim.screen !== 'playing' || this.sim.paused) {
        this.dragStartPlateletId = null;
        return;
      }

      if (this.dragStartPlateletId !== null) {
        const startId = this.dragStartPlateletId;
        this.dragStartPlateletId = null;
        const aim = this.getAimPoint();
        const startP = this.sim.platelets.find((p) => p.id === startId);
        if (!startP) return;

        // If dragged far enough from start platelet, weave to target platelet (or auto-place target platelet on rim!)
        if (Math.hypot(aim.x - startP.x, aim.y - startP.y) >= 26) {
          let targetP = this.sim.findPlateletAt(aim.x, aim.y, 26);
          if (!targetP) {
            targetP = this.sim.tryPlacePlatelet(aim.x, aim.y);
          }
          if (targetP && targetP.id !== startId) {
            this.sim.tryWeaveStrand(startId, targetP.id);
            this.emitHud();
          }
        }
      }
    });

    // Keyboard controls
    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (ev.key === '1') this.setTool('weave');
      else if (ev.key === '2' || ev.key === 'e' || ev.key === 'E' || ev.key === ' ') {
        if (this.sim.screen === 'playing' && !this.sim.paused) {
          this.setTool(this.sim.tool === 'plasmin' && ev.key === ' ' ? 'weave' : 'plasmin');
        }
      } else if (ev.key === 'm' || ev.key === 'M') {
        this.toggleMute();
      } else if (ev.key === 'h' || ev.key === 'H' || ev.key === 'Escape') {
        if (this.sim.screen === 'playing') {
          this.setPaused(!this.sim.paused);
        }
      } else if ((ev.key === 'r' || ev.key === 'R') && this.sim.screen === 'gameover') {
        this.startNewGame();
      }
    });

    // Responsive camera framing
    this.onResizeBound = () => this.applyCameraLayout();
    this.scale.on('resize', this.onResizeBound);
    this.applyCameraLayout();

    this.events.once('shutdown', () => {
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
      }
    });

    this.emitHud();
  }

  private applyCameraLayout(): void {
    const cam = this.cameras.main;
    if (!cam) return;
    const vw = Math.max(1, this.scale.width);
    const vh = Math.max(1, this.scale.height);
    const zoom = Math.min(vw / WORLD_W, vh / WORLD_H);
    cam.setZoom(zoom);
    cam.centerOn(WORLD_W * 0.5, WORLD_H * 0.5);
  }

  private updatePointerWorld(pointer: Phaser.Input.Pointer): void {
    const cam = this.cameras.main;
    if (!cam) return;
    const pt = cam.getWorldPoint(pointer.x, pointer.y);
    this.pointerWorld.x = pt.x;
    this.pointerWorld.y = pt.y;
    this.sim.cursorWorld.x = pt.x;
    this.sim.cursorWorld.y = pt.y;
  }

  private getAimPoint(): { x: number; y: number } {
    const off = this.sim.getAdrenalineOffset();
    return {
      x: this.pointerWorld.x + off.dx,
      y: this.pointerWorld.y + off.dy,
    };
  }

  startNewGame(): void {
    this.audio?.unlockAndStartBgm();
    this.dragStartPlateletId = null;
    this.sim.startNewRun();
    this.emitHud();
  }

  setTool(tool: ToolMode): void {
    this.sim.tool = tool;
    this.dragStartPlateletId = null;
    this.emitHud();
  }

  setPaused(paused: boolean): void {
    this.sim.paused = paused;
    this.emitHud();
  }

  toggleMute(): boolean {
    const muted = this.audio?.toggleMute() ?? false;
    this.emitHud();
    return muted;
  }

  stepDeterministic(seconds: number): void {
    const stepSize = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 0) {
      const dt = Math.min(stepSize, remaining);
      this.sim.step(dt);
      this.processSimEvents();
      remaining -= dt;
    }
    this.syncVisuals();
    this.emitHud();
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.sim.step(dt);
    this.processSimEvents();

    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt * 3.2);
      const cam = this.cameras.main;
      const shakeAmt = this.cameraShake * 7;
      cam.centerOn(
        WORLD_W * 0.5 + (Math.random() - 0.5) * shakeAmt,
        WORLD_H * 0.5 + (Math.random() - 0.5) * shakeAmt
      );
    } else {
      this.cameras.main?.centerOn(WORLD_W * 0.5, WORLD_H * 0.5);
    }

    this.syncVisuals();

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private processSimEvents(): void {
    const events = this.sim.consumeEvents();
    if (events.length === 0) return;

    let shouldSave = false;
    for (const ev of events) {
      switch (ev.type) {
        case 'platelet':
          this.audio?.playSfx('platelet', 0.78);
          break;
        case 'weave':
          this.audio?.playSfx('weave', 0.78);
          break;
        case 'truss':
          this.audio?.playSfx('truss', 0.85);
          break;
        case 'snap':
          this.audio?.playSfx('snap', 0.9);
          this.cameraShake = Math.max(this.cameraShake, 0.7);
          break;
        case 'plasmin':
          this.audio?.playSfx('plasmin', 0.82);
          shouldSave = true;
          break;
        case 'bonus':
          this.audio?.playSfx('bonus', 0.72);
          break;
        case 'shoo':
          this.audio?.playSfx('shoo', 0.82);
          break;
        case 'adrenaline':
          this.audio?.playSfx('adrenaline', 0.82);
          this.cameraShake = Math.max(this.cameraShake, 0.55);
          break;
        case 'pulse_warn':
          this.audio?.playSfx('pulse_warn', 0.88);
          break;
        case 'shift_clear':
          this.audio?.playSfx('bonus', 0.9);
          shouldSave = true;
          break;
        case 'gameover':
          this.audio?.playSfx('snap', 0.95);
          this.cameraShake = 1;
          shouldSave = true;
          this.emitHud();
          break;
      }
    }

    if (shouldSave) {
      saveRecords({
        highScore: this.sim.highScore,
        bestShift: this.sim.bestShift,
        totalHealed: this.sim.totalBreachesHealed,
      }).catch(() => {});
    }
  }

  private emitHud(): void {
    this.onHudUpdate?.(this.sim.getHudSnapshot(this.isTouch));
  }

  private syncVisuals(): void {
    // Scroll seamless vascular background
    this.bgTile.tilePositionX = -this.sim.scrollOffset;

    this.drawVesselAndBreaches();
    this.syncSprites();
    this.drawFibrinMesh();
    this.drawParticlesAndReticle();
    this.syncCallouts();
  }

  private drawVesselAndBreaches(): void {
    const g = this.vesselGfx;
    g.clear();

    const pulseExpand = this.sim.pulseIntensity * 5.5;
    const topY = TOP_WALL_Y - pulseExpand;
    const botY = BOT_WALL_Y + pulseExpand;

    // 1. Dark exterior tissue above top wall and below bottom wall
    g.fillStyle(0x1e050b, 0.84);
    g.fillRect(-100, -100, WORLD_W + 200, topY + 100);
    g.fillRect(-100, botY, WORLD_W + 200, WORLD_H - botY + 140);

    // 2. Subtle luminous plasma flow streaks inside the lumen
    g.lineStyle(2, 0xf7b955, 0.1);
    for (let i = 0; i < 9; i++) {
      const y = topY + 34 + (i / 8) * (botY - topY - 68);
      const offset = ((this.sim.scrollOffset * (1.2 + (i % 3) * 0.35) + i * 190) % (WORLD_W + 240)) - 120;
      g.beginPath();
      g.moveTo(offset, y);
      g.lineTo(offset + 125, y);
      g.strokePath();
    }

    // 3. Downstream narrowing indicator zone (where rogue clots lodge!)
    const pressureNorm = Math.max(0, (this.sim.pressure - 42) / 58);
    const dangerPulse = 0.5 + 0.5 * Math.sin(this.sim.time * 10);
    // Soft organic taper along top and bottom right edges
    g.fillStyle(0x4a0b16, 0.42 + pressureNorm * 0.28);
    g.beginPath();
    g.moveTo(CONSTRICTION_X - 40, topY);
    g.lineTo(WORLD_W + 40, topY);
    g.lineTo(WORLD_W + 40, topY + 46);
    g.closePath();
    g.fillPath();

    g.beginPath();
    g.moveTo(CONSTRICTION_X - 40, botY);
    g.lineTo(WORLD_W + 40, botY);
    g.lineTo(WORLD_W + 40, botY - 46);
    g.closePath();
    g.fillPath();

    // Subtle narrowing funnel lines at downstream end
    g.lineStyle(2.5, pressureNorm > 0.25 ? 0xff4d5e : 0xe5a44d, 0.32 + pressureNorm * 0.55);
    g.beginPath();
    g.moveTo(CONSTRICTION_X - 40, topY);
    g.lineTo(WORLD_W + 40, topY + 46);
    g.moveTo(CONSTRICTION_X - 40, botY);
    g.lineTo(WORLD_W + 40, botY - 46);
    g.strokePath();

    // 4. Muscular crimson-and-gold endothelial vessel walls
    const drawWall = (side: 'top' | 'bottom') => {
      const y = side === 'top' ? topY : botY;
      const dir = side === 'top' ? -1 : 1;
      const sideBreaches = this.sim.breaches
        .filter((b) => b.side === side)
        .sort((a, b) => a.x - b.x);

      // Build continuous wall segments broken by breaches
      const segments: Array<[number, number]> = [];
      let cursor = -80;
      for (const b of sideBreaches) {
        const left = b.x - b.width * 0.5;
        const right = b.x + b.width * 0.5;
        if (left > cursor) segments.push([cursor, left]);
        cursor = Math.max(cursor, right);
      }
      segments.push([cursor, WORLD_W + 80]);

      // Outer crimson muscle layer + inner golden endothelial lining
      for (const [x0, x1] of segments) {
        g.fillStyle(0x6e1322, 0.96);
        g.fillRect(x0, side === 'top' ? y - 24 : y, x1 - x0, 24);
        g.fillStyle(0xa82534, 0.92);
        g.fillRect(x0, side === 'top' ? y - 10 : y, x1 - x0, 10);
        g.lineStyle(3, 0xf2b857, 0.72);
        g.beginPath();
        g.moveTo(x0, y);
        g.lineTo(x1, y);
        g.strokePath();
      }

      // Draw each breach pocket, jagged tear edges, anchor zone halo, and regenerating tissue!
      for (const b of sideBreaches) {
        const left = b.x - b.width * 0.5;
        const right = b.x + b.width * 0.5;
        const pocketY = y + dir * b.depth;

        // Torn wound pocket background
        g.fillStyle(b.state === 'healed' ? 0x16383a : 0x3b060f, 0.92);
        g.beginPath();
        g.moveTo(left, y);
        g.lineTo(left + 18, pocketY);
        g.lineTo(right - 18, pocketY);
        g.lineTo(right, y);
        g.closePath();
        g.fillPath();

        // Regenerating new endothelial skin cells underneath!
        if (b.regenProgress > 0) {
          const regenH = 26 * b.regenProgress;
          g.fillStyle(b.state === 'healed' ? 0x4ef2d2 : 0xf4978e, b.state === 'healed' ? 0.45 : 0.65);
          g.fillRect(left + 4, side === 'top' ? y - regenH : y, b.width - 8, regenH);

          // Glowing endothelial cell beads
          const cellCount = Math.max(3, Math.floor((b.width / 26) * b.regenProgress));
          for (let i = 0; i < cellCount; i++) {
            const cx = left + 18 + (i / Math.max(1, cellCount - 1)) * (b.width - 36);
            const cy = y + dir * (10 + (i % 2) * 5);
            g.fillStyle(b.state === 'healed' ? 0x7cfce5 : 0xffc6b8, 0.85);
            g.fillCircle(cx, cy, 6.5);
          }
        }

        // Breach rim outline (glows crimson when leaking, gold when sealed, teal when healed!)
        const rimColor =
          b.state === 'healed' ? 0x4ef2d2 : b.state === 'sealed' ? 0xf7c95c : 0xff4d5e;
        g.lineStyle(3.5, rimColor, 0.85 + 0.15 * Math.sin(this.sim.time * 7));
        g.beginPath();
        g.moveTo(left - 12, y);
        g.lineTo(left, y);
        g.lineTo(left + 18, pocketY);
        g.lineTo(right - 18, pocketY);
        g.lineTo(right, y);
        g.lineTo(right + 12, y);
        g.strokePath();

        // Subtle anchor guide dots on breach lips when open and few platelets exist
        if (b.state === 'open') {
          g.lineStyle(1.5, 0xf7c95c, 0.35 + 0.2 * Math.sin(this.sim.time * 5));
          g.strokeRoundedRect(left - 34, side === 'top' ? pocketY - 8 : y - 28, b.width + 68, b.depth + 36, 14);
        }

        // Progress bar nestled cleanly inside the outer pocket
        const barW = Math.min(136, b.width * 0.76);
        const barX = b.x - barW * 0.5;
        const barY = side === 'top' ? pocketY + 8 : pocketY - 18;
        const pct = b.state === 'open' ? b.sealCoverage : b.regenProgress;
        const barColor =
          b.state === 'healed' ? 0x4ef2d2 : b.state === 'sealed' ? 0xf7c95c : 0xff5e6c;

        g.fillStyle(0x160408, 0.9);
        g.fillRoundedRect(barX, barY, barW, 10, 5);
        g.fillStyle(barColor, 0.95);
        g.fillRoundedRect(barX + 1, barY + 1, Math.max(0, (barW - 2) * pct), 8, 4);
      }
    };

    drawWall('top');
    drawWall('bottom');

    // 5. Pulsing crimson danger glow along vessel walls when pressure spikes!
    if (pressureNorm > 0.08 || this.sim.leakFlash > 0.05) {
      const glowAlpha = Math.min(0.68, pressureNorm * (0.28 + 0.34 * dangerPulse) + this.sim.leakFlash * 0.25);
      g.fillStyle(0xff1e38, glowAlpha);
      g.fillRect(0, topY - 12, WORLD_W, 24);
      g.fillRect(0, botY - 12, WORLD_W, 24);
    }

    // Update breach status text labels (neatly centered inside pocket, clear of HUD/banner)
    const activeBreachIds = new Set<number>();
    for (const b of this.sim.breaches) {
      activeBreachIds.add(b.id);
      let lbl = this.breachLabels.get(b.id);
      if (!lbl) {
        lbl = this.add
          .text(0, 0, '', {
            fontFamily: 'ChakraPetch, sans-serif',
            fontSize: '13px',
            color: '#fff5e4',
            stroke: '#1d0409',
            strokeThickness: 4,
          })
          .setOrigin(0.5)
          .setDepth(22);
        this.breachLabels.set(b.id, lbl);
      }
      const wallY = b.side === 'top' ? topY : botY;
      const pocketY = wallY + (b.side === 'top' ? -b.depth : b.depth);
      lbl.setPosition(b.x, b.side === 'top' ? pocketY + 29 : pocketY - 29);
      if (b.state === 'healed') {
        lbl.setText('HEALED • APPLY PLASMIN!');
        lbl.setColor('#7cfce5');
      } else if (b.state === 'sealed') {
        lbl.setText(`REGENERATING ${Math.round(b.regenProgress * 100)}%`);
        lbl.setColor('#ffe598');
      } else {
        lbl.setText(`SEAL ${Math.round(b.sealCoverage * 100)}%`);
        lbl.setColor('#ff9aa2');
      }
    }
    for (const [id, lbl] of this.breachLabels.entries()) {
      if (!activeBreachIds.has(id)) {
        lbl.destroy();
        this.breachLabels.delete(id);
      }
    }
  }

  private drawFibrinMesh(): void {
    const g = this.meshGfx;
    g.clear();

    // 1. Triangulated Truss luminous fills
    for (const tri of this.sim.triangles) {
      g.fillStyle(tri.healed ? 0x4ef2d2 : 0xf7c95c, tri.healed ? 0.22 : 0.18);
      g.beginPath();
      g.moveTo(tri.ax, tri.ay);
      g.lineTo(tri.bx, tri.by);
      g.lineTo(tri.cx, tri.cy);
      g.closePath();
      g.fillPath();
    }

    // 2. Elastic glowing Fibrin protein strands
    const plateletMap = new Map(this.sim.platelets.map((p) => [p.id, p]));
    for (const s of this.sim.strands) {
      const a = plateletMap.get(s.aId);
      const b = plateletMap.get(s.bId);
      if (!a || !b) continue;

      const breach = this.sim.breaches.find((br) => br.id === s.breachId);
      const isHealed = breach?.state === 'healed';

      // Elastic midpoint deflection from blood flow + vibration
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.max(1, Math.hypot(dx, dy));
      const nx = -dy / len;
      const ny = dx / len;
      const wobble =
        Math.sin(this.sim.time * 28 + s.id * 2.1) * (2.5 + s.vibration * 7.5 + this.sim.pulseIntensity * 3.5);
      const midX = (a.x + b.x) * 0.5 + nx * wobble;
      const midY = (a.y + b.y) * 0.5 + ny * wobble;

      let coreColor = 0xffe9a3;
      let glowColor = 0xf5b841;
      if (isHealed) {
        coreColor = 0xa8fff0;
        glowColor = 0x4ef2d2;
      } else if (s.wbcNibbled > 0.1) {
        coreColor = 0xd8f8ff;
        glowColor = 0x7bdff2;
      } else if (s.health < 35) {
        coreColor = 0xff8a80;
        glowColor = 0xff3b47;
      } else if (s.triangulated) {
        coreColor = 0xfff3c4;
        glowColor = 0xffc83d;
      }

      // Soft outer glow + bright elastic core (2-segment quadratic approximation)
      const width = s.triangulated ? 4.4 : 3.2;
      g.lineStyle(width + 5, glowColor, 0.28);
      this.strokeQuad(g, a.x, a.y, midX, midY, b.x, b.y);

      g.lineStyle(width, coreColor, 0.95);
      this.strokeQuad(g, a.x, a.y, midX, midY, b.x, b.y);
    }
  }

  private strokeQuad(
    g: Phaser.GameObjects.Graphics,
    ax: number,
    ay: number,
    cx: number,
    cy: number,
    bx: number,
    by: number
  ): void {
    g.beginPath();
    g.moveTo(ax, ay);
    const steps = 8;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const omt = 1 - t;
      const x = omt * omt * ax + 2 * omt * t * cx + t * t * bx;
      const y = omt * omt * ay + 2 * omt * t * cy + t * t * by;
      g.lineTo(x, y);
    }
    g.strokePath();
  }

  private syncSprites(): void {
    // RBCs (depth 6)
    const rbcIds = new Set<number>();
    for (const r of this.sim.rbcs) {
      rbcIds.add(r.id);
      let sp = this.rbcSprites.get(r.id);
      if (!sp) {
        sp = this.add.image(r.x, r.y, 'rbc').setDepth(6);
        this.rbcSprites.set(r.id, sp);
      }
      sp.setPosition(r.x, r.y);
      sp.setRotation(r.angle);
      sp.setScale(r.scale * (1 + this.sim.pulseIntensity * 0.05));
    }
    for (const [id, sp] of this.rbcSprites.entries()) {
      if (!rbcIds.has(id)) {
        sp.destroy();
        this.rbcSprites.delete(id);
      }
    }

    // Platelets (depth 15)
    const plateletIds = new Set<number>();
    for (const p of this.sim.platelets) {
      plateletIds.add(p.id);
      let sp = this.plateletSprites.get(p.id);
      if (!sp) {
        sp = this.add.image(p.x, p.y, 'platelet').setDepth(15);
        this.plateletSprites.set(p.id, sp);
      }
      const pop = Math.min(1, (this.sim.time - p.bornAt) * 6);
      const pulse = 1 + Math.sin(this.sim.time * 4.5 + p.pulsePhase) * 0.06;
      sp.setPosition(p.x, p.y);
      sp.setScale(0.165 * (0.4 + 0.6 * pop) * pulse);
      const breach = this.sim.breaches.find((b) => b.id === p.breachId);
      if (breach?.state === 'healed') {
        sp.setTint(0x7cfce5);
      } else {
        sp.clearTint();
      }
    }
    for (const [id, sp] of this.plateletSprites.entries()) {
      if (!plateletIds.has(id)) {
        sp.destroy();
        this.plateletSprites.delete(id);
      }
    }

    // Rogue Clots (depth 18)
    const clotIds = new Set<number>();
    for (const c of this.sim.rogueClots) {
      clotIds.add(c.id);
      let sp = this.clotSprites.get(c.id);
      if (!sp) {
        sp = this.add.image(c.x, c.y, 'rogue_clot').setDepth(18);
        this.clotSprites.set(c.id, sp);
      }
      sp.setPosition(c.x, c.y);
      sp.setRotation(c.angle);
      const scalePulse = c.lodged ? 1 + Math.sin(this.sim.time * 12) * 0.09 : 1;
      sp.setScale(0.24 * scalePulse);
      if (c.hitFlash > 0) {
        sp.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      } else {
        sp.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }
    }
    for (const [id, sp] of this.clotSprites.entries()) {
      if (!clotIds.has(id)) {
        sp.destroy();
        this.clotSprites.delete(id);
      }
    }

    // White Blood Cells (depth 19)
    const wbcIds = new Set<number>();
    for (const w of this.sim.wbcs) {
      wbcIds.add(w.id);
      let sp = this.wbcSprites.get(w.id);
      if (!sp) {
        sp = this.add.image(w.x, w.y, 'wbc').setDepth(19);
        this.wbcSprites.set(w.id, sp);
      }
      sp.setPosition(w.x, w.y);
      sp.setScale(0.24 + Math.sin(w.wobblePhase) * 0.012);
      sp.setRotation(w.shooedTimer > 0 ? this.sim.time * 10 : Math.sin(w.wobblePhase * 0.6) * 0.14);
      if (w.hitFlash > 0) {
        sp.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      } else {
        sp.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      }
    }
    for (const [id, sp] of this.wbcSprites.entries()) {
      if (!wbcIds.has(id)) {
        sp.destroy();
        this.wbcSprites.delete(id);
      }
    }
  }

  private drawParticlesAndReticle(): void {
    const g = this.fxGfx;
    g.clear();

    // Particles
    for (const p of this.sim.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      g.fillStyle(p.color, alpha);
      g.fillCircle(p.x, p.y, p.size * alpha);
    }

    if (this.sim.screen !== 'playing' || this.sim.paused) return;

    const aim = this.getAimPoint();

    // Dragging elastic preview line from starting platelet
    if (this.dragStartPlateletId !== null && this.pointerDown) {
      const startP = this.sim.platelets.find((p) => p.id === this.dragStartPlateletId);
      if (startP) {
        const snapTarget = this.sim.findPlateletAt(aim.x, aim.y, 26);
        const endX = snapTarget && snapTarget.id !== startP.id ? snapTarget.x : aim.x;
        const endY = snapTarget && snapTarget.id !== startP.id ? snapTarget.y : aim.y;
        const dist = Math.hypot(endX - startP.x, endY - startP.y);
        const valid = dist <= MAX_STRAND_LEN && dist >= 22;

        g.lineStyle(5, valid ? 0xffe598 : 0xff5a5f, 0.35);
        g.beginPath();
        g.moveTo(startP.x, startP.y);
        g.lineTo(endX, endY);
        g.strokePath();

        g.lineStyle(2.5, valid ? 0xfff6d1 : 0xff7b82, 0.92);
        g.beginPath();
        g.moveTo(startP.x, startP.y);
        g.lineTo(endX, endY);
        g.strokePath();

        if (snapTarget && snapTarget.id !== startP.id) {
          g.lineStyle(3, 0xffe598, 0.95);
          g.strokeCircle(snapTarget.x, snapTarget.y, 24);
        }
      }
    }

    // Subtle tool cursor ring (shows adrenaline twitch visually!)
    if (this.sim.tool === 'plasmin') {
      g.lineStyle(2.5, 0x4ef2d2, 0.85);
      g.strokeCircle(aim.x, aim.y, 22 + Math.sin(this.sim.time * 8) * 3);
      g.fillStyle(0x4ef2d2, 0.14);
      g.fillCircle(aim.x, aim.y, 20);
    } else {
      const validRim = this.sim.findBreachForAnchor(aim.x, aim.y);
      const hoveredPlatelet = this.sim.findPlateletAt(aim.x, aim.y, 20);
      if (hoveredPlatelet) {
        g.lineStyle(2.5, 0xffe598, 0.9);
        g.strokeCircle(hoveredPlatelet.x, hoveredPlatelet.y, 23);
      } else if (validRim) {
        g.lineStyle(2, 0xf7c95c, 0.72);
        g.strokeCircle(validRim.clampedX, validRim.clampedY, 15);
      }
    }

    // Draw danger rings around lodged rogue clots to guide clicks
    for (const c of this.sim.rogueClots) {
      if (c.lodged) {
        g.lineStyle(3, 0xff4757, 0.55 + 0.45 * Math.sin(this.sim.time * 12));
        g.strokeCircle(c.x, c.y, c.radius + 10);
      }
    }
  }

  private syncCallouts(): void {
    for (let i = 0; i < this.calloutPool.length; i++) {
      const txt = this.calloutPool[i];
      const item = this.sim.callouts[i];
      if (item) {
        txt.setVisible(true);
        txt.setPosition(item.x, item.y);
        txt.setText(item.text);
        txt.setColor(item.color);
        txt.setAlpha(Math.min(1, (item.life / item.maxLife) * 1.4));
      } else {
        txt.setVisible(false);
      }
    }
  }
}
