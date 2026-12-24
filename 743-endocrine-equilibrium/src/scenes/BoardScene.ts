import Phaser from 'phaser';
import {
  DANGER_MAX,
  DANGER_MIN,
  LOOP_DEFS,
  PALETTE,
  SAFE_MAX,
  SAFE_MIN,
} from '../config';
import { LabAudio } from '../audio';
import { EndocrineSimulation } from '../simulation';
import { HormoneCapsule, RhythmFeedback } from '../types';

interface Vec2 {
  x: number;
  y: number;
}

interface LoopLayout {
  x: number;
  y: number;
  w: number;
  h: number;
  headerY: number;
  fulcrumY: number;
  gaugeX: number;
  gaugeY: number;
  gaugeW: number;
  gaugeH: number;
  clampX: number;
  clampY: number;
  clampRadius: number;
  btnY: number;
  btnW: number;
  btnH: number;
  downBtnX: number;
  upBtnX: number;
  leftVesselPts: [Vec2, Vec2, Vec2, Vec2];
  rightVesselPts: [Vec2, Vec2, Vec2, Vec2];
  centerVesselPts: [Vec2, Vec2, Vec2, Vec2];
}

interface BoardLayout {
  w: number;
  h: number;
  compact: boolean;
  topBarH: number;
  bottomBarH: number;
  stabilityRect: { x: number; y: number; w: number; h: number };
  eventRect: { x: number; y: number; w: number; h: number };
  scoreRect: { x: number; y: number; w: number; h: number };
  muteCenter: Vec2;
  rhythmCenter: Vec2;
  rhythmRadius: number;
  rhythmHitRect: { x: number; y: number; w: number; h: number };
  loops: LoopLayout[];
}

interface LoopVisualRefs {
  glandSprite: Phaser.GameObjects.Image;
  titleText: Phaser.GameObjects.Text;
  valueText: Phaser.GameObjects.Text;
  clampSprite: Phaser.GameObjects.Image;
  clampLabel: Phaser.GameObjects.Text;
  clampZone: Phaser.GameObjects.Zone;
  downZone: Phaser.GameObjects.Zone;
  upZone: Phaser.GameObjects.Zone;
  downLabel: Phaser.GameObjects.Text;
  upLabel: Phaser.GameObjects.Text;
  downSubLabel: Phaser.GameObjects.Text;
  upSubLabel: Phaser.GameObjects.Text;
  downPressAnim: number;
  upPressAnim: number;
  clampPressAnim: number;
}

interface FloatingNote {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

function cubicBezier(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const u = 1 - t;
  const tt = t * t;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * t;
  return {
    x: uuu * p0.x + 3 * uu * t * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * t * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

function cubicBezierTangent(p0: Vec2, p1: Vec2, p2: Vec2, p3: Vec2, t: number): Vec2 {
  const u = 1 - t;
  return {
    x:
      3 * u * u * (p1.x - p0.x) +
      6 * u * t * (p2.x - p1.x) +
      3 * t * t * (p3.x - p2.x),
    y:
      3 * u * u * (p1.y - p0.y) +
      6 * u * t * (p2.y - p1.y) +
      3 * t * t * (p3.y - p2.y),
  };
}

export class BoardScene extends Phaser.Scene {
  public sim!: EndocrineSimulation;
  public audio!: LabAudio;
  public onReady?: () => void;
  public onGameOverUI?: (cause: string) => void;
  public onRecordUpdate?: (bestScore: number, bestShift: number) => void;

  private isCoarsePointer = false;
  private layout!: BoardLayout;

  private bgImage!: Phaser.GameObjects.Image;
  private boardGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;

  private loopRefs: LoopVisualRefs[] = [];
  private capsuleSprites = new Map<number, Phaser.GameObjects.Image>();
  private floatingNotes: FloatingNote[] = [];

  // Top HUD text refs
  private stabilityTitleText!: Phaser.GameObjects.Text;
  private stabilityValText!: Phaser.GameObjects.Text;
  private eventTitleText!: Phaser.GameObjects.Text;
  private eventSubText!: Phaser.GameObjects.Text;
  private scoreText!: Phaser.GameObjects.Text;
  private shiftText!: Phaser.GameObjects.Text;
  private muteText!: Phaser.GameObjects.Text;
  private muteZone!: Phaser.GameObjects.Zone;

  // Rhythm HUD refs
  private rhythmLabelText!: Phaser.GameObjects.Text;
  private rhythmStreakText!: Phaser.GameObjects.Text;
  private rhythmFeedbackText!: Phaser.GameObjects.Text;
  private rhythmZone!: Phaser.GameObjects.Zone;

  private screenShakeTimer = 0;
  private rhythmPulseScale = 1;
  private prevGamepadButtons: boolean[] = [];

  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private keyHandlers: Array<{ event: string; fn: () => void }> = [];

  constructor() {
    super({ key: 'BoardScene' });
  }

  public preload(): void {
    this.load.image('lab_board', 'assets/backgrounds/lab_board.png');
    this.load.image('gland_pancreas', 'assets/sprites/gland_pancreas.png');
    this.load.image('gland_parathyroid', 'assets/sprites/gland_parathyroid.png');
    this.load.image('gland_thyroid', 'assets/sprites/gland_thyroid.png');
    this.load.image('clamp_valve', 'assets/sprites/clamp_valve.png');
    this.load.image('capsule_letter', 'assets/sprites/capsule_letter.png');
  }

  public create(): void {
    this.isCoarsePointer =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(pointer: coarse)').matches;

    this.capsuleSprites.clear();
    this.floatingNotes = [];
    this.loopRefs = [];
    this.screenShakeTimer = 0;
    this.rhythmPulseScale = 1;
    this.prevGamepadButtons = [];

    // Background image
    this.bgImage = this.add.image(0, 0, 'lab_board').setOrigin(0.5, 0.5).setDepth(0);

    // Main vector layer (cards, gauges, curved vessels, fulcrum beams, HUD bars)
    this.boardGfx = this.add.graphics().setDepth(2);

    // Top FX layer (ripples, domino arcs, arrival rings, rhythm ring)
    this.fxGfx = this.add.graphics().setDepth(12);

    // Create interactive objects & labels for each of the 3 loops
    for (let i = 0; i < LOOP_DEFS.length; i++) {
      const def = LOOP_DEFS[i];

      const glandSprite = this.add
        .image(0, 0, def.glandTexture)
        .setOrigin(0.5, 0.5)
        .setDepth(6);

      const titleText = this.add
        .text(0, 0, def.title, {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: '18px',
          color: PALETTE.inkHex,
          fontStyle: 'bold',
        })
        .setOrigin(0, 0.5)
        .setDepth(7);

      const valueText = this.add
        .text(0, 0, '100 mg/dL', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '15px',
          color: PALETTE.inkHex,
        })
        .setOrigin(1, 0.5)
        .setDepth(7);

      const clampSprite = this.add
        .image(0, 0, 'clamp_valve')
        .setOrigin(0.5, 0.5)
        .setDepth(9);

      const clampLabel = this.add
        .text(0, 0, 'CLAMP', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '11px',
          color: PALETTE.inkHex,
        })
        .setOrigin(0.5, 0.5)
        .setDepth(10);

      const clampZone = this.add
        .zone(0, 0, 64, 64)
        .setInteractive({ useHandCursor: true })
        .setDepth(15);
      clampZone.on('pointerdown', () => {
        this.audio.unlockAndStartBgm();
        this.handleClampClick(i);
      });

      const downZone = this.add
        .zone(0, 0, 120, 54)
        .setInteractive({ useHandCursor: true })
        .setDepth(15);
      downZone.on('pointerdown', () => {
        this.audio.unlockAndStartBgm();
        this.handlePulseClick(i, -1);
      });

      const upZone = this.add
        .zone(0, 0, 120, 54)
        .setInteractive({ useHandCursor: true })
        .setDepth(15);
      upZone.on('pointerdown', () => {
        this.audio.unlockAndStartBgm();
        this.handlePulseClick(i, 1);
      });

      const downLabel = this.add
        .text(0, 0, `▼ ${def.downHormone.shortName}`, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '13px',
          color: '#ffffff',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(11);

      const upLabel = this.add
        .text(0, 0, `▲ ${def.upHormone.shortName}`, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '13px',
          color: '#ffffff',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(11);

      const downSubLabel = this.add
        .text(0, 0, this.isCoarsePointer ? 'LOWER' : `[${def.downHormone.keyHint}] LOWER`, {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: '11px',
          color: '#ffffff',
        })
        .setOrigin(0.5, 0.5)
        .setAlpha(0.92)
        .setDepth(11);

      const upSubLabel = this.add
        .text(0, 0, this.isCoarsePointer ? 'RAISE' : `[${def.upHormone.keyHint}] RAISE`, {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: '11px',
          color: '#ffffff',
        })
        .setOrigin(0.5, 0.5)
        .setAlpha(0.92)
        .setDepth(11);

      this.loopRefs.push({
        glandSprite,
        titleText,
        valueText,
        clampSprite,
        clampLabel,
        clampZone,
        downZone,
        upZone,
        downLabel,
        upLabel,
        downSubLabel,
        upSubLabel,
        downPressAnim: 0,
        upPressAnim: 0,
        clampPressAnim: 0,
      });
    }

    // Top HUD text elements
    this.stabilityTitleText = this.add
      .text(0, 0, 'HOMEOSTASIS', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: PALETTE.inkSoftHex,
      })
      .setOrigin(0, 0.5)
      .setDepth(14);

    this.stabilityValText = this.add
      .text(0, 0, '100%', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '13px',
        color: PALETTE.inkHex,
      })
      .setOrigin(1, 0.5)
      .setDepth(14);

    this.eventTitleText = this.add
      .text(0, 0, 'HOMEOSTASIS STEADY', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '13px',
        color: PALETTE.inkHex,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(14);

    this.eventSubText = this.add
      .text(0, 0, 'Keep all 3 metrics inside the green rails', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '12px',
        color: PALETTE.inkSoftHex,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(14);

    this.scoreText = this.add
      .text(0, 0, '0', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '17px',
        color: PALETTE.inkHex,
      })
      .setOrigin(1, 0.5)
      .setDepth(14);

    this.shiftText = this.add
      .text(0, 0, 'SHIFT 1', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: '#2c775f',
      })
      .setOrigin(1, 0.5)
      .setDepth(14);

    this.muteText = this.add
      .text(0, 0, this.audio.isMuted() ? 'MUTE' : 'SFX', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: PALETTE.inkHex,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(14);

    this.muteZone = this.add
      .zone(0, 0, 48, 48)
      .setInteractive({ useHandCursor: true })
      .setDepth(16);
    this.muteZone.on('pointerdown', () => {
      const muted = this.audio.toggleMute();
      this.muteText.setText(muted ? 'MUTE' : 'SFX');
      if (!muted) this.audio.playClick();
    });

    // Rhythm Beat Ring interactive widget
    this.rhythmLabelText = this.add
      .text(0, 0, this.isCoarsePointer ? 'TAP ON BEAT' : 'SYNC BEAT [SPACE]', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: PALETTE.inkHex,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(14);

    this.rhythmStreakText = this.add
      .text(0, 0, 'STREAK x0', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: '#6757b8',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(14);

    this.rhythmFeedbackText = this.add
      .text(0, 0, '', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '13px',
        color: '#238262',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(15);

    this.rhythmZone = this.add
      .zone(0, 0, 220, 64)
      .setInteractive({ useHandCursor: true })
      .setDepth(16);
    this.rhythmZone.on('pointerdown', () => {
      this.audio.unlockAndStartBgm();
      this.handleRhythmTap();
    });

    // Bind simulation audio/visual callbacks
    this.sim.setCallbacks({
      onPulseSent: (loopIdx, dir) => {
        this.audio.playPulse(dir);
        const ref = this.loopRefs[loopIdx];
        if (ref) {
          if (dir < 0) ref.downPressAnim = 1;
          else ref.upPressAnim = 1;
        }
      },
      onCapsuleDelivered: (loopIdx, capsule) => {
        this.audio.playDeliver();
        const lay = this.layout?.loops[loopIdx];
        if (lay && !capsule.isDisturbance) {
          const sign = capsule.direction < 0 ? '▼' : '▲';
          this.spawnFloatingNote(
            lay.gaugeX + lay.gaugeW * 0.5,
            lay.gaugeY - 8,
            sign,
            capsule.colorHex
          );
        }
      },
      onClampToggle: (loopIdx, active) => {
        this.audio.playClamp(active);
        const ref = this.loopRefs[loopIdx];
        if (ref) ref.clampPressAnim = 1;
        const lay = this.layout?.loops[loopIdx];
        if (lay) {
          this.spawnFloatingNote(
            lay.clampX,
            lay.clampY - 22,
            active ? 'PINCHED!' : 'RELEASED',
            active ? PALETTE.clampActive : PALETTE.safeMint
          );
        }
      },
      onRhythmTap: (quality, streak) => {
        this.audio.playRhythm(quality === 'perfect' || quality === 'good');
        this.rhythmPulseScale = quality === 'miss' ? 0.92 : 1.22;
        if (this.layout) {
          const msg =
            quality === 'perfect'
              ? `PERFECT! +5% (x${streak})`
              : quality === 'good'
              ? `SYNC! +2% (x${streak})`
              : 'OFF BEAT';
          const col =
            quality === 'perfect'
              ? PALETTE.safeMint
              : quality === 'good'
              ? PALETTE.rhythmLavender
              : PALETTE.dangerCoral;
          this.spawnFloatingNote(
            this.layout.rhythmCenter.x,
            this.layout.rhythmCenter.y - 26,
            msg,
            col
          );
        }
      },
      onEventStart: (evt) => {
        const isStress = evt.type === 'adrenaline_spike';
        this.audio.playEventAlert(isStress);
        if (isStress) this.screenShakeTimer = 0.45;
      },
      onEventPhaseChange: () => {
        this.audio.playEventAlert(true);
        this.screenShakeTimer = 0.55;
      },
      onShiftUp: (shift) => {
        this.audio.playEventAlert(false);
        this.onRecordUpdate?.(this.sim.bestScore, this.sim.bestShift);
        if (this.layout) {
          this.spawnFloatingNote(
            this.layout.w * 0.5,
            this.layout.topBarH + 24,
            `SHIFT ${shift} STARTED!`,
            PALETTE.safeMint
          );
        }
      },
      onDangerWarning: () => {
        this.audio.playWarningTick();
      },
      onGameOver: (cause) => {
        this.onRecordUpdate?.(this.sim.bestScore, this.sim.bestShift);
        this.onGameOverUI?.(cause);
      },
    });

    // Keyboard bindings
    this.bindKeys();

    // Initial responsive layout + resize listener
    this.applyLayout(this.scale.width, this.scale.height);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      if (this.input.keyboard) {
        for (const h of this.keyHandlers) {
          this.input.keyboard.off(h.event, h.fn);
        }
      }
      this.keyHandlers = [];
      for (const sp of this.capsuleSprites.values()) sp.destroy();
      this.capsuleSprites.clear();
    });

    // Notify host that scene is ready so Start button enables
    this.onReady?.();
  }

  private bindKeys(): void {
    const kb = this.input.keyboard;
    if (!kb) return;

    const addKey = (event: string, fn: () => void) => {
      this.keyHandlers.push({ event, fn });
      kb.on(event, fn);
    };

    addKey('keydown-Q', () => this.handlePulseClick(0, -1));
    addKey('keydown-A', () => this.handlePulseClick(0, 1));
    addKey('keydown-W', () => this.handlePulseClick(1, -1));
    addKey('keydown-S', () => this.handlePulseClick(1, 1));
    addKey('keydown-E', () => this.handlePulseClick(2, -1));
    addKey('keydown-D', () => this.handlePulseClick(2, 1));
    addKey('keydown-ONE', () => this.handleClampClick(0));
    addKey('keydown-TWO', () => this.handleClampClick(1));
    addKey('keydown-THREE', () => this.handleClampClick(2));
    addKey('keydown-SPACE', () => this.handleRhythmTap());
    addKey('keydown-M', () => {
      const muted = this.audio.toggleMute();
      this.muteText.setText(muted ? 'MUTE' : 'SFX');
    });
  }

  private handlePulseClick(loopIndex: number, dir: -1 | 1): void {
    if (this.sim.screen !== 'playing') return;
    this.sim.emitPulse(loopIndex, dir);
  }

  private handleClampClick(loopIndex: number): void {
    if (this.sim.screen !== 'playing') return;
    this.sim.toggleClamp(loopIndex);
  }

  private handleRhythmTap(): RhythmFeedback {
    if (this.sim.screen !== 'playing') return 'none';
    return this.sim.tapRhythm();
  }

  private spawnFloatingNote(x: number, y: number, label: string, colorHex: number): void {
    const css = '#' + colorHex.toString(16).padStart(6, '0');
    const txt = this.add
      .text(x, y, label, {
        fontFamily: 'SpaceMono, monospace',
        fontSize: this.layout?.compact ? '12px' : '14px',
        color: css,
        stroke: '#fffcf7',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(18);
    this.floatingNotes.push({ text: txt, vy: -34, life: 0.75, maxLife: 0.75 });
  }

  private computeLayout(w: number, h: number): BoardLayout {
    const compact = h < 500 || w < 720;
    const padX = Math.max(12, Math.min(24, w * 0.02));
    const padTop = compact ? 8 : 14;
    const topBarH = compact ? 48 : 66;
    const bottomBarH = compact ? 58 : 88;
    const gap = compact ? 10 : 18;

    // Leave safe top-left room on touch devices for host Play menu
    const safeLeft = this.isCoarsePointer ? Math.max(padX, 54) : padX;
    const muteSize = 44;
    const muteCenter = { x: w - padX - muteSize * 0.5, y: padTop + topBarH * 0.5 };

    const usableTopW = w - safeLeft - padX - muteSize - 10;
    const stabW = Math.max(115, Math.min(240, usableTopW * 0.28));
    const scoreW = Math.max(90, Math.min(165, usableTopW * 0.2));
    const eventW = Math.max(160, usableTopW - stabW - scoreW - 20);

    const stabilityRect = {
      x: safeLeft,
      y: padTop,
      w: stabW,
      h: topBarH,
    };

    const eventRect = {
      x: stabilityRect.x + stabilityRect.w + 10,
      y: padTop,
      w: eventW,
      h: topBarH,
    };

    const scoreRect = {
      x: eventRect.x + eventRect.w + 10,
      y: padTop,
      w: scoreW,
      h: topBarH,
    };

    // 3 Endocrine Loop Columns in the middle playfield
    const boardTop = padTop + topBarH + (compact ? 8 : 14);
    const boardBottom = h - bottomBarH - (compact ? 6 : 12);
    const boardH = Math.max(180, boardBottom - boardTop);
    const colW = (w - padX * 2 - gap * 2) / 3;

    const loops: LoopLayout[] = [];
    for (let i = 0; i < 3; i++) {
      const cx = padX + i * (colW + gap);
      const cy = boardTop;
      const innerPad = compact ? 8 : 14;

      const headerY = cy + (compact ? 18 : 26);
      const fulcrumY = cy + (compact ? 40 : 58);
      const gaugeX = cx + innerPad;
      const gaugeW = Math.max(80, colW - innerPad * 2);
      const gaugeH = compact ? 16 : 22;
      const gaugeY = cy + (compact ? 54 : 78);

      const btnH = Math.max(44, compact ? 44 : 54);
      const btnGap = compact ? 6 : 10;
      const btnW = Math.max(48, (colW - innerPad * 2 - btnGap) / 2);
      const btnY = cy + boardH - innerPad - btnH * 0.5;
      const downBtnX = cx + innerPad + btnW * 0.5;
      const upBtnX = cx + colW - innerPad - btnW * 0.5;

      const vesselTopY = gaugeY + gaugeH + (compact ? 4 : 8);
      const vesselBotY = btnY - btnH * 0.5 - (compact ? 4 : 8);
      const clampX = cx + colW * 0.5;
      const clampY = vesselTopY + (vesselBotY - vesselTopY) * 0.52;
      const clampRadius = compact ? 22 : 28;

      const waistOffset = Math.min(18, colW * 0.065);
      const leftVesselPts: [Vec2, Vec2, Vec2, Vec2] = [
        { x: downBtnX, y: vesselBotY },
        { x: downBtnX, y: clampY + 26 },
        { x: clampX - waistOffset, y: clampY - 4 },
        { x: gaugeX + gaugeW * 0.28, y: vesselTopY },
      ];

      const rightVesselPts: [Vec2, Vec2, Vec2, Vec2] = [
        { x: upBtnX, y: vesselBotY },
        { x: upBtnX, y: clampY + 26 },
        { x: clampX + waistOffset, y: clampY - 4 },
        { x: gaugeX + gaugeW * 0.72, y: vesselTopY },
      ];

      const centerVesselPts: [Vec2, Vec2, Vec2, Vec2] = [
        { x: clampX, y: vesselBotY + 4 },
        { x: clampX, y: clampY + 18 },
        { x: clampX, y: clampY - 18 },
        { x: clampX, y: vesselTopY },
      ];

      loops.push({
        x: cx,
        y: cy,
        w: colW,
        h: boardH,
        headerY,
        fulcrumY,
        gaugeX,
        gaugeY,
        gaugeW,
        gaugeH,
        clampX,
        clampY,
        clampRadius,
        btnY,
        btnW,
        btnH,
        downBtnX,
        upBtnX,
        leftVesselPts,
        rightVesselPts,
        centerVesselPts,
      });
    }

    const rhythmRadius = compact ? 17 : 22;
    const rhythmHitW = Math.min(390, Math.max(270, w - padX * 2));
    const rhythmHitH = Math.max(46, bottomBarH - (compact ? 8 : 16));
    const rhythmHitX = w * 0.5 - rhythmHitW * 0.5;
    const rhythmCenter = {
      x: rhythmHitX + rhythmRadius + (compact ? 20 : 28),
      y: h - bottomBarH * 0.5 - (compact ? 2 : 4),
    };
    const rhythmHitRect = {
      x: rhythmHitX,
      y: rhythmCenter.y - rhythmHitH * 0.5,
      w: rhythmHitW,
      h: rhythmHitH,
    };

    return {
      w,
      h,
      compact,
      topBarH,
      bottomBarH,
      stabilityRect,
      eventRect,
      scoreRect,
      muteCenter,
      rhythmCenter,
      rhythmRadius,
      rhythmHitRect,
      loops,
    };
  }

  private applyLayout(w: number, h: number): void {
    this.layout = this.computeLayout(w, h);
    const lay = this.layout;

    // Cover-scale background
    const bgTex = this.textures.get('lab_board').getSourceImage();
    const bgW = bgTex?.width || 2048;
    const bgH = bgTex?.height || 1024;
    const coverScale = Math.max(w / bgW, h / bgH);
    this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(coverScale);

    // Position top HUD elements
    const sr = lay.stabilityRect;
    this.stabilityTitleText
      .setPosition(sr.x + 10, sr.y + (lay.compact ? 13 : 18))
      .setFontSize(lay.compact ? '10px' : '11px');
    this.stabilityValText
      .setPosition(sr.x + sr.w - 10, sr.y + (lay.compact ? 13 : 18))
      .setFontSize(lay.compact ? '11px' : '13px');

    const er = lay.eventRect;
    this.eventTitleText
      .setPosition(er.x + er.w * 0.5, er.y + (lay.compact ? 15 : 22))
      .setFontSize(lay.compact ? '11px' : '14px');
    this.eventSubText
      .setPosition(er.x + er.w * 0.5, er.y + (lay.compact ? 32 : 44))
      .setFontSize(lay.compact ? '10px' : '12px')
      .setWordWrapWidth(er.w - 16);

    const scr = lay.scoreRect;
    this.shiftText
      .setPosition(scr.x + scr.w - 10, scr.y + (lay.compact ? 13 : 19))
      .setFontSize(lay.compact ? '10px' : '11px');
    this.scoreText
      .setPosition(scr.x + scr.w - 10, scr.y + (lay.compact ? 32 : 43))
      .setFontSize(lay.compact ? '14px' : '18px');

    this.muteText.setPosition(lay.muteCenter.x, lay.muteCenter.y);
    this.muteZone.setPosition(lay.muteCenter.x, lay.muteCenter.y).setSize(46, 46);

    // Position loop cards
    for (let i = 0; i < 3; i++) {
      const ll = lay.loops[i];
      const ref = this.loopRefs[i];
      const def = LOOP_DEFS[i];

      const iconSize = lay.compact ? 28 : 40;
      ref.glandSprite
        .setPosition(ll.x + (lay.compact ? 22 : 32), ll.headerY)
        .setScale(iconSize / 256);

      const titleX = ll.x + (lay.compact ? 40 : 58);
      ref.titleText
        .setPosition(titleX, ll.headerY)
        .setFontSize(lay.compact ? '13px' : '17px')
        .setText(lay.compact && ll.w < 210 ? def.title.replace('Blood ', '').replace(' Rate', '') : def.title);

      ref.valueText
        .setPosition(ll.x + ll.w - (lay.compact ? 10 : 14), ll.headerY)
        .setFontSize(lay.compact ? '11px' : '14px');

      const clampScale = (ll.clampRadius * 1.55) / 256;
      ref.clampSprite.setPosition(ll.clampX, ll.clampY).setScale(clampScale);
      ref.clampLabel
        .setPosition(ll.clampX, ll.clampY + ll.clampRadius + (lay.compact ? 8 : 11))
        .setFontSize(lay.compact ? '9px' : '11px');
      ref.clampZone
        .setPosition(ll.clampX, ll.clampY)
        .setSize(Math.max(52, ll.clampRadius * 2.2), Math.max(52, ll.clampRadius * 2.2));

      ref.downZone.setPosition(ll.downBtnX, ll.btnY).setSize(ll.btnW, ll.btnH);
      ref.upZone.setPosition(ll.upBtnX, ll.btnY).setSize(ll.btnW, ll.btnH);

      const btnFont = lay.compact ? '11px' : '13px';
      const subFont = lay.compact ? '9px' : '11px';
      const yOff = lay.compact ? 7 : 9;

      ref.downLabel
        .setPosition(ll.downBtnX, ll.btnY - yOff)
        .setFontSize(btnFont);
      ref.downSubLabel
        .setPosition(ll.downBtnX, ll.btnY + yOff + 2)
        .setFontSize(subFont);

      ref.upLabel
        .setPosition(ll.upBtnX, ll.btnY - yOff)
        .setFontSize(btnFont);
      ref.upSubLabel
        .setPosition(ll.upBtnX, ll.btnY + yOff + 2)
        .setFontSize(subFont);
    }

    // Position Rhythm Beat Ring widget
    const rhr = lay.rhythmHitRect;
    this.rhythmZone
      .setPosition(rhr.x + rhr.w * 0.5, rhr.y + rhr.h * 0.5)
      .setSize(rhr.w, rhr.h);

    const textStartX = lay.rhythmCenter.x + lay.rhythmRadius + (lay.compact ? 18 : 24);
    this.rhythmLabelText
      .setOrigin(0, 0.5)
      .setPosition(textStartX, lay.rhythmCenter.y - (lay.compact ? 8 : 10))
      .setFontSize(lay.compact ? '11px' : '13px');
    this.rhythmStreakText
      .setOrigin(0, 0.5)
      .setPosition(textStartX, lay.rhythmCenter.y + (lay.compact ? 9 : 11))
      .setFontSize(lay.compact ? '10px' : '11px');
    this.rhythmFeedbackText
      .setPosition(lay.w * 0.5, rhr.y - 12)
      .setFontSize(lay.compact ? '11px' : '13px');
  }

  public update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.sim.step(dt);
    this.pollGamepad();

    if (this.screenShakeTimer > 0) {
      this.screenShakeTimer = Math.max(0, this.screenShakeTimer - dt);
    }
    this.rhythmPulseScale += (1 - this.rhythmPulseScale) * Math.min(1, dt * 10);

    for (const ref of this.loopRefs) {
      ref.downPressAnim = Math.max(0, ref.downPressAnim - dt * 5);
      ref.upPressAnim = Math.max(0, ref.upPressAnim - dt * 5);
      ref.clampPressAnim = Math.max(0, ref.clampPressAnim - dt * 5);
    }

    // Update floating feedback notes
    for (let i = this.floatingNotes.length - 1; i >= 0; i--) {
      const fn = this.floatingNotes[i];
      fn.life -= dt;
      fn.text.y += fn.vy * dt;
      fn.text.setAlpha(Math.max(0, fn.life / fn.maxLife));
      if (fn.life <= 0) {
        fn.text.destroy();
        this.floatingNotes.splice(i, 1);
      }
    }

    this.renderBoard();
    this.syncCapsuleSprites();
  }

  private pollGamepad(): void {
    if (this.sim.screen !== 'playing' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const pad = pads?.[0];
    if (!pad) return;

    const pressed = (idx: number) => Boolean(pad.buttons[idx]?.pressed);
    const justPressed = (idx: number) => pressed(idx) && !this.prevGamepadButtons[idx];

    if (justPressed(0)) this.handleRhythmTap(); // A / Cross -> Rhythm Sync
    if (justPressed(4)) this.handlePulseClick(0, -1); // LB
    if (justPressed(5)) this.handlePulseClick(0, 1); // RB
    if (justPressed(14)) this.handlePulseClick(1, -1); // D-Left
    if (justPressed(15)) this.handlePulseClick(1, 1); // D-Right
    if (justPressed(12)) this.handlePulseClick(2, 1); // D-Up
    if (justPressed(13)) this.handlePulseClick(2, -1); // D-Down
    if (justPressed(1)) this.handleClampClick(0); // B
    if (justPressed(2)) this.handleClampClick(1); // X
    if (justPressed(3)) this.handleClampClick(2); // Y

    this.prevGamepadButtons = pad.buttons.map((b) => b.pressed);
  }

  private renderBoard(): void {
    const g = this.boardGfx;
    const fx = this.fxGfx;
    g.clear();
    fx.clear();

    const lay = this.layout;
    const shakeX =
      this.screenShakeTimer > 0
        ? Math.sin(this.sim.elapsed * 55) * 4 * this.screenShakeTimer
        : 0;

    // 1. Top HUD Cards
    this.drawTopHud(g);

    // 2. Draw Domino Cascade arcs between loops when active
    this.drawDominoArcs(fx);

    // 3. Draw each of the 3 Endocrine Loop Cards
    for (let i = 0; i < 3; i++) {
      this.drawLoopCard(g, fx, i, shakeX);
    }

    // 4. Draw Rhythm Beat Ring widget at bottom
    this.drawRhythmWidget(g, fx);
  }

  private drawTopHud(g: Phaser.GameObjects.Graphics): void {
    const lay = this.layout;

    // Stability card
    const sr = lay.stabilityRect;
    g.fillStyle(PALETTE.cardFill, 0.94);
    g.fillRoundedRect(sr.x, sr.y, sr.w, sr.h, 14);
    g.lineStyle(1.8, PALETTE.cardBorder, 0.85);
    g.strokeRoundedRect(sr.x, sr.y, sr.w, sr.h, 14);

    const barX = sr.x + 10;
    const barY = sr.y + sr.h - (lay.compact ? 17 : 22);
    const barW = sr.w - 20;
    const barH = lay.compact ? 10 : 12;
    const stabRatio = Math.max(0, Math.min(1, this.sim.stability / 100));
    const stabColor =
      this.sim.stability > 55
        ? PALETTE.safeMint
        : this.sim.stability > 28
        ? PALETTE.cautionAmber
        : PALETTE.dangerCoral;

    g.fillStyle(0xe8e2d8, 1);
    g.fillRoundedRect(barX, barY, barW, barH, barH * 0.5);
    if (stabRatio > 0.01) {
      g.fillStyle(stabColor, 1);
      g.fillRoundedRect(barX, barY, Math.max(barH, barW * stabRatio), barH, barH * 0.5);
    }
    this.stabilityValText.setText(`${Math.round(this.sim.stability)}%`);

    // Event Banner card
    const er = lay.eventRect;
    const evt = this.sim.activeEvent;
    const evtBg = evt ? (evt.phase === 'crash' ? 0xe8eefc : 0xfff0ec) : PALETTE.cardFill;
    const evtBorder = evt ? evt.accentHex : PALETTE.cardBorder;
    g.fillStyle(evtBg, 0.95);
    g.fillRoundedRect(er.x, er.y, er.w, er.h, 14);
    g.lineStyle(evt ? 2.4 : 1.8, evtBorder, evt ? 0.95 : 0.85);
    g.strokeRoundedRect(er.x, er.y, er.w, er.h, 14);

    if (evt) {
      const rem = Math.max(0, 1 - evt.elapsed / evt.duration);
      g.fillStyle(evt.accentHex, 0.25);
      g.fillRoundedRect(er.x + 8, er.y + er.h - 7, (er.w - 16) * rem, 4, 2);
      this.eventTitleText.setText(evt.title).setColor(evt.accentCss);
      this.eventSubText.setText(evt.subtitle).setColor(PALETTE.inkHex);
    } else {
      this.eventTitleText
        .setText(`HOMEOSTASIS STEADY • SHIFT ${this.sim.shift}`)
        .setColor('#2c775f');
      this.eventSubText
        .setText('Keep Glucose, Calcium & Metabolism inside the green rails')
        .setColor(PALETTE.inkSoftHex);
    }

    // Score & Shift card
    const scr = lay.scoreRect;
    g.fillStyle(PALETTE.cardFill, 0.94);
    g.fillRoundedRect(scr.x, scr.y, scr.w, scr.h, 14);
    g.lineStyle(1.8, PALETTE.cardBorder, 0.85);
    g.strokeRoundedRect(scr.x, scr.y, scr.w, scr.h, 14);

    this.shiftText.setText(`SHIFT ${this.sim.shift}`);
    this.scoreText.setText(`${Math.floor(this.sim.score)}`);

    // Mute button
    const mc = lay.muteCenter;
    g.fillStyle(this.audio.isMuted() ? PALETTE.dangerCoralLight : PALETTE.cardFill, 0.95);
    g.fillRoundedRect(mc.x - 22, mc.y - 22, 44, 44, 12);
    g.lineStyle(1.8, this.audio.isMuted() ? PALETTE.dangerCoral : PALETTE.cardBorder, 0.9);
    g.strokeRoundedRect(mc.x - 22, mc.y - 22, 44, 44, 12);
  }

  private drawDominoArcs(fx: Phaser.GameObjects.Graphics): void {
    const lay = this.layout;
    const gLoop = this.sim.loops[0];
    const mLoop = this.sim.loops[2];
    const cLoop = this.sim.loops[1];
    if (!gLoop || !mLoop || !cLoop) return;

    const pulse = 0.45 + 0.45 * Math.sin(this.sim.elapsed * 9);
    if (mLoop.dominoPush !== 0 || gLoop.dominoPush !== 0) {
      const y = lay.loops[0].gaugeY + lay.loops[0].gaugeH * 0.5;
      const x1 = lay.loops[0].x + lay.loops[0].w - 6;
      const x2 = lay.loops[2].x + 6;
      fx.lineStyle(3, PALETTE.dangerCoral, pulse * 0.75);
      fx.beginPath();
      fx.moveTo(x1, y - 16);
      fx.lineTo(x2, y - 16);
      fx.strokePath();
    }
  }

  private drawLoopCard(
    g: Phaser.GameObjects.Graphics,
    fx: Phaser.GameObjects.Graphics,
    i: number,
    shakeX: number
  ): void {
    const ll = this.layout.loops[i];
    const loop = this.sim.loops[i];
    const def = LOOP_DEFS[i];
    const ref = this.loopRefs[i];

    const jitterX = loop.zone === 'danger' ? Math.sin(this.sim.elapsed * 42 + i) * 2.5 : 0;
    const ox = shakeX + jitterX;

    // Card background
    const borderCol =
      loop.zone === 'danger'
        ? PALETTE.dangerCoral
        : loop.zone === 'caution'
        ? PALETTE.cautionAmber
        : PALETTE.cardBorder;
    g.fillStyle(PALETTE.cardFill, 0.93);
    g.fillRoundedRect(ll.x + ox, ll.y, ll.w, ll.h, 20);
    g.lineStyle(loop.zone === 'danger' ? 3 : 2, borderCol, 0.95);
    g.strokeRoundedRect(ll.x + ox, ll.y, ll.w, ll.h, 20);

    // Subtle pastel header tint band
    g.fillStyle(def.softBgHex, 0.85);
    g.fillRoundedRect(ll.x + ox + 4, ll.y + 4, ll.w - 8, this.layout.compact ? 30 : 42, 16);

    // Live physiological display readout
    const physVal =
      def.minDisplay + (loop.value / 100) * (def.maxDisplay - def.minDisplay);
    const formatted =
      def.id === 'calcium' ? `${physVal.toFixed(1)} ${def.unit}` : `${Math.round(physVal)} ${def.unit}`;
    ref.valueText
      .setText(formatted)
      .setColor(
        loop.zone === 'danger'
          ? '#c4453d'
          : loop.zone === 'caution'
          ? '#b87a24'
          : '#26785e'
      );

    // Tilting Balance Scale Fulcrum Beam above gauge
    const fxCenter = ll.gaugeX + ll.gaugeW * 0.5 + ox;
    const fy = ll.fulcrumY;
    const beamHalf = Math.min(ll.gaugeW * 0.34, 68);
    const tiltRad = ((loop.value - 50) / 50) * 0.24;
    const dx = Math.cos(tiltRad) * beamHalf;
    const dy = Math.sin(tiltRad) * beamHalf;

    // Fulcrum triangle
    g.fillStyle(def.accentHex, 0.85);
    g.fillTriangle(fxCenter, fy + 1, fxCenter - 6, fy + 9, fxCenter + 6, fy + 9);
    // Fulcrum beam
    g.lineStyle(3.5, PALETTE.ink, 0.72);
    g.beginPath();
    g.moveTo(fxCenter - dx, fy - dy);
    g.lineTo(fxCenter + dx, fy + dy);
    g.strokePath();
    // Beam end pans
    g.fillStyle(def.downHormone.colorHex, 0.95);
    g.fillCircle(fxCenter - dx, fy - dy, 4.5);
    g.fillStyle(def.upHormone.colorHex, 0.95);
    g.fillCircle(fxCenter + dx, fy + dy, 4.5);

    // Dual-Gauge Hormone Feedback Meter
    const gx = ll.gaugeX + ox;
    const gy = ll.gaugeY;
    const gw = ll.gaugeW;
    const gh = ll.gaugeH;
    const r = gh * 0.5;

    // Full track base (coral danger extremes)
    g.fillStyle(PALETTE.dangerCoralLight, 1);
    g.fillRoundedRect(gx, gy, gw, gh, r);

    // Caution amber region (20..80)
    g.fillStyle(PALETTE.cautionAmberLight, 1);
    g.fillRect(
      gx + gw * (DANGER_MIN / 100),
      gy + 1,
      gw * ((DANGER_MAX - DANGER_MIN) / 100),
      gh - 2
    );

    // Safe homeostatic green/mint rail (35..65)
    const safeX = gx + gw * (SAFE_MIN / 100);
    const safeW = gw * ((SAFE_MAX - SAFE_MIN) / 100);
    g.fillStyle(PALETTE.safeMintLight, 1);
    g.fillRect(safeX, gy + 1, safeW, gh - 2);
    g.lineStyle(2.2, PALETTE.safeMint, 0.95);
    g.strokeRect(safeX, gy + 1, safeW, gh - 2);

    // Center equilibrium tick
    g.lineStyle(1.5, PALETTE.safeMint, 0.75);
    g.beginPath();
    g.moveTo(gx + gw * 0.5, gy + 2);
    g.lineTo(gx + gw * 0.5, gy + gh - 2);
    g.strokePath();

    // Outer rounded gauge frame
    g.lineStyle(1.8, PALETTE.ink, 0.28);
    g.strokeRoundedRect(gx, gy, gw, gh, r);

    // Arrival flash halo
    if (loop.arrivalFlash > 0.02) {
      fx.lineStyle(4 * loop.arrivalFlash, loop.arrivalColor, loop.arrivalFlash * 0.75);
      fx.strokeRoundedRect(
        gx - 3 * (1 - loop.arrivalFlash),
        gy - 3 * (1 - loop.arrivalFlash),
        gw + 6 * (1 - loop.arrivalFlash),
        gh + 6 * (1 - loop.arrivalFlash),
        r + 2
      );
    }

    // Current level indicator pill
    const needleX = gx + Math.max(6, Math.min(gw - 6, (loop.value / 100) * gw));
    const pillCol =
      loop.zone === 'danger'
        ? PALETTE.dangerCoral
        : loop.zone === 'caution'
        ? PALETTE.cautionAmber
        : PALETTE.safeMint;
    g.fillStyle(pillCol, 1);
    g.fillRoundedRect(needleX - 6, gy - 3, 12, gh + 6, 6);
    g.lineStyle(2, 0xffffff, 1);
    g.strokeRoundedRect(needleX - 6, gy - 3, 12, gh + 6, 6);

    // Curved Bloodstream Vessels ("Slow-Mail" Pathways)
    const vesselWidth = loop.clampActive ? 7 : 12;
    this.drawCurvedVessel(g, ll.leftVesselPts, def.downHormone.colorHex, vesselWidth, loop.clampActive, ox);
    this.drawCurvedVessel(g, ll.rightVesselPts, def.upHormone.colorHex, vesselWidth, loop.clampActive, ox);

    // Subtle center disturbance pathway
    this.drawCurvedVessel(g, ll.centerVesselPts, PALETTE.vesselStroke, loop.clampActive ? 4 : 6, loop.clampActive, ox, 0.32);

    // Vessel Clamp Valve Ring & Status
    const clampScaleBase = (ll.clampRadius * 1.55) / 256;
    const clampBounce = 1 + ref.clampPressAnim * 0.14;
    ref.clampSprite
      .setPosition(ll.clampX + ox, ll.clampY)
      .setScale(clampScaleBase * clampBounce)
      .setAngle(loop.clampActive ? 14 : 0)
      .setTint(loop.clampLockout > 0 ? 0xbdb7ad : loop.clampActive ? 0xffcfc7 : 0xffffff);

    // Clamp backing halo + energy arc
    g.fillStyle(loop.clampActive ? PALETTE.dangerCoralLight : PALETTE.creamBg, 0.94);
    g.fillCircle(ll.clampX + ox, ll.clampY, ll.clampRadius);
    g.lineStyle(2.5, loop.clampActive ? PALETTE.clampActive : PALETTE.cardBorder, 0.9);
    g.strokeCircle(ll.clampX + ox, ll.clampY, ll.clampRadius);

    // Charge arc around clamp
    const startAngle = -Math.PI * 0.5;
    const endAngle = startAngle + Math.PI * 2 * loop.clampEnergy;
    fx.lineStyle(
      3.5,
      loop.clampLockout > 0
        ? PALETTE.dangerCoral
        : loop.clampActive
        ? PALETTE.clampActive
        : PALETTE.safeMint,
      0.95
    );
    fx.beginPath();
    fx.arc(ll.clampX + ox, ll.clampY, ll.clampRadius + 2, startAngle, endAngle, false);
    fx.strokePath();

    const clampTxt =
      loop.clampLockout > 0
        ? 'COOLING'
        : loop.clampActive
        ? 'PINCHED'
        : this.isCoarsePointer
        ? 'CLAMP'
        : `[${def.clampKeyHint}] CLAMP`;
    ref.clampLabel
      .setText(clampTxt)
      .setPosition(ll.clampX + ox, ll.clampY + ll.clampRadius + (this.layout.compact ? 9 : 12))
      .setColor(loop.clampActive ? '#c4453d' : PALETTE.inkSoftHex);

    // Opposing Hormone Emitter Buttons
    this.drawHormoneButton(
      g,
      ll.downBtnX + ox,
      ll.btnY,
      ll.btnW,
      ll.btnH,
      def.downHormone.colorHex,
      loop.cooldownDown / 0.28,
      ref.downPressAnim
    );
    this.drawHormoneButton(
      g,
      ll.upBtnX + ox,
      ll.btnY,
      ll.btnW,
      ll.btnH,
      def.upHormone.colorHex,
      loop.cooldownUp / 0.28,
      ref.upPressAnim
    );
  }

  private drawCurvedVessel(
    g: Phaser.GameObjects.Graphics,
    pts: [Vec2, Vec2, Vec2, Vec2],
    tintHex: number,
    width: number,
    clamped: boolean,
    ox: number,
    alpha = 0.45
  ): void {
    const steps = 18;
    // Outer translucent vessel wall
    g.lineStyle(width + 4, PALETTE.vesselBg, 0.9);
    g.beginPath();
    for (let s = 0; s <= steps; s++) {
      const p = cubicBezier(pts[0], pts[1], pts[2], pts[3], s / steps);
      if (s === 0) g.moveTo(p.x + ox, p.y);
      else g.lineTo(p.x + ox, p.y);
    }
    g.strokePath();

    // Inner tinted plasma channel
    g.lineStyle(width, tintHex, alpha);
    g.beginPath();
    for (let s = 0; s <= steps; s++) {
      const p = cubicBezier(pts[0], pts[1], pts[2], pts[3], s / steps);
      if (s === 0) g.moveTo(p.x + ox, p.y);
      else g.lineTo(p.x + ox, p.y);
    }
    g.strokePath();

    // Soft animated flow bubbles
    const flowSpeed = clamped ? 0.16 : 0.48;
    for (let b = 0; b < 3; b++) {
      const t = (this.sim.elapsed * flowSpeed + b / 3) % 1;
      const p = cubicBezier(pts[0], pts[1], pts[2], pts[3], t);
      g.fillStyle(0xffffff, 0.55);
      g.fillCircle(p.x + ox, p.y, Math.max(2, width * 0.22));
    }
  }

  private drawHormoneButton(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    w: number,
    h: number,
    colorHex: number,
    cooldownRatio: number,
    pressAnim: number
  ): void {
    const yOff = pressAnim * 3;
    const x = cx - w * 0.5;
    const y = cy - h * 0.5 + yOff;
    const rad = 14;

    // Tactile drop shadow
    g.fillStyle(PALETTE.ink, 0.16);
    g.fillRoundedRect(x, y + 4 - yOff * 0.6, w, h, rad);

    // Button body
    g.fillStyle(colorHex, cooldownRatio > 0.05 ? 0.72 : 1);
    g.fillRoundedRect(x, y, w, h, rad);

    // Top highlight sheen
    g.fillStyle(0xffffff, 0.22);
    g.fillRoundedRect(x + 4, y + 3, w - 8, h * 0.36, rad * 0.6);

    // Crisp outline
    g.lineStyle(2, PALETTE.ink, 0.22);
    g.strokeRoundedRect(x, y, w, h, rad);
  }

  private drawRhythmWidget(
    g: Phaser.GameObjects.Graphics,
    fx: Phaser.GameObjects.Graphics
  ): void {
    const lay = this.layout;
    const rhr = lay.rhythmHitRect;
    const rc = lay.rhythmCenter;
    const rad = lay.rhythmRadius;

    // Backing pill container
    g.fillStyle(PALETTE.cardFill, 0.95);
    g.fillRoundedRect(rhr.x, rhr.y, rhr.w, rhr.h, rhr.h * 0.5);
    g.lineStyle(2, PALETTE.rhythmLavender, 0.6);
    g.strokeRoundedRect(rhr.x, rhr.y, rhr.w, rhr.h, rhr.h * 0.5);

    // Target sweet-spot ring
    const distToPeak = Math.min(this.sim.beatPhase, 1 - this.sim.beatPhase);
    const inSweetSpot = distToPeak <= 0.18;

    g.fillStyle(inSweetSpot ? PALETTE.safeMintLight : 0xf2eefc, 1);
    g.fillCircle(rc.x, rc.y, rad * this.rhythmPulseScale);
    g.lineStyle(3, inSweetSpot ? PALETTE.safeMint : PALETTE.rhythmLavender, 0.95);
    g.strokeCircle(rc.x, rc.y, rad * this.rhythmPulseScale);

    // Inner heartbeat dot
    g.fillStyle(inSweetSpot ? PALETTE.safeMint : PALETTE.rhythmLavender, 0.9);
    g.fillCircle(rc.x, rc.y, (inSweetSpot ? 7 : 5) * this.rhythmPulseScale);

    // Shrinking approaching beat ring (progress 0..1 -> shrinks from 1.9*rad down to 1.0*rad)
    const approachRadius = rad * (1.0 + (1 - this.sim.beatPhase) * 0.95);
    const approachAlpha = Math.min(0.95, 0.25 + this.sim.beatPhase * 0.75);
    fx.lineStyle(
      inSweetSpot ? 3.5 : 2.2,
      this.sim.activeEvent?.type === 'adrenaline_spike'
        ? PALETTE.adrenalineRed
        : PALETTE.rhythmMint,
      approachAlpha
    );
    fx.strokeCircle(rc.x, rc.y, approachRadius);

    // Update rhythm labels
    this.rhythmStreakText.setText(
      this.sim.rhythmStreak > 0
        ? `SYNC STREAK x${this.sim.rhythmStreak} • +CALM`
        : 'TAP RING ON BEAT TO CALM LOOPS'
    );

    if (this.sim.rhythmFeedbackTimer > 0 && this.sim.lastRhythmFeedback !== 'none') {
      const txt =
        this.sim.lastRhythmFeedback === 'perfect'
          ? 'PERFECT SYNC!'
          : this.sim.lastRhythmFeedback === 'good'
          ? 'GOOD SYNC'
          : 'TRY ON THE MINT RING';
      const col =
        this.sim.lastRhythmFeedback === 'miss' ? '#c9534b' : '#238262';
      this.rhythmFeedbackText.setText(txt).setColor(col).setAlpha(1);
    } else {
      this.rhythmFeedbackText.setAlpha(0);
    }
  }

  private syncCapsuleSprites(): void {
    const activeIds = new Set<number>();

    for (const c of this.sim.capsules) {
      activeIds.add(c.id);
      let sp = this.capsuleSprites.get(c.id);
      if (!sp) {
        sp = this.add
          .image(0, 0, 'capsule_letter')
          .setOrigin(0.5, 0.5)
          .setDepth(10);
        this.capsuleSprites.set(c.id, sp);
      }

      const ll = this.layout.loops[c.loopIndex];
      const pts =
        c.direction < 0
          ? ll.leftVesselPts
          : c.direction > 0
          ? ll.rightVesselPts
          : ll.centerVesselPts;

      const pos = cubicBezier(pts[0], pts[1], pts[2], pts[3], c.progress);
      const tan = cubicBezierTangent(pts[0], pts[1], pts[2], pts[3], c.progress);
      const gentleTilt = Math.max(-0.28, Math.min(0.28, tan.x / Math.max(80, Math.abs(tan.y))));

      const targetPx = this.layout.compact ? 28 : 36;
      const pulseScale = 1 + Math.sin(c.progress * Math.PI) * 0.14;
      sp.setPosition(pos.x, pos.y)
        .setRotation(gentleTilt)
        .setScale((targetPx / 256) * pulseScale)
        .setTint(c.colorHex);
    }

    // Remove delivered capsules
    for (const [id, sp] of this.capsuleSprites.entries()) {
      if (!activeIds.has(id)) {
        sp.destroy();
        this.capsuleSprites.delete(id);
      }
    }
  }
}
