import Phaser from 'phaser';
import { saveState } from '@pillowfort/web-kit/platform';
import type { CardiacAudio } from '../audio';
import type { HudController } from '../hud';
import type { CardiacSim } from '../simulation';

interface SchematicLayout {
  w: number;
  h: number;
  cx: number;
  cy: number;
  heartSize: number;
  lungsX: number;
  lungsY: number;
  bodyX: number;
  bodyY: number;
  organSize: number;
  ecgX: number;
  ecgY: number;
  ecgW: number;
  ecgH: number;
}

interface Pt {
  x: number;
  y: number;
}

export class PacemakerScene extends Phaser.Scene {
  public sim!: CardiacSim;
  public audio!: CardiacAudio;
  public hud!: HudController;

  private bgImage?: Phaser.GameObjects.Image;
  private bgDimmer?: Phaser.GameObjects.Rectangle;
  private lungsSprite?: Phaser.GameObjects.Image;
  private bodySprite?: Phaser.GameObjects.Image;
  private heartSprite?: Phaser.GameObjects.Image;

  private pipesGfx?: Phaser.GameObjects.Graphics;
  private heartOverlayGfx?: Phaser.GameObjects.Graphics;
  private particlesGfx?: Phaser.GameObjects.Graphics;
  private ecgGfx?: Phaser.GameObjects.Graphics;

  private lungsLabel?: Phaser.GameObjects.Text;
  private bodyLabel?: Phaser.GameObjects.Text;
  private rightLoopLabel?: Phaser.GameObjects.Text;
  private leftLoopLabel?: Phaser.GameObjects.Text;
  private saTag?: Phaser.GameObjects.Text;
  private avTag?: Phaser.GameObjects.Text;
  private cuePool: Map<number, Phaser.GameObjects.Text> = new Map();

  private layout!: SchematicLayout;
  private pulmPath: Pt[] = [];
  private sysPath: Pt[] = [];

  private gpPrevSA = false;
  private gpPrevAV = false;
  private gpPrevFib = false;
  private shakeTimer = 0;

  constructor() {
    super({ key: 'PacemakerScene' });
  }

  public preload(): void {
    this.load.image('schematic_bg', 'assets/backgrounds/schematic_bg.png');
    this.load.image('heart_chassis', 'assets/sprites/heart_chassis.png');
    this.load.image('lungs_node', 'assets/sprites/lungs_node.png');
    this.load.image('body_node', 'assets/sprites/body_node.png');
  }

  public create(): void {
    this.sim = this.registry.get('sim') as CardiacSim;
    this.audio = this.registry.get('audio') as CardiacAudio;
    this.hud = this.registry.get('hud') as HudController;
    this.cuePool.clear();
    this.shakeTimer = 0;

    // 1. Background + dark contrast veil
    this.bgImage = this.add.image(0, 0, 'schematic_bg').setOrigin(0.5, 0.5).setDepth(0);
    this.bgDimmer = this.add
      .rectangle(0, 0, 100, 100, 0x050a14, 0.58)
      .setOrigin(0.5, 0.5)
      .setDepth(1);

    // 2. Graphics layers
    this.pipesGfx = this.add.graphics().setDepth(2);
    this.lungsSprite = this.add.image(0, 0, 'lungs_node').setOrigin(0.5, 0.5).setDepth(3);
    this.bodySprite = this.add.image(0, 0, 'body_node').setOrigin(0.5, 0.5).setDepth(3);
    this.heartSprite = this.add.image(0, 0, 'heart_chassis').setOrigin(0.5, 0.5).setDepth(4);

    this.particlesGfx = this.add.graphics().setDepth(5);
    this.heartOverlayGfx = this.add.graphics().setDepth(6);
    this.ecgGfx = this.add.graphics().setDepth(7);

    // 3. Crisp schematic annotations
    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: '"Chakra Petch", sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#e2e8f0',
      stroke: '#040812',
      strokeThickness: 4,
      align: 'center',
    };

    this.lungsLabel = this.add
      .text(0, 0, 'LUNGS\nLOW-PRESSURE O₂', { ...labelStyle, color: '#7dd3fc' })
      .setOrigin(0.5, 0)
      .setDepth(8);

    this.bodyLabel = this.add
      .text(0, 0, 'BODY\nHIGH-PRESSURE LOOP', { ...labelStyle, color: '#fda4af' })
      .setOrigin(0.5, 0)
      .setDepth(8);

    this.rightLoopLabel = this.add
      .text(0, 0, 'RIGHT PUMP (COBALT)', {
        ...labelStyle,
        fontSize: '11px',
        color: '#38bdf8',
      })
      .setOrigin(0.5, 1)
      .setDepth(8);

    this.leftLoopLabel = this.add
      .text(0, 0, 'LEFT PUMP (CRIMSON)', {
        ...labelStyle,
        fontSize: '11px',
        color: '#fb7185',
      })
      .setOrigin(0.5, 1)
      .setDepth(8);

    this.saTag = this.add
      .text(0, 0, 'SA', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#ecfeff',
        stroke: '#021526',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(9);

    this.avTag = this.add
      .text(0, 0, 'AV', {
        fontFamily: '"Space Mono", monospace',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#fffbeb',
        stroke: '#2b090f',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(9);

    // 4. Layout and resize handling
    this.applyLayout(this.scale.width, this.scale.height);
    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);

    // 5. Input bindings (Keyboard + Canvas Pointer)
    this.input.mouse?.disableContextMenu();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat) return;
      const code = event.code;
      if (code === 'KeyM') {
        const muted = this.audio.toggleMute();
        this.hud.setMutedVisual(muted);
        return;
      }
      if (this.sim.screen !== 'playing') {
        if (code === 'Space' || code === 'Enter') {
          this.audio.unlockAndStartBgm();
          this.sim.resetRun();
          this.hud.sync(this.sim);
        }
        return;
      }
      if (code === 'KeyJ' || code === 'Space') {
        event.preventDefault();
        this.audio.unlockAndStartBgm();
        this.hud.flashSA();
        this.sim.triggerSA();
      } else if (code === 'KeyK' || code === 'Enter') {
        event.preventDefault();
        this.audio.unlockAndStartBgm();
        this.hud.flashAV();
        this.sim.triggerAV();
      } else if (code === 'KeyF' || code === 'ShiftLeft' || code === 'ShiftRight') {
        event.preventDefault();
        this.audio.unlockAndStartBgm();
        this.sim.clearFibrillation();
      }
    };
    window.addEventListener('keydown', onKeyDown);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.sim.screen !== 'playing') return;
      this.audio.unlockAndStartBgm();

      // First check if player tapped an active Fibrillation spark on the heart
      const hitSpark = this.findSparkAt(pointer.x, pointer.y);
      if (hitSpark !== null) {
        this.sim.clearFibrillation(hitSpark);
        return;
      }

      if (pointer.rightButtonDown()) {
        this.hud.flashAV();
        this.sim.triggerAV();
      } else {
        // Left click / tap on right half of heart triggers AV, left half triggers SA (or L-click = SA on desktop)
        if (pointer.wasTouch && pointer.x > this.layout.cx + this.layout.heartSize * 0.08) {
          this.hud.flashAV();
          this.sim.triggerAV();
        } else {
          this.hud.flashSA();
          this.sim.triggerSA();
        }
      }
    });

    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
      window.removeEventListener('keydown', onKeyDown);
      for (const t of this.cuePool.values()) t.destroy();
      this.cuePool.clear();
    });

    // Signal HUD that Phaser scene is ready
    this.hud.setReady(this.audio.isMuted());
    this.hud.sync(this.sim);
  }

  private findSparkAt(px: number, py: number): number | null {
    const { cx, cy, heartSize } = this.layout;
    const hitRadius = Math.max(44, heartSize * 0.14);
    for (const sp of this.sim.fibSparks) {
      const sx = cx + sp.nx * heartSize;
      const sy = cy + sp.ny * heartSize;
      const d = Math.hypot(px - sx, py - sy);
      if (d <= hitRadius) return sp.id;
    }
    return null;
  }

  private applyLayout(w: number, h: number): void {
    const safeW = Math.max(320, w);
    const safeH = Math.max(260, h);
    const cx = safeW * 0.5;
    const cy = safeH * 0.49;

    const heartSize = Math.min(safeH * 0.52, safeW * 0.32, 340);
    const organSize = Math.min(heartSize * 0.52, safeW * 0.16, 156);
    const sideOffset = Math.min(safeW * 0.34, heartSize * 1.18 + organSize * 0.35);

    const ecgW = Math.min(340, safeW * 0.34);
    const ecgH = Math.min(44, safeH * 0.075);

    this.layout = {
      w: safeW,
      h: safeH,
      cx,
      cy,
      heartSize,
      lungsX: cx - sideOffset,
      lungsY: cy,
      bodyX: cx + sideOffset,
      bodyY: cy,
      organSize,
      ecgX: cx - ecgW * 0.5,
      ecgY: safeH < 460 ? safeH - ecgH - 12 : safeH - ecgH - 88,
      ecgW,
      ecgH,
    };

    if (this.bgImage && this.bgDimmer) {
      const scaleX = safeW / 2048;
      const scaleY = safeH / 1024;
      const cover = Math.max(scaleX, scaleY);
      this.bgImage.setPosition(cx, cy).setScale(cover);
      this.bgDimmer.setPosition(cx, cy).setSize(safeW, safeH);
    }

    this.heartSprite?.setPosition(cx, cy).setDisplaySize(heartSize, heartSize);
    this.lungsSprite
      ?.setPosition(this.layout.lungsX, this.layout.lungsY)
      .setDisplaySize(organSize, organSize);
    this.bodySprite
      ?.setPosition(this.layout.bodyX, this.layout.bodyY)
      .setDisplaySize(organSize, organSize);

    const fontSize = safeH < 460 ? '11px' : '13px';
    this.lungsLabel
      ?.setFontSize(fontSize)
      .setPosition(this.layout.lungsX, this.layout.lungsY + organSize * 0.54);
    this.bodyLabel
      ?.setFontSize(fontSize)
      .setPosition(this.layout.bodyX, this.layout.bodyY + organSize * 0.54);

    const showPumpLabels = safeH >= 460;
    this.rightLoopLabel
      ?.setVisible(showPumpLabels)
      .setPosition(cx - heartSize * 0.28, cy - heartSize * 0.52);
    this.leftLoopLabel
      ?.setVisible(showPumpLabels)
      .setPosition(cx + heartSize * 0.28, cy - heartSize * 0.52);

    this.saTag?.setPosition(cx - 0.30 * heartSize, cy - 0.25 * heartSize);
    this.avTag?.setPosition(cx - 0.02 * heartSize, cy - 0.04 * heartSize);

    this.rebuildCirculationPaths();
  }

  private sampleCubic(p0: Pt, p1: Pt, p2: Pt, p3: Pt, steps: number, out: Pt[]): void {
    for (let i = 0; i < steps; i++) {
      const t = i / steps;
      const mt = 1 - t;
      const x =
        mt * mt * mt * p0.x +
        3 * mt * mt * t * p1.x +
        3 * mt * t * t * p2.x +
        t * t * t * p3.x;
      const y =
        mt * mt * mt * p0.y +
        3 * mt * mt * t * p1.y +
        3 * mt * t * t * p2.y +
        t * t * t * p3.y;
      out.push({ x, y });
    }
  }

  private rebuildCirculationPaths(): void {
    const { cx, cy, heartSize: hs, lungsX, lungsY, bodyX, bodyY, organSize: os } = this.layout;

    // Key anatomical junctions on heart_chassis
    const ra: Pt = { x: cx - 0.24 * hs, y: cy - 0.20 * hs };
    const rv: Pt = { x: cx - 0.14 * hs, y: cy + 0.19 * hs };
    const pulmOut: Pt = { x: cx - 0.08 * hs, y: cy - 0.37 * hs };

    const la: Pt = { x: cx + 0.18 * hs, y: cy - 0.21 * hs };
    const lv: Pt = { x: cx + 0.17 * hs, y: cy + 0.18 * hs };
    const aortaOut: Pt = { x: cx + 0.20 * hs, y: cy - 0.36 * hs };

    const lTop: Pt = { x: lungsX, y: lungsY - os * 0.42 };
    const lLeft: Pt = { x: lungsX - os * 0.38, y: lungsY };
    const lBot: Pt = { x: lungsX, y: lungsY + os * 0.42 };

    const bTop: Pt = { x: bodyX, y: bodyY - os * 0.42 };
    const bRight: Pt = { x: bodyX + os * 0.38, y: bodyY };
    const bBot: Pt = { x: bodyX, y: bodyY + os * 0.42 };

    // Continuous anatomically accurate figure-8 double-loop circulation (160 samples):
    // 0..14   (t 0.000..0.088): RA -> Tricuspid -> RV (Cobalt)
    // 14..38  (t 0.088..0.238): RV -> Pulmonary Artery -> Lungs Top (Cobalt)
    // 38..54  (t 0.238..0.338): Lungs Capillary Exchange (Cobalt -> Crimson)
    // 54..80  (t 0.338..0.500): Lungs Bot -> Pulmonary Vein -> LA (Crimson)
    // 80..94  (t 0.500..0.588): LA -> Mitral -> LV (Crimson)
    // 94..118 (t 0.588..0.738): LV -> Aorta -> Body Top (Crimson)
    // 118..134(t 0.738..0.838): Body Systemic Capillaries (Crimson -> Cobalt)
    // 134..160(t 0.838..1.000): Body Bot -> Vena Cava -> RA (Cobalt)
    this.pulmPath = [];
    this.sampleCubic(
      ra,
      { x: cx - 0.25 * hs, y: cy - 0.04 * hs },
      { x: cx - 0.22 * hs, y: cy + 0.12 * hs },
      rv,
      14,
      this.pulmPath,
    );
    this.sampleCubic(
      rv,
      { x: cx - 0.08 * hs, y: cy - 0.10 * hs },
      { x: pulmOut.x - 0.06 * hs, y: pulmOut.y - 0.14 * hs },
      lTop,
      24,
      this.pulmPath,
    );
    this.sampleCubic(
      lTop,
      { x: lLeft.x, y: lTop.y },
      { x: lLeft.x, y: lBot.y },
      lBot,
      16,
      this.pulmPath,
    );
    this.sampleCubic(
      lBot,
      { x: (lBot.x + cx) * 0.5, y: cy + hs * 0.48 },
      { x: cx + 0.05 * hs, y: cy - 0.45 * hs },
      la,
      26,
      this.pulmPath,
    );
    this.sampleCubic(
      la,
      { x: cx + 0.20 * hs, y: cy - 0.04 * hs },
      { x: cx + 0.20 * hs, y: cy + 0.10 * hs },
      lv,
      14,
      this.pulmPath,
    );
    this.sampleCubic(
      lv,
      { x: cx + 0.07 * hs, y: cy - 0.12 * hs },
      { x: aortaOut.x + 0.08 * hs, y: aortaOut.y - 0.14 * hs },
      bTop,
      24,
      this.pulmPath,
    );
    this.sampleCubic(
      bTop,
      { x: bRight.x, y: bTop.y },
      { x: bRight.x, y: bBot.y },
      bBot,
      16,
      this.pulmPath,
    );
    this.sampleCubic(
      bBot,
      { x: (bBot.x + cx) * 0.5, y: cy + hs * 0.52 },
      { x: cx - 0.34 * hs, y: cy + hs * 0.44 },
      ra,
      26,
      this.pulmPath,
    );

    // Keep sysPath as an alias for compatibility
    this.sysPath = this.pulmPath;
  }

  private sampleLoopPoint(path: Pt[], t: number): { pt: Pt; nx: number; ny: number } {
    const n = path.length;
    if (n === 0) return { pt: { x: 0, y: 0 }, nx: 0, ny: -1 };
    const f = ((t % 1) + 1) % 1 * n;
    const i0 = Math.floor(f) % n;
    const i1 = (i0 + 1) % n;
    const frac = f - Math.floor(f);
    const a = path[i0];
    const b = path[i1];
    const x = a.x + (b.x - a.x) * frac;
    const y = a.y + (b.y - a.y) * frac;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    return { pt: { x, y }, nx: -dy / len, ny: dx / len };
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.pollGamepad();
    this.sim.step(dt);
    this.processSimEvents();
    this.renderSchematic(dt);
    this.hud.sync(this.sim);
  }

  private pollGamepad(): void {
    if (this.sim.screen !== 'playing' || typeof navigator === 'undefined' || !navigator.getGamepads) {
      return;
    }
    const pads = navigator.getGamepads();
    const gp = pads && pads[0];
    if (!gp) return;

    const saDown = Boolean(gp.buttons[0]?.pressed || gp.buttons[2]?.pressed || gp.buttons[4]?.pressed);
    const avDown = Boolean(gp.buttons[1]?.pressed || gp.buttons[3]?.pressed || gp.buttons[5]?.pressed);
    const fibDown = Boolean(gp.buttons[6]?.pressed || gp.buttons[7]?.pressed);

    if (saDown && !this.gpPrevSA) {
      this.audio.unlockAndStartBgm();
      this.hud.flashSA();
      this.sim.triggerSA();
    }
    if (avDown && !this.gpPrevAV) {
      this.audio.unlockAndStartBgm();
      this.hud.flashAV();
      this.sim.triggerAV();
    }
    if (fibDown && !this.gpPrevFib) {
      this.audio.unlockAndStartBgm();
      this.sim.clearFibrillation();
    }

    this.gpPrevSA = saDown;
    this.gpPrevAV = avDown;
    this.gpPrevFib = fibDown;
  }

  private processSimEvents(): void {
    const events = this.sim.drainEvents();
    for (const ev of events) {
      switch (ev.type) {
        case 'sa_perfect':
          this.audio.playSA(true);
          navigator.vibrate?.(10);
          break;
        case 'sa_good':
          this.audio.playSA(false);
          break;
        case 'av_perfect':
          this.audio.playAV(true);
          navigator.vibrate?.(16);
          break;
        case 'av_good':
          this.audio.playAV(false);
          break;
        case 'backflow':
        case 'fib_expire':
          this.audio.playBackflow();
          this.shakeTimer = 0.22;
          navigator.vibrate?.([20, 30, 20]);
          break;
        case 'fib_spawn':
          this.audio.playFibAlert();
          break;
        case 'fib_clear':
          this.audio.playFibClear();
          navigator.vibrate?.(12);
          break;
        case 'phase_change':
          this.audio.playPhaseChime();
          break;
        case 'gameover':
          this.audio.playGameOver();
          saveState('dual_loop_pacemaker_best', {
            highScore: this.sim.highScore,
            bestStreak: this.sim.bestStreak,
          }).catch(() => {});
          break;
      }
    }
  }

  private renderSchematic(dt: number): void {
    if (!this.pipesGfx || !this.particlesGfx || !this.heartOverlayGfx || !this.ecgGfx) return;

    const { cx, cy, heartSize: hs, organSize: os, lungsX, lungsY, bodyX, bodyY } = this.layout;

    // Subtle camera/heart shake on backflow
    let shakeX = 0;
    let shakeY = 0;
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const amp = (this.shakeTimer / 0.22) * 5;
      shakeX = (Math.random() - 0.5) * 2 * amp;
      shakeY = (Math.random() - 0.5) * 2 * amp;
    }

    // Heart systolic/diastolic squeeze
    const scaleX = 1 + this.sim.atrialSqueeze * 0.035 - this.sim.ventricularSqueeze * 0.055;
    const scaleY = 1 - this.sim.atrialSqueeze * 0.025 + this.sim.ventricularSqueeze * 0.045;
    this.heartSprite
      ?.setPosition(cx + shakeX, cy + shakeY)
      .setDisplaySize(hs * scaleX, hs * scaleY);

    // Subtle organ pulse with blood surge
    const organPulse = 1 + this.sim.ventricularSqueeze * 0.05;
    this.lungsSprite?.setDisplaySize(os * organPulse, os * organPulse);
    this.bodySprite?.setDisplaySize(os * (1 + this.sim.ventricularSqueeze * 0.07), os * (1 + this.sim.ventricularSqueeze * 0.07));

    // 1. Draw Dual-Loop Circulation Pipes
    this.drawCirculationPipes();

    // 2. Draw Flowing Blood Corpuscles
    this.drawBloodParticles();

    // 3. Draw Chambers Glow, One-Way Valves, SA/AV Pacemaker Nodes, Pulse Rings, Fibrillation Sparks
    this.drawHeartOverlays(cx + shakeX, cy + shakeY, hs);

    // 4. Draw Real-time ECG Oscilloscope
    this.drawEcgStrip();

    // 5. Update Floating Timing Cues
    this.syncFloatingCues(cx, cy, hs);
  }

  private drawCirculationPipes(): void {
    const g = this.pipesGfx!;
    g.clear();

    const pipeW = Math.max(10, this.layout.heartSize * 0.045);
    const backflow = this.sim.backflowTimer > 0;

    // Helper to stroke a slice of a path
    const strokeSlice = (path: Pt[], startIdx: number, endIdx: number, color: number, alpha: number, width: number) => {
      if (path.length < 2) return;
      g.lineStyle(width, color, alpha);
      g.beginPath();
      const first = path[startIdx % path.length];
      g.moveTo(first.x, first.y);
      for (let i = startIdx + 1; i <= endIdx; i++) {
        const p = path[i % path.length];
        g.lineTo(p.x, p.y);
      }
      g.strokePath();
    };

    // Pulmonary Artery (RV -> Lungs): Cobalt blue (indices 14..38)
    strokeSlice(this.pulmPath, 14, 38, 0x1d4ed8, 0.34, pipeW * 1.45);
    strokeSlice(this.pulmPath, 14, 38, backflow ? 0xf97316 : 0x38bdf8, 0.82, pipeW * 0.55);

    // Pulmonary Vein (Lungs -> LA): Oxygenated crimson! (indices 54..80)
    strokeSlice(this.pulmPath, 54, 80, 0xbe123c, 0.34, pipeW * 1.45);
    strokeSlice(this.pulmPath, 54, 80, backflow ? 0xf97316 : 0xfb7185, 0.82, pipeW * 0.55);

    // Systemic Aorta (LV -> Body): High-pressure crimson! (indices 94..118)
    strokeSlice(this.pulmPath, 94, 118, 0xe11d48, 0.38, pipeW * 1.65);
    strokeSlice(this.pulmPath, 94, 118, backflow ? 0xf97316 : 0xf43f5e, 0.9, pipeW * 0.65);

    // Vena Cava Return (Body -> RA): Deoxygenated cobalt! (indices 134..160)
    strokeSlice(this.pulmPath, 134, 159, 0x1e40af, 0.34, pipeW * 1.45);
    strokeSlice(this.pulmPath, 134, 159, backflow ? 0xf97316 : 0x60a5fa, 0.82, pipeW * 0.55);
  }

  private drawBloodParticles(): void {
    const g = this.particlesGfx!;
    g.clear();

    const pipeSpread = Math.max(5, this.layout.heartSize * 0.024);
    const backflow = this.sim.backflowTimer > 0;

    for (const p of this.sim.blood) {
      // Offset systemic-tagged particles by 0.5 so both loops stay evenly populated
      const u = (p.t + (p.loop === 'systemic' ? 0.5 : 0)) % 1;
      const sample = this.sampleLoopPoint(this.pulmPath, u);
      const x = sample.pt.x + sample.nx * p.laneOffset * pipeSpread;
      const y = sample.pt.y + sample.ny * p.laneOffset * pipeSpread;

      let color: number;
      if (backflow) {
        color = 0xfbbf24;
      } else {
        // Oxygenated crimson from Lungs midpoint (0.29) through LA, LV, Aorta to Body midpoint (0.79)
        color = u >= 0.29 && u < 0.79 ? 0xf43f5e : 0x38bdf8;
      }

      g.fillStyle(color, 0.92);
      g.fillCircle(x, y, p.size);
      g.fillStyle(0xffffff, 0.55);
      g.fillCircle(x - p.size * 0.2, y - p.size * 0.2, p.size * 0.38);
    }
  }

  private drawHeartOverlays(cx: number, cy: number, hs: number): void {
    const g = this.heartOverlayGfx!;
    g.clear();

    // 1. Chamber contraction glow flashes
    if (this.sim.atrialSqueeze > 0.02) {
      const a = this.sim.atrialSqueeze * 0.42;
      g.fillStyle(0x38bdf8, a);
      g.fillCircle(cx - 0.23 * hs, cy - 0.20 * hs, hs * 0.13);
      g.fillStyle(0xfb7185, a);
      g.fillCircle(cx + 0.18 * hs, cy - 0.21 * hs, hs * 0.13);
    }
    if (this.sim.ventricularSqueeze > 0.02) {
      const a = this.sim.ventricularSqueeze * 0.46;
      g.fillStyle(0x38bdf8, a);
      g.fillCircle(cx - 0.14 * hs, cy + 0.17 * hs, hs * 0.15);
      g.fillStyle(0xf43f5e, a);
      g.fillCircle(cx + 0.16 * hs, cy + 0.16 * hs, hs * 0.16);
    }

    // 2. Purkinje conduction pathway glow along septum on AV contraction
    if (this.sim.purkinjeGlow > 0.02) {
      const a = this.sim.purkinjeGlow * 0.85;
      g.lineStyle(3.5, 0xfbbf24, a);
      g.beginPath();
      g.moveTo(cx - 0.02 * hs, cy - 0.04 * hs);
      g.lineTo(cx + 0.01 * hs, cy + 0.33 * hs);
      g.strokePath();
      // Left & right ventricular branches
      g.lineStyle(2.5, 0xfde68a, a * 0.8);
      g.beginPath();
      g.moveTo(cx + 0.01 * hs, cy + 0.33 * hs);
      g.lineTo(cx - 0.26 * hs, cy + 0.15 * hs);
      g.moveTo(cx + 0.01 * hs, cy + 0.33 * hs);
      g.lineTo(cx + 0.31 * hs, cy + 0.13 * hs);
      g.strokePath();
    }

    // 3. Four Animated One-Way Valves
    const drawValve = (
      vx: number,
      vy: number,
      angleRad: number,
      openVal: number,
      backflowFlash: number,
      baseColor: number,
    ) => {
      const leafLen = hs * 0.068;
      const spread = hs * 0.056;
      const color = backflowFlash > 0.1 ? 0xfbbf24 : baseColor;
      const cos = Math.cos(angleRad);
      const sin = Math.sin(angleRad);

      // Hinges on left and right of valve throat
      const lx = vx - cos * spread;
      const ly = vy - sin * spread;
      const rx = vx + cos * spread;
      const ry = vy + sin * spread;

      // Normal pointing in forward flow direction
      const fx = -sin;
      const fy = cos;

      // Tips swing open in forward direction (openVal > 0) or buckle backward (openVal < 0)
      const tipDist = openVal * leafLen * 0.95;
      const gap = Math.max(0, openVal) * spread * 0.65;

      const lTipX = vx - cos * gap + fx * tipDist;
      const lTipY = vy - sin * gap + fy * tipDist;
      const rTipX = vx + cos * gap + fx * tipDist;
      const rTipY = vy + sin * gap + fy * tipDist;

      g.lineStyle(4, 0x050a14, 0.85);
      g.beginPath();
      g.moveTo(lx, ly);
      g.lineTo(lTipX, lTipY);
      g.moveTo(rx, ry);
      g.lineTo(rTipX, rTipY);
      g.strokePath();

      g.lineStyle(2.8, color, 0.96);
      g.beginPath();
      g.moveTo(lx, ly);
      g.lineTo(lTipX, lTipY);
      g.moveTo(rx, ry);
      g.lineTo(rTipX, rTipY);
      g.strokePath();

      // Hinge dots
      g.fillStyle(0xffffff, 0.9);
      g.fillCircle(lx, ly, 2.5);
      g.fillCircle(rx, ry, 2.5);
    };

    // Tricuspid (RA -> RV, flow downward)
    drawValve(
      cx - 0.22 * hs,
      cy - 0.02 * hs,
      0.18,
      this.sim.valves.tricuspid.open,
      this.sim.valves.tricuspid.backflowFlash,
      0x7dd3fc,
    );
    // Pulmonary (RV -> Pulmonary Artery, flow upward)
    drawValve(
      cx - 0.08 * hs,
      cy - 0.08 * hs,
      Math.PI,
      this.sim.valves.pulmonary.open,
      this.sim.valves.pulmonary.backflowFlash,
      0x38bdf8,
    );
    // Mitral (LA -> LV, flow downward)
    drawValve(
      cx + 0.18 * hs,
      cy - 0.03 * hs,
      -0.15,
      this.sim.valves.mitral.open,
      this.sim.valves.mitral.backflowFlash,
      0xfda4af,
    );
    // Aortic (LV -> Aorta, flow upward)
    drawValve(
      cx + 0.06 * hs,
      cy - 0.09 * hs,
      Math.PI,
      this.sim.valves.aortic.open,
      this.sim.valves.aortic.backflowFlash,
      0xf43f5e,
    );

    // 4. SA Node & AV Node Electrical Pacemakers + Converging Timing Rings
    const saX = cx - 0.30 * hs;
    const saY = cy - 0.25 * hs;
    const avX = cx - 0.02 * hs;
    const avY = cy - 0.04 * hs;

    const nodeR = hs * 0.046;
    const saApproach = this.sim.getSaApproach();
    const avApproach = this.sim.getAvApproach();

    // SA converging approach ring
    if (this.sim.screen === 'playing' && saApproach > 0 && !this.sim.saFiredThisCycle) {
      const r = nodeR + (1 - saApproach) * hs * 0.16;
      g.lineStyle(3.2, 0x38bdf8, 0.35 + saApproach * 0.65);
      g.strokeCircle(saX, saY, r);
    }

    // AV converging approach ring
    if (this.sim.screen === 'playing' && avApproach > 0 && !this.sim.avFiredThisCycle) {
      const r = nodeR + (1 - avApproach) * hs * 0.16;
      g.lineStyle(3.2, 0xfb7185, 0.35 + avApproach * 0.65);
      g.strokeCircle(avX, avY, r);
    }

    // SA Node glowing core
    g.fillStyle(0x0ea5e9, 0.35 + this.sim.atrialSqueeze * 0.4);
    g.fillCircle(saX, saY, nodeR * 1.55);
    g.fillStyle(0x38bdf8, 0.95);
    g.fillCircle(saX, saY, nodeR);
    g.lineStyle(2, 0xe0f2fe, 0.95);
    g.strokeCircle(saX, saY, nodeR);

    // AV Node glowing core
    g.fillStyle(0xe11d48, 0.35 + this.sim.ventricularSqueeze * 0.45);
    g.fillCircle(avX, avY, nodeR * 1.55);
    g.fillStyle(0xfbbf24, 0.95);
    g.fillCircle(avX, avY, nodeR);
    g.lineStyle(2, 0xfffbeb, 0.95);
    g.strokeCircle(avX, avY, nodeR);

    // 5. Expanding Electrical Pulse Rings
    for (const ring of this.sim.rings) {
      const p = ring.age / ring.maxAge;
      const radius = (0.04 + p * ring.maxRadius) * hs;
      const alpha = (1 - p) * 0.85;
      const color =
        ring.kind === 'sa'
          ? 0x38bdf8
          : ring.kind === 'av'
            ? 0xfbbf24
            : ring.kind === 'fib'
              ? 0xf472b6
              : 0xf43f5e;
      g.lineStyle(3.5 * (1 - p * 0.5), color, alpha);
      g.strokeCircle(cx + ring.nx * hs, cy + ring.ny * hs, radius);
    }

    // 6. Irritable Fibrillation Ectopic Sparks
    for (const sp of this.sim.fibSparks) {
      const sx = cx + sp.nx * hs;
      const sy = cy + sp.ny * hs;
      const remain = 1 - sp.age / sp.maxAge;
      const pulse = 1 + Math.sin(sp.pulsePhase) * 0.16;
      const baseR = hs * 0.052 * pulse;

      // Outer countdown ring
      g.lineStyle(3.5, 0xf472b6, 0.95);
      g.beginPath();
      g.arc(sx, sy, baseR * 1.65, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remain, false);
      g.strokePath();

      // Crackling electric starburst
      g.fillStyle(0xf472b6, 0.45);
      g.fillCircle(sx, sy, baseR * 1.25);
      g.fillStyle(0xfef08a, 0.96);
      g.fillCircle(sx, sy, baseR * 0.55);

      g.lineStyle(2, 0xfef08a, 0.9);
      for (let k = 0; k < 6; k++) {
        const ang = (k / 6) * Math.PI * 2 + sp.pulsePhase * 0.35;
        g.beginPath();
        g.moveTo(sx + Math.cos(ang) * baseR * 0.5, sy + Math.sin(ang) * baseR * 0.5);
        g.lineTo(sx + Math.cos(ang) * baseR * 1.45, sy + Math.sin(ang) * baseR * 1.45);
        g.strokePath();
      }
    }
  }

  private drawEcgStrip(): void {
    const g = this.ecgGfx!;
    g.clear();
    if (this.sim.screen !== 'playing') return;

    const { ecgX, ecgY, ecgW, ecgH } = this.layout;
    // Oscilloscope backing plate
    g.fillStyle(0x060d1a, 0.82);
    g.fillRoundedRect(ecgX, ecgY, ecgW, ecgH, 8);
    g.lineStyle(1, 0x38bdf8, 0.3);
    g.strokeRoundedRect(ecgX, ecgY, ecgW, ecgH, 8);

    // Subtle baseline
    const midY = ecgY + ecgH * 0.58;
    g.lineStyle(1, 0x334155, 0.45);
    g.beginPath();
    g.moveTo(ecgX + 8, midY);
    g.lineTo(ecgX + ecgW - 8, midY);
    g.strokePath();

    // Waveform trace
    const samples = this.sim.ecgSamples;
    const color =
      this.sim.fibSparks.length > 0
        ? 0xf472b6
        : this.sim.backflowTimer > 0
          ? 0xfb7185
          : 0x34d399;
    g.lineStyle(2.2, color, 0.95);
    g.beginPath();
    const innerW = ecgW - 16;
    const amp = ecgH * 0.44;
    for (let i = 0; i < samples.length; i++) {
      const x = ecgX + 8 + (i / (samples.length - 1)) * innerW;
      const y = midY - samples[i] * amp;
      if (i === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.strokePath();
  }

  private syncFloatingCues(cx: number, cy: number, hs: number): void {
    const activeIds = new Set<number>();
    for (const c of this.sim.cues) {
      activeIds.add(c.id);
      let txt = this.cuePool.get(c.id);
      if (!txt) {
        txt = this.add
          .text(0, 0, c.text, {
            fontFamily: '"Chakra Petch", sans-serif',
            fontSize: '15px',
            fontStyle: 'bold',
            color: c.color,
            stroke: '#040812',
            strokeThickness: 4,
          })
          .setOrigin(0.5, 0.5)
          .setDepth(12);
        this.cuePool.set(c.id, txt);
      }
      const p = c.age / c.maxAge;
      txt.setPosition(cx + c.nx * hs, cy + c.ny * hs - p * 34);
      txt.setAlpha(Math.max(0, 1 - p * p));
    }

    for (const [id, txt] of this.cuePool.entries()) {
      if (!activeIds.has(id)) {
        txt.destroy();
        this.cuePool.delete(id);
      }
    }
  }
}
