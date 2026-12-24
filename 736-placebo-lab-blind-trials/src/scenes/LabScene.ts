import Phaser from 'phaser';
import type { TrialEngine } from '../simulation/TrialEngine';
import type { EngineSnapshot } from '../types';

interface DoseParticle {
  t: number;
  speed: number;
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  color: number;
}

export class LabScene extends Phaser.Scene {
  private engine!: TrialEngine;
  private snapshot!: EngineSnapshot;

  private bg!: Phaser.GameObjects.Image;
  private tracesGfx!: Phaser.GameObjects.Graphics;
  private metersGfx!: Phaser.GameObjects.Graphics;

  private vialLeft!: Phaser.GameObjects.Image;
  private vialRight!: Phaser.GameObjects.Image;
  private vialLeftLabel!: Phaser.GameObjects.Text;
  private vialRightLabel!: Phaser.GameObjects.Text;
  private vialTitleText!: Phaser.GameObjects.Text;

  private brainSprite!: Phaser.GameObjects.Image;
  private brainLabel!: Phaser.GameObjects.Text;
  private brainValueText!: Phaser.GameObjects.Text;

  private podSprites: Phaser.GameObjects.Image[] = [];
  private podLabels: Phaser.GameObjects.Text[] = [];
  private rowAlphaLabel!: Phaser.GameObjects.Text;
  private rowBetaLabel!: Phaser.GameObjects.Text;

  private particles: DoseParticle[] = [];
  private animTime = 0;
  private pulseFlash = 0;
  private doseSpawnAccum = 0;

  private onResizeBound!: (gameSize: Phaser.Structs.Size) => void;
  private onEngineChangeBound!: (snap: EngineSnapshot) => void;
  private onEnginePulseBound!: (kind: 'seal' | 'dose' | 'event_ok' | 'unblind', podId?: number) => void;

  constructor(engine: TrialEngine) {
    super({ key: 'LabScene' });
    this.engine = engine;
  }

  init(): void {
    this.snapshot = this.engine.getSnapshot();
    this.particles = [];
    this.animTime = 0;
    this.pulseFlash = 0;
    this.doseSpawnAccum = 0;
  }

  preload(): void {
    this.load.image('lab_bench', 'assets/backgrounds/lab_bench.png');
    this.load.image('vial_active', 'assets/sprites/vial_active.png');
    this.load.image('vial_placebo', 'assets/sprites/vial_placebo.png');
    this.load.image('vial_blinded', 'assets/sprites/vial_blinded.png');
    this.load.image('brain_meter', 'assets/sprites/brain_meter.png');
    this.load.image('patient_pod', 'assets/sprites/patient_pod.png');
  }

  create(): void {
    this.bg = this.add.image(0, 0, 'lab_bench').setOrigin(0.5, 0.5).setDepth(0);
    this.tracesGfx = this.add.graphics().setDepth(2);
    this.metersGfx = this.add.graphics().setDepth(6);

    // Twin Comparison Vials
    this.vialLeft = this.add.image(0, 0, 'vial_active').setDepth(4).setInteractive({ useHandCursor: true });
    this.vialRight = this.add.image(0, 0, 'vial_placebo').setDepth(4).setInteractive({ useHandCursor: true });

    const onVialTap = () => {
      if (this.snapshot.phase === 'setup' && !this.snapshot.isSealed) {
        this.engine.sealAndRandomize();
      }
    };
    this.vialLeft.on('pointerdown', onVialTap);
    this.vialRight.on('pointerdown', onVialTap);

    this.vialTitleText = this.add
      .text(0, 0, 'TWIN COMPARISON VIALS', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#94a3b8',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(7);

    this.vialLeftLabel = this.add
      .text(0, 0, 'ACTIVE', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#2dd4bf',
        backgroundColor: 'rgba(11,19,34,0.8)',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(7);

    this.vialRightLabel = this.add
      .text(0, 0, 'PLACEBO', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#c4b5fd',
        backgroundColor: 'rgba(11,19,34,0.8)',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5)
      .setDepth(7);

    // Neural Endorphin Brain Monitor
    this.brainSprite = this.add.image(0, 0, 'brain_meter').setDepth(5);
    this.brainLabel = this.add
      .text(0, 0, 'NEURAL ENDORPHINS', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '11px',
        color: '#c4b5fd',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(7);

    this.brainValueText = this.add
      .text(0, 0, '12%', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '15px',
        color: '#f8fafc',
        fontStyle: 'bold',
        backgroundColor: 'rgba(15,23,42,0.85)',
        padding: { x: 8, y: 3 },
      })
      .setOrigin(0.5)
      .setDepth(7);

    // 8 Top-Down Patient Pods
    this.podSprites = [];
    this.podLabels = [];
    for (let i = 0; i < 8; i++) {
      const pod = this.add.image(0, 0, 'patient_pod').setDepth(4).setInteractive({ useHandCursor: true });
      const idx = i;
      pod.on('pointerdown', () => {
        if (this.snapshot.phase === 'running' && this.snapshot.activeEvent) {
          this.engine.resolveEvent(idx);
        }
      });
      this.podSprites.push(pod);

      const lbl = this.add
        .text(0, 0, `P${i + 1}`, {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '11px',
          color: '#e2e8f0',
          backgroundColor: 'rgba(11,19,34,0.75)',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5)
        .setDepth(7);
      this.podLabels.push(lbl);
    }

    this.rowAlphaLabel = this.add
      .text(0, 0, 'COHORT α', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#38bdf8',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5)
      .setDepth(7);

    this.rowBetaLabel = this.add
      .text(0, 0, 'COHORT β', {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '12px',
        color: '#a78bfa',
        fontStyle: 'bold',
      })
      .setOrigin(0, 0.5)
      .setDepth(7);

    // Subscribe to engine & resize
    this.onEngineChangeBound = (snap: EngineSnapshot) => {
      this.snapshot = snap;
      this.syncVisualStates();
    };
    this.onEnginePulseBound = (kind) => {
      this.pulseFlash = 1.0;
      if (kind === 'seal' || kind === 'unblind') {
        this.tweens.add({
          targets: [this.vialLeft, this.vialRight],
          scaleY: '*=1.12',
          duration: 130,
          yoyo: true,
          ease: 'Sine.easeOut',
        });
      }
    };
    this.engine.on('change', this.onEngineChangeBound);
    this.engine.on('pulse', this.onEnginePulseBound);

    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.layout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.onResizeBound);
      this.engine.off('change', this.onEngineChangeBound);
      this.engine.off('pulse', this.onEnginePulseBound);
    });

    this.layout(this.scale.width, this.scale.height);
    this.syncVisualStates();
  }

  private layout(w: number, h: number): void {
    const safeW = Math.max(320, w);
    const safeH = Math.max(260, h);

    // Cover-scale background
    const bgScale = Math.max(safeW / 2048, safeH / 1024);
    this.bg.setPosition(safeW / 2, safeH / 2).setScale(bgScale);

    // Compute usable playfield center (leaving room for top bar + event lane + bottom dock)
    const compactH = safeH < 480;
    const topPad = compactH ? 76 : 138;
    const bottomPad = compactH ? 72 : 96;
    const usableH = Math.max(140, safeH - topPad - bottomPad);
    const midY = topPad + usableH * 0.52;

    // Responsive scale factor
    const unit = Math.min(safeW / 1180, usableH / 460);
    const clampedUnit = Phaser.Math.Clamp(unit, 0.45, 1.15);

    // Left station: Twin Comparison Vials
    const vialsCenterX = safeW * 0.19;
    const vialGap = Math.max(46, 86 * clampedUnit);
    const vialScale = 0.62 * clampedUnit;

    this.vialLeft.setPosition(vialsCenterX - vialGap * 0.5, midY).setScale(vialScale);
    this.vialRight.setPosition(vialsCenterX + vialGap * 0.5, midY).setScale(vialScale);

    const vialHalfH = 128 * vialScale;
    this.vialTitleText.setPosition(vialsCenterX, midY - vialHalfH - 22 * clampedUnit);
    this.vialLeftLabel.setPosition(this.vialLeft.x, midY + vialHalfH + 16 * clampedUnit);
    this.vialRightLabel.setPosition(this.vialRight.x, midY + vialHalfH + 16 * clampedUnit);

    // Center-left station: Neural Endorphin Brain Monitor
    const brainX = safeW * 0.41;
    const brainScale = 0.52 * clampedUnit;
    this.brainSprite.setPosition(brainX, midY).setScale(brainScale);
    const brainHalfH = 128 * brainScale;
    this.brainLabel.setPosition(brainX, midY - brainHalfH - 18 * clampedUnit);
    this.brainValueText.setPosition(brainX, midY + brainHalfH + 18 * clampedUnit);

    // Right station: 2x4 Top-Down Patient Cohort Pods
    const cohortLeftX = safeW * 0.57;
    const cohortRightX = safeW * 0.91;
    const colSpacing = (cohortRightX - cohortLeftX) / 3;
    const rowOffset = Math.min(usableH * 0.27, 112 * clampedUnit);
    const podScale = 0.34 * clampedUnit;
    const podHalfH = 128 * podScale;

    this.rowAlphaLabel.setPosition(cohortLeftX - podHalfH, midY - rowOffset - podHalfH - 18 * clampedUnit);
    this.rowBetaLabel.setPosition(cohortLeftX - podHalfH, midY + rowOffset - podHalfH - 18 * clampedUnit);

    for (let i = 0; i < 8; i++) {
      const row = i < 4 ? 0 : 1;
      const col = i % 4;
      const px = cohortLeftX + col * colSpacing;
      const py = row === 0 ? midY - rowOffset : midY + rowOffset;
      this.podSprites[i].setPosition(px, py).setScale(podScale);
      this.podLabels[i].setPosition(px, py + podHalfH + 13 * clampedUnit);
    }
  }

  private syncVisualStates(): void {
    const s = this.snapshot;
    const showBlinded = s.isSealed && s.phase !== 'verdict' && s.phase !== 'feedback' && s.phase !== 'summary';

    if (showBlinded) {
      this.vialLeft.setTexture('vial_blinded');
      this.vialRight.setTexture('vial_blinded');
      this.vialLeftLabel.setText('CODE α').setColor('#38bdf8');
      this.vialRightLabel.setText('CODE β').setColor('#a78bfa');
    } else if (s.phase === 'verdict' || s.phase === 'feedback' || s.phase === 'summary') {
      this.vialLeft.setTexture(s.alphaIsActive ? 'vial_active' : 'vial_placebo');
      this.vialRight.setTexture(s.alphaIsActive ? 'vial_placebo' : 'vial_active');
      this.vialLeftLabel
        .setText(s.alphaIsActive ? 'α: ACTIVE' : 'α: PLACEBO')
        .setColor(s.alphaIsActive ? '#2dd4bf' : '#c4b5fd');
      this.vialRightLabel
        .setText(s.alphaIsActive ? 'β: PLACEBO' : 'β: ACTIVE')
        .setColor(s.alphaIsActive ? '#c4b5fd' : '#2dd4bf');
    } else {
      this.vialLeft.setTexture('vial_active');
      this.vialRight.setTexture('vial_placebo');
      this.vialLeftLabel.setText('ACTIVE').setColor('#2dd4bf');
      this.vialRightLabel.setText('PLACEBO').setColor('#c4b5fd');
    }

    const revealed = s.phase === 'verdict' || s.phase === 'feedback' || s.phase === 'summary';
    if (revealed) {
      this.rowAlphaLabel
        .setText(s.alphaIsActive ? 'COHORT α (ACTIVE DRUG)' : 'COHORT α (PLACEBO)')
        .setColor(s.alphaIsActive ? '#2dd4bf' : '#c4b5fd');
      this.rowBetaLabel
        .setText(s.alphaIsActive ? 'COHORT β (PLACEBO)' : 'COHORT β (ACTIVE DRUG)')
        .setColor(s.alphaIsActive ? '#c4b5fd' : '#2dd4bf');
    } else {
      this.rowAlphaLabel.setText('COHORT α (4 PATIENTS)').setColor('#38bdf8');
      this.rowBetaLabel.setText('COHORT β (4 PATIENTS)').setColor('#a78bfa');
    }

    this.brainValueText.setText(`${s.endorphinAverage}%`);
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.animTime += dt;
    this.pulseFlash = Math.max(0, this.pulseFlash - dt * 2.2);

    // Step simulation engine when running
    if (this.snapshot.phase === 'running' && !this.snapshot.paused) {
      this.engine.step(dt);
      this.doseSpawnAccum += dt;
      if (this.doseSpawnAccum >= 0.22) {
        this.doseSpawnAccum = 0;
        const targetIdx = Math.floor(Math.random() * 8);
        const pod = this.podSprites[targetIdx];
        const fromVial = targetIdx < 4 ? this.vialLeft : this.vialRight;
        this.particles.push({
          t: 0,
          speed: 1.45,
          fromX: fromVial.x,
          fromY: fromVial.y,
          toX: pod.x,
          toY: pod.y,
          color: targetIdx < 4 ? 0x38bdf8 : 0xa78bfa,
        });
      }
    }

    // Update dosing particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      this.particles[i].t += dt * this.particles[i].speed;
      if (this.particles[i].t >= 1) {
        this.particles.splice(i, 1);
      }
    }

    this.drawLabOverlay();
  }

  private drawLabOverlay(): void {
    const s = this.snapshot;
    this.tracesGfx.clear();
    this.metersGfx.clear();

    // 1. Subtle lab bench circuit traces linking vials -> brain -> pods
    const traceAlpha = s.phase === 'running' ? 0.36 : 0.18;
    this.tracesGfx.lineStyle(2, 0x38bdf8, traceAlpha);
    this.tracesGfx.lineBetween(this.vialLeft.x, this.vialLeft.y, this.brainSprite.x, this.brainSprite.y);
    this.tracesGfx.lineStyle(2, 0xa78bfa, traceAlpha);
    this.tracesGfx.lineBetween(this.vialRight.x, this.vialRight.y, this.brainSprite.x, this.brainSprite.y);

    for (let i = 0; i < this.podSprites.length; i++) {
      const pod = this.podSprites[i];
      const color = i < 4 ? 0x38bdf8 : 0xa78bfa;
      this.tracesGfx.lineStyle(1.5, color, traceAlpha * 0.85);
      this.tracesGfx.lineBetween(this.brainSprite.x, this.brainSprite.y, pod.x, pod.y);
    }

    // 2. Neural Endorphin pulsing halo around Brain Monitor
    const endorphinNorm = s.endorphinAverage / 100;
    const pulse = 0.5 + 0.5 * Math.sin(this.animTime * (2.5 + endorphinNorm * 4));
    const brainRadius = this.brainSprite.displayWidth * 0.54;
    this.metersGfx.lineStyle(3, 0xa78bfa, 0.25 + endorphinNorm * 0.55);
    this.metersGfx.strokeCircle(this.brainSprite.x, this.brainSprite.y, brainRadius + pulse * 8);
    this.metersGfx.lineStyle(2, 0x22d3ee, 0.18 + endorphinNorm * 0.4);
    this.metersGfx.strokeCircle(this.brainSprite.x, this.brainSprite.y, brainRadius * 1.16 + (1 - pulse) * 6);

    // 3. Per-pod live radial meters (Violet = Subjective Relief, Teal = Objective Biomarker)
    for (let i = 0; i < this.podSprites.length; i++) {
      const pod = this.podSprites[i];
      const p = s.patients[i];
      if (!p) continue;

      const rOuter = pod.displayWidth * 0.58;
      const rInner = pod.displayWidth * 0.48;
      const startAngle = -Math.PI / 2;

      // Track rings
      this.metersGfx.lineStyle(4, 0x0f172a, 0.75);
      this.metersGfx.strokeCircle(pod.x, pod.y, rOuter);

      // Subjective relief arc (Violet)
      if (p.subjectiveRelief > 1) {
        const endSubj = startAngle + (Math.PI * 2 * p.subjectiveRelief) / 100;
        this.metersGfx.lineStyle(4, 0xa78bfa, 0.95);
        this.metersGfx.beginPath();
        this.metersGfx.arc(pod.x, pod.y, rOuter, startAngle, endSubj, false);
        this.metersGfx.strokePath();
      }

      // Objective biomarker arc (Teal/Emerald)
      if (p.objectiveImprovement > 1) {
        const endObj = startAngle + (Math.PI * 2 * p.objectiveImprovement) / 100;
        this.metersGfx.lineStyle(3.5, 0x2dd4bf, 0.95);
        this.metersGfx.beginPath();
        this.metersGfx.arc(pod.x, pod.y, rInner, startAngle, endObj, false);
        this.metersGfx.strokePath();
      }

      // Event highlight ring on target pod
      if (p.highlighted && s.activeEvent) {
        const evColor =
          s.activeEvent.type === 'breakthrough'
            ? 0xc084fc
            : s.activeEvent.type === 'nocebo'
              ? 0xfb7185
              : 0xf59e0b;
        const alertPulse = 1 + 0.22 * Math.sin(this.animTime * 11);
        this.metersGfx.lineStyle(4, evColor, 0.95);
        this.metersGfx.strokeCircle(pod.x, pod.y, rOuter * 1.15 * alertPulse);
      }
    }

    // 4. Dosing droplets traveling from vials to pods
    for (const pt of this.particles) {
      const mx = (pt.fromX + pt.toX) * 0.5;
      const my = Math.min(pt.fromY, pt.toY) - 42;
      const u = 1 - pt.t;
      const x = u * u * pt.fromX + 2 * u * pt.t * mx + pt.t * pt.t * pt.toX;
      const y = u * u * pt.fromY + 2 * u * pt.t * my + pt.t * pt.t * pt.toY;
      this.metersGfx.fillStyle(pt.color, 0.95);
      this.metersGfx.fillCircle(x, y, 4.5);
      this.metersGfx.fillStyle(0xffffff, 0.7);
      this.metersGfx.fillCircle(x, y, 2);
    }

    // 5. Subtle flash on seal / unblind
    if (this.pulseFlash > 0.01) {
      this.metersGfx.lineStyle(3, 0x2dd4bf, this.pulseFlash * 0.7);
      this.metersGfx.strokeCircle(this.vialLeft.x, this.vialLeft.y, this.vialLeft.displayWidth * (0.9 + (1 - this.pulseFlash) * 0.4));
      this.metersGfx.strokeCircle(this.vialRight.x, this.vialRight.y, this.vialRight.displayWidth * (0.9 + (1 - this.pulseFlash) * 0.4));
    }
  }
}
