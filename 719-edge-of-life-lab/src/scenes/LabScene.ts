import Phaser from 'phaser';
import {
  buildRoundQueue,
  DIAGNOSTIC_TESTS,
  getAdjacentTray,
  getMutationHint,
  PIPETTE_UPGRADES,
  SPECIMENS,
} from '../data/specimens';
import { LabAudio } from '../audio';
import { LabUI } from '../ui/LabUI';
import {
  GameStateSnapshot,
  SaveData,
  ScreenState,
  SpecimenDef,
  TraitId,
  TrayId,
} from '../types';

interface FloatingMote {
  gfx: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  baseAlpha: number;
  phase: number;
}

export class LabScene extends Phaser.Scene {
  private audio!: LabAudio;
  private ui!: LabUI;
  private onSaveRequest!: (save: SaveData) => void;

  // Persistent progression
  private screen: ScreenState = 'title';
  private round = 1;
  private rp = 0;
  private score = 0;
  private totalSorted = 0;
  private discoveredIds = new Set<string>();
  private ownedPipettes = new Set<TraitId>();

  // Round & active specimen state
  private roundQueue: SpecimenDef[] = [];
  private specimenIndex = 0;
  private raresInRound = 0;
  private activeSpecimen: SpecimenDef | null = null;
  private revealedTraits = new Set<TraitId>();
  private disruptedTray: TrayId | null = null;
  private isTransitioning = false;
  private isDragging = false;
  private hoveredDragTray: TrayId | null = null;
  private autoTestEvents: Phaser.Time.TimerEvent[] = [];

  // Visual layers
  private bgImage!: Phaser.GameObjects.Image;
  private stageGfx!: Phaser.GameObjects.Graphics;
  private vfxGfx!: Phaser.GameObjects.Graphics;
  private motes: FloatingMote[] = [];
  private titleFloaters: Phaser.GameObjects.Image[] = [];

  private activeSprite: Phaser.GameObjects.Image | null = null;
  private nextPreviewSprite: Phaser.GameObjects.Image | null = null;
  private pipetteSprites = new Map<TraitId, Phaser.GameObjects.Image>();
  private mascotSprite!: Phaser.GameObjects.Image;
  private mascotHideEvent: Phaser.Time.TimerEvent | null = null;

  // Layout coordinates (updated on resize)
  private stageX = 640;
  private stageY = 340;
  private reticleRadius = 115;
  private simTime = 0;
  private activeBaseScale = 0.5;

  private boundResize!: () => void;
  private boundKeyDown!: (ev: KeyboardEvent) => void;

  constructor() {
    super({ key: 'LabScene' });
  }

  configure(audio: LabAudio, ui: LabUI, initialSave: SaveData, onSaveRequest: (save: SaveData) => void): void {
    this.audio = audio;
    this.ui = ui;
    this.onSaveRequest = onSaveRequest;

    this.round = Math.max(1, initialSave.round || 1);
    this.rp = Math.max(0, initialSave.rp || 0);
    this.score = Math.max(0, initialSave.score || 0);
    this.totalSorted = Math.max(0, initialSave.totalSorted || 0);
    this.discoveredIds = new Set(initialSave.discoveredIds || []);
    this.ownedPipettes = new Set(initialSave.ownedPipettes || []);
  }

  preload(): void {
    this.load.image('microscope_bench', 'assets/backgrounds/microscope_bench.png');
    this.load.image('mascot_microbe', 'assets/sprites/mascot_microbe.png');
    this.load.image('robotic_pipette', 'assets/sprites/robotic_pipette.png');
    for (const s of SPECIMENS) {
      this.load.image(s.textureKey, s.assetPath);
    }
  }

  create(): void {
    // Reset per-run flags and GameObject references safely on scene create/restart
    this.screen = 'title';
    this.isTransitioning = false;
    this.isDragging = false;
    this.hoveredDragTray = null;
    this.disruptedTray = null;
    this.activeSprite = null;
    this.nextPreviewSprite = null;
    this.activeSpecimen = null;
    this.mascotHideEvent = null;
    this.clearAutoTestTimers();

    // Background image
    this.bgImage = this.add.image(0, 0, 'microscope_bench').setOrigin(0.5).setDepth(0);

    // Subtle floating optical dust / microbe motes
    this.motes = [];
    const moteColors = [0x6fd0c4, 0x9980db, 0xf2b955, 0xf08589];
    for (let i = 0; i < 22; i++) {
      const arc = this.add
        .circle(
          Phaser.Math.Between(40, Math.max(200, this.scale.width - 40)),
          Phaser.Math.Between(40, Math.max(200, this.scale.height - 40)),
          Phaser.Math.Between(3, 8),
          moteColors[i % moteColors.length],
          0.18,
        )
        .setDepth(2);
      this.motes.push({
        gfx: arc,
        vx: Phaser.Math.FloatBetween(-12, 12),
        vy: Phaser.Math.FloatBetween(-10, 10),
        baseAlpha: Phaser.Math.FloatBetween(0.12, 0.28),
        phase: Phaser.Math.FloatBetween(0, Math.PI * 2),
      });
    }

    // Conveyor glass slide & microscope reticle graphics
    this.stageGfx = this.add.graphics().setDepth(4);
    this.vfxGfx = this.add.graphics().setDepth(20);

    // Live animated specimen parade behind title screen
    this.createTitleFloaters();

    // Mascot microbe (tucked off bottom-right until celebrating!)
    this.mascotSprite = this.add
      .image(this.scale.width - 110, this.scale.height + 160, 'mascot_microbe')
      .setDepth(30)
      .setScale(0.32)
      .setVisible(false);

    // Robotic pipette sprites (shown when owned)
    this.pipetteSprites.clear();
    for (const up of PIPETTE_UPGRADES) {
      const p = this.add
        .image(0, 0, 'robotic_pipette')
        .setDepth(16)
        .setOrigin(0.5, 0.85)
        .setVisible(false);
      this.pipetteSprites.set(up.id, p);
    }

    // Layout & resize listener
    this.layoutScene();
    this.boundResize = () => this.layoutScene();
    this.scale.on('resize', this.boundResize);

    // Keyboard shortcuts
    this.boundKeyDown = (ev: KeyboardEvent) => this.handleKeyDown(ev);
    window.addEventListener('keydown', this.boundKeyDown);

    // Drag events on Phaser input
    this.input.on('dragstart', (_pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.GameObject) => {
      if (gameObject !== this.activeSprite || this.screen !== 'playing' || this.isTransitioning) return;
      this.isDragging = true;
      this.audio.playSfx('click');
      this.tweens.killTweensOf(this.activeSprite);
      this.activeSprite.setScale(this.activeBaseScale * 1.08);
    });

    const getClientPos = (pointer: Phaser.Input.Pointer): { x: number; y: number } => {
      const ev = pointer.event as MouseEvent | TouchEvent;
      if ('changedTouches' in ev && ev.changedTouches.length > 0) {
        return { x: ev.changedTouches[0].clientX, y: ev.changedTouches[0].clientY };
      }
      if ('clientX' in ev) {
        return { x: ev.clientX, y: ev.clientY };
      }
      return { x: pointer.x, y: pointer.y };
    };

    this.input.on(
      'drag',
      (pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.GameObject, dragX: number, dragY: number) => {
        if (gameObject !== this.activeSprite || !this.isDragging) return;
        this.activeSprite.setPosition(dragX, dragY);
        const pos = getClientPos(pointer);
        const tray = this.ui.hitTestTray(pos.x, pos.y);
        if (tray !== this.hoveredDragTray) {
          this.hoveredDragTray = tray;
          this.ui.highlightDragTray(tray);
        }
      },
    );

    this.input.on('dragend', (pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.GameObject) => {
      if (gameObject !== this.activeSprite || !this.isDragging) return;
      this.isDragging = false;
      const pos = getClientPos(pointer);
      const tray = this.ui.hitTestTray(pos.x, pos.y);
      this.hoveredDragTray = null;
      this.ui.highlightDragTray(null);

      if (tray) {
        this.sortIntoTray(tray);
      } else {
        // Snap gently back to microscope reticle
        this.tweens.add({
          targets: this.activeSprite,
          x: this.stageX,
          y: this.stageY,
          scale: this.activeBaseScale,
          duration: 220,
          ease: 'Back.easeOut',
        });
      }
    });

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.boundResize);
      window.removeEventListener('keydown', this.boundKeyDown);
      this.clearAutoTestTimers();
    });
  }

  private createTitleFloaters(): void {
    this.titleFloaters = [];
    const keys = ['spec_mimivirus', 'spec_bacterium', 'spec_viroid', 'spec_phage', 'spec_pandoravirus', 'spec_magneto'];
    const w = this.scale.width;
    const h = this.scale.height;
    keys.forEach((key, idx) => {
      const angle = (idx / keys.length) * Math.PI * 2;
      const rx = Math.min(w * 0.36, 420);
      const ry = Math.min(h * 0.34, 240);
      const sp = this.add
        .image(w * 0.5 + Math.cos(angle) * rx, h * 0.5 + Math.sin(angle) * ry, key)
        .setDepth(6)
        .setScale(0.32)
        .setAlpha(0.88);
      sp.setData('orbitAngle', angle);
      sp.setData('orbitSpeed', 0.14 + (idx % 3) * 0.04);
      this.titleFloaters.push(sp);
    });
  }

  private layoutScene(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    // Cover-scale background
    if (this.bgImage) {
      const scaleX = w / this.bgImage.width;
      const scaleY = h / this.bgImage.height;
      const cover = Math.max(scaleX, scaleY);
      this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(cover);
    }

    // Position central microscope stage slightly above bottom spectrum dock
    this.stageX = w * 0.5;
    this.stageY = h < 460 ? h * 0.44 : h * 0.45;
    this.reticleRadius = Math.max(66, Math.min(118, Math.min(w * 0.14, h * 0.175)));

    this.drawStageGraphics();

    if (this.activeSprite && !this.isDragging && !this.isTransitioning) {
      this.activeSprite.setPosition(this.stageX, this.stageY);
      if (this.activeSpecimen) {
        this.activeBaseScale = this.computeSpecimenScale(this.activeSpecimen);
        this.activeSprite.setScale(this.activeBaseScale);
      }
    }

    if (this.nextPreviewSprite) {
      this.nextPreviewSprite.setPosition(this.stageX - this.reticleRadius * 1.85, this.stageY);
    }

    this.layoutPipettes();

    if (this.mascotSprite && !this.mascotSprite.visible) {
      this.mascotSprite.setPosition(w - 110, h + 160);
    }
  }

  private drawStageGraphics(): void {
    const g = this.stageGfx;
    g.clear();
    if (this.screen === 'title') return;

    const r = this.reticleRadius;
    const w = this.scale.width;

    // Subtle glass slide conveyor track across center
    const trackH = r * 1.38;
    g.fillStyle(0xffffff, 0.34);
    g.fillRoundedRect(w * 0.18, this.stageY - trackH * 0.5, w * 0.64, trackH, 24);
    g.lineStyle(2, 0x2a7d80, 0.28);
    g.strokeRoundedRect(w * 0.18, this.stageY - trackH * 0.5, w * 0.64, trackH, 24);

    // Subtle conveyor chevron ticks pointing toward inspection stage
    g.lineStyle(2, 0x1d8a8a, 0.22);
    for (let i = -3; i <= -2; i++) {
      const cx = this.stageX + i * (r * 0.65);
      g.beginPath();
      g.moveTo(cx - 8, this.stageY - 12);
      g.lineTo(cx + 4, this.stageY);
      g.lineTo(cx - 8, this.stageY + 12);
      g.strokePath();
    }

    // Illuminated central inspection petri reticle
    g.fillStyle(0xfffef7, 0.72);
    g.fillCircle(this.stageX, this.stageY, r);
    g.lineStyle(4, 0x1d8a8a, 0.55);
    g.strokeCircle(this.stageX, this.stageY, r);
    g.lineStyle(1.5, 0x163b42, 0.22);
    g.strokeCircle(this.stageX, this.stageY, r + 10);

    // Optical crosshair ticks
    g.lineStyle(1.5, 0x1d8a8a, 0.35);
    const tickIn = r - 12;
    const tickOut = r + 14;
    for (let a = 0; a < 4; a++) {
      const ang = (a * Math.PI) / 2;
      g.beginPath();
      g.moveTo(this.stageX + Math.cos(ang) * tickIn, this.stageY + Math.sin(ang) * tickIn);
      g.lineTo(this.stageX + Math.cos(ang) * tickOut, this.stageY + Math.sin(ang) * tickOut);
      g.strokePath();
    }
  }

  private layoutPipettes(): void {
    const dist = this.reticleRadius + 34;
    const scale = Math.max(0.24, Math.min(0.38, this.reticleRadius / 280));
    for (const up of PIPETTE_UPGRADES) {
      const sp = this.pipetteSprites.get(up.id);
      if (!sp) continue;
      const owned = this.ownedPipettes.has(up.id) && this.screen !== 'title';
      sp.setVisible(owned);
      const px = this.stageX + Math.cos(up.mountAngle) * dist;
      const py = this.stageY + Math.sin(up.mountAngle) * dist;
      sp.setPosition(px, py);
      sp.setScale(scale);
      // Point nozzle inward toward stage center
      sp.setRotation(up.mountAngle - Math.PI * 0.5);
      sp.setData('homeX', px);
      sp.setData('homeY', py);
    }
  }

  private computeSpecimenScale(specimen: SpecimenDef): number {
    const targetPx = Math.min(specimen.displaySize, this.reticleRadius * 1.48);
    return targetPx / Math.max(120, specimen.bodyHeightPx);
  }

  startLab(): void {
    if (this.screen !== 'title') return;
    this.audio.initAndUnlock();
    this.audio.playSfx('click');

    // Fade out title floaters
    for (const fl of this.titleFloaters) {
      this.tweens.add({
        targets: fl,
        alpha: 0,
        scale: 0.1,
        duration: 260,
        onComplete: () => fl.destroy(),
      });
    }
    this.titleFloaters = [];

    this.screen = 'playing';
    this.ui.showPlayingUI();
    this.ui.setMuteLabel(this.audio.isMuted());
    this.drawStageGraphics();
    this.layoutPipettes();
    this.startRound(this.round);
  }

  private startRound(roundNum: number): void {
    this.round = roundNum;
    this.roundQueue = buildRoundQueue(roundNum);
    this.specimenIndex = 0;
    this.raresInRound = 0;
    this.disruptedTray = null;
    this.ui.updateDisruptedTray(null);
    this.screen = 'playing';
    this.spawnCurrentSpecimen();
  }

  private spawnCurrentSpecimen(): void {
    this.clearAutoTestTimers();
    this.revealedTraits.clear();
    this.isTransitioning = false;
    this.isDragging = false;

    if (this.activeSprite) {
      this.activeSprite.destroy();
      this.activeSprite = null;
    }
    if (this.nextPreviewSprite) {
      this.nextPreviewSprite.destroy();
      this.nextPreviewSprite = null;
    }

    const specimen = this.roundQueue[this.specimenIndex];
    if (!specimen) {
      this.completeRound();
      return;
    }
    this.activeSpecimen = specimen;

    // Next-up subtle preview on left conveyor rail
    const nextSpec = this.roundQueue[this.specimenIndex + 1];
    if (nextSpec) {
      const previewScale = this.computeSpecimenScale(nextSpec) * 0.45;
      this.nextPreviewSprite = this.add
        .image(this.stageX - this.reticleRadius * 1.85, this.stageY, nextSpec.textureKey)
        .setDepth(8)
        .setScale(previewScale)
        .setAlpha(0.55);
    }

    // Active specimen arrives gently from the left rail onto the inspection reticle
    this.activeBaseScale = this.computeSpecimenScale(specimen);
    const startX = this.stageX - this.reticleRadius * 1.5;
    this.activeSprite = this.add
      .image(startX, this.stageY, specimen.textureKey)
      .setDepth(12)
      .setScale(this.activeBaseScale * 0.72)
      .setAlpha(0.3)
      .setInteractive({ useHandCursor: true, draggable: true });

    this.input.setDraggable(this.activeSprite);

    this.tweens.add({
      targets: this.activeSprite,
      x: this.stageX,
      scale: this.activeBaseScale,
      alpha: 1,
      duration: 380,
      ease: 'Cubic.easeOut',
    });

    this.ui.updateHud(
      this.round,
      this.specimenIndex,
      this.roundQueue.length,
      this.rp,
      this.discoveredIds.size,
    );
    this.ui.updateSpecimenPanel(
      specimen,
      this.totalSorted + 1,
      this.revealedTraits,
      this.ownedPipettes,
    );

    // Queue automated robotic pipettes for any owned upgrades
    let delayMs = 460;
    for (const up of PIPETTE_UPGRADES) {
      if (this.ownedPipettes.has(up.id)) {
        const traitId = up.id;
        const ev = this.time.delayedCall(delayMs, () => {
          if (this.screen === 'playing' && this.activeSpecimen === specimen && !this.revealedTraits.has(traitId)) {
            this.runDiagnosticTest(traitId, true);
          }
        });
        this.autoTestEvents.push(ev);
        delayMs += 380;
      }
    }
  }

  runDiagnosticTest(trait: TraitId, fromRobot = false): void {
    if (this.screen !== 'playing' || !this.activeSpecimen || this.isTransitioning) return;

    const alreadyRevealed = this.revealedTraits.has(trait);
    this.revealedTraits.add(trait);

    // Sound & VFX
    if (trait === 'shell') {
      this.audio.playSfx('scan');
    } else {
      this.audio.playSfx('pipette');
    }

    const testDef = DIAGNOSTIC_TESTS.find((t) => t.id === trait);
    const color = testDef?.colorNum ?? 0x1d8a8a;

    // Animate robotic pipette dip if owned/auto
    if (fromRobot) {
      const pip = this.pipetteSprites.get(trait);
      if (pip) {
        const hx = (pip.getData('homeX') as number) ?? pip.x;
        const hy = (pip.getData('homeY') as number) ?? pip.y;
        this.tweens.add({
          targets: pip,
          x: Phaser.Math.Linear(hx, this.stageX, 0.34),
          y: Phaser.Math.Linear(hy, this.stageY, 0.34),
          duration: 140,
          yoyo: true,
          ease: 'Sine.easeInOut',
        });
      }
    }

    this.playDiagnosticVfx(trait, color, this.activeSpecimen.traits[trait].tone);

    if (!alreadyRevealed && this.activeSprite) {
      this.tweens.add({
        targets: this.activeSprite,
        scale: this.activeBaseScale * 1.1,
        duration: 120,
        yoyo: true,
        ease: 'Sine.easeOut',
      });
    }

    this.ui.updateSpecimenPanel(
      this.activeSpecimen,
      this.totalSorted + 1,
      this.revealedTraits,
      this.ownedPipettes,
    );
  }

  private playDiagnosticVfx(trait: TraitId, color: number, tone: 'pos' | 'mid' | 'neg'): void {
    const cx = this.stageX;
    const cy = this.stageY;
    const r = this.reticleRadius * 0.88;

    if (trait === 'metabolism' || trait === 'ribosomes') {
      // Expanding reagent stain ripple + sparkle dots if positive
      const ring = this.add.circle(cx, cy, 14, color, 0.25).setDepth(18).setStrokeStyle(3, color, 0.9);
      this.tweens.add({
        targets: ring,
        scale: r / 14,
        alpha: 0,
        duration: 420,
        ease: 'Cubic.easeOut',
        onComplete: () => ring.destroy(),
      });

      const dotCount = tone === 'pos' ? 12 : 5;
      for (let i = 0; i < dotCount; i++) {
        const ang = (i / dotCount) * Math.PI * 2 + Math.random() * 0.3;
        const dist = Phaser.Math.Between(18, Math.round(r * 0.72));
        const dot = this.add
          .circle(cx + Math.cos(ang) * dist, cy + Math.sin(ang) * dist, tone === 'pos' ? 5 : 3, color, 0.9)
          .setDepth(19);
        this.tweens.add({
          targets: dot,
          scale: 0,
          alpha: 0,
          duration: 460 + i * 20,
          ease: 'Quad.easeOut',
          onComplete: () => dot.destroy(),
        });
      }
    } else if (trait === 'shell') {
      // Optical laser scan beam sweeping vertically across reticle
      const beam = this.add.rectangle(cx, cy - r * 0.85, r * 1.7, 5, color, 0.85).setDepth(19);
      this.tweens.add({
        targets: beam,
        y: cy + r * 0.85,
        alpha: 0.15,
        duration: 380,
        ease: 'Sine.easeInOut',
        onComplete: () => beam.destroy(),
      });
    } else {
      // Host assay pulsing concentric arcs
      for (let i = 0; i < 2; i++) {
        const ring = this.add.circle(cx, cy, 24 + i * 24).setDepth(18).setStrokeStyle(3, color, 0.85);
        this.tweens.add({
          targets: ring,
          scale: 2.1,
          alpha: 0,
          delay: i * 90,
          duration: 420,
          ease: 'Sine.easeOut',
          onComplete: () => ring.destroy(),
        });
      }
    }
  }

  sortIntoTray(tray: TrayId): void {
    if (this.screen !== 'playing' || !this.activeSpecimen || this.isTransitioning) return;

    if (this.disruptedTray !== null) {
      this.audio.playSfx('mutate');
      this.ui.showToast('Decontaminate the bio-glitched tray first (1 tap)!', 'mutate', 2600);
      return;
    }

    const specimen = this.activeSpecimen;
    if (specimen.tray === tray) {
      this.handleCorrectSort(specimen, tray);
    } else {
      this.handleWrongSort(specimen, tray);
    }
  }

  private handleCorrectSort(specimen: SpecimenDef, tray: TrayId): void {
    this.isTransitioning = true;
    this.clearAutoTestTimers();

    const firstDiscovery = !this.discoveredIds.has(specimen.id);
    this.discoveredIds.add(specimen.id);
    this.totalSorted += 1;

    const bonus = firstDiscovery ? 10 : 0;
    const earned = specimen.rewardRp + bonus;
    this.rp += earned;
    this.score += earned * 10;
    if (specimen.rare) this.raresInRound += 1;

    this.audio.playSfx(specimen.rare || firstDiscovery ? 'cheer' : 'sort_good');

    // Fly specimen smoothly toward chosen sorting tray
    const target = this.ui.getTrayCenter(tray) ?? { x: this.stageX, y: this.scale.height - 60 };
    if (this.activeSprite) {
      this.tweens.killTweensOf(this.activeSprite);
      this.activeSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      this.activeSprite.setAngle(0);
      this.tweens.add({
        targets: this.activeSprite,
        x: target.x,
        y: target.y,
        scale: this.activeBaseScale * 0.28,
        alpha: 0,
        duration: 360,
        ease: 'Back.easeIn',
      });
    }

    this.ui.updateHud(
      this.round,
      this.specimenIndex,
      this.roundQueue.length,
      this.rp,
      this.discoveredIds.size,
    );

    // Celebrate with pastel geometric sparkles
    this.spawnCelebrationBurst(this.stageX, this.stageY, specimen.rare ? 22 : 12);

    if (specimen.rare || firstDiscovery) {
      this.showMascotCelebration(specimen.cheerTitle, specimen.cheerQuote);
      this.ui.showToast(
        `${specimen.rare ? '★ RARE DISCOVERY! ' : 'New Catalog Entry! '}${specimen.name} (+${earned} RP) — ${specimen.fact}`,
        specimen.rare ? 'rare' : 'good',
        4200,
      );
    } else {
      this.ui.showToast(`Sorted ${specimen.name}! +${earned} RP`, 'good', 2200);
    }

    this.persistProgress();

    this.time.delayedCall(460, () => {
      this.specimenIndex += 1;
      this.spawnCurrentSpecimen();
    });
  }

  private handleWrongSort(specimen: SpecimenDef, wrongTray: TrayId): void {
    this.audio.playSfx('mutate');

    // Disrupt an adjacent sorting tray with a 1-click Decontaminate bio-glitch
    const disrupted = getAdjacentTray(wrongTray);
    this.disruptedTray = disrupted;
    this.ui.updateDisruptedTray(disrupted);

    // Visual mutation warp + magenta/lime sparks on specimen
    if (this.activeSprite) {
      const sp = this.activeSprite;
      sp.setTint(0xe040fb).setTintMode(Phaser.TintModes.FILL);
      this.tweens.add({
        targets: sp,
        x: this.stageX,
        y: this.stageY,
        scaleX: this.activeBaseScale * 1.22,
        scaleY: this.activeBaseScale * 0.82,
        angle: 14,
        duration: 120,
        yoyo: true,
        repeat: 2,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          sp.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
          sp.setAngle(0).setScale(this.activeBaseScale);
        },
      });
    }

    // Quirky mutation sparks
    const mutColors = [0xd946ef, 0x84cc16, 0xf43f5e];
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2;
      const spark = this.add.star(this.stageX, this.stageY, 4, 3, 7, mutColors[i % mutColors.length], 0.95).setDepth(22);
      this.tweens.add({
        targets: spark,
        x: this.stageX + Math.cos(ang) * Phaser.Math.Between(55, 115),
        y: this.stageY + Math.sin(ang) * Phaser.Math.Between(55, 115),
        alpha: 0,
        angle: 180,
        duration: 460,
        ease: 'Quad.easeOut',
        onComplete: () => spark.destroy(),
      });
    }

    const hint = getMutationHint(specimen, wrongTray);
    this.ui.showToast(hint, 'mutate', 4800);
  }

  decontaminateTray(): void {
    if (this.disruptedTray === null) return;
    const center = this.ui.getTrayCenter(this.disruptedTray);
    this.disruptedTray = null;
    this.ui.updateDisruptedTray(null);
    if (this.activeSprite) {
      this.tweens.killTweensOf(this.activeSprite);
      this.activeSprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
      this.activeSprite.setAngle(0).setScale(this.activeBaseScale);
    }
    this.audio.playSfx('decontaminate');
    this.ui.showToast('Tray decontaminated! Ready to re-sort.', 'info', 2000);

    // Sparkling mint sanitizing mist
    if (center) {
      for (let i = 0; i < 12; i++) {
        const puff = this.add
          .circle(
            center.x + Phaser.Math.Between(-50, 50),
            center.y + Phaser.Math.Between(-20, 20),
            Phaser.Math.Between(6, 13),
            0x44d4a0,
            0.7,
          )
          .setDepth(24);
        this.tweens.add({
          targets: puff,
          y: puff.y - Phaser.Math.Between(24, 52),
          scale: 1.6,
          alpha: 0,
          duration: 380,
          ease: 'Quad.easeOut',
          onComplete: () => puff.destroy(),
        });
      }
    }
  }

  private completeRound(): void {
    this.screen = 'round_summary';
    const roundBonusRp = 25;
    this.rp += roundBonusRp;
    this.score += roundBonusRp * 10;

    this.audio.playSfx('cheer');
    this.showMascotCelebration(
      `Round ${this.round} Complete!`,
      `Splendid taxonomy! Spend your Research Points on robotic pipettes!`,
    );
    this.spawnCelebrationBurst(this.stageX, this.stageY, 26);
    this.persistProgress();

    this.ui.updateHud(
      this.round,
      this.roundQueue.length - 1,
      this.roundQueue.length,
      this.rp,
      this.discoveredIds.size,
    );
    this.ui.showRoundSummary(
      this.round,
      this.roundQueue.length,
      this.raresInRound,
      roundBonusRp,
      this.rp,
      this.ownedPipettes,
    );
  }

  buyPipette(trait: TraitId): void {
    const up = PIPETTE_UPGRADES.find((u) => u.id === trait);
    if (!up || this.ownedPipettes.has(trait) || this.rp < up.cost) return;

    this.rp -= up.cost;
    this.ownedPipettes.add(trait);
    this.audio.playSfx('upgrade');
    this.layoutPipettes();
    this.ui.renderUpgrades(this.rp, this.ownedPipettes);
    this.ui.updateHud(
      this.round,
      Math.max(0, this.specimenIndex - 1),
      this.roundQueue.length || 5,
      this.rp,
      this.discoveredIds.size,
    );
    this.persistProgress();
  }

  startNextRound(): void {
    this.audio.playSfx('click');
    this.startRound(this.round + 1);
  }

  private showMascotCelebration(title: string, quote: string): void {
    const w = this.scale.width;
    const h = this.scale.height;
    const targetX = Math.min(w - 280, this.stageX + this.reticleRadius + 78);
    const targetY = Math.min(h - 165, this.stageY + 56);

    if (this.mascotHideEvent) {
      this.mascotHideEvent.remove(false);
      this.mascotHideEvent = null;
    }

    this.tweens.killTweensOf(this.mascotSprite);
    this.mascotSprite
      .setVisible(true)
      .setPosition(targetX, h + 120)
      .setScale(Math.max(0.22, Math.min(0.3, w / 4100)))
      .setAngle(-8);

    this.tweens.add({
      targets: this.mascotSprite,
      y: targetY,
      angle: 6,
      duration: 360,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: this.mascotSprite,
          y: targetY - 10,
          angle: -6,
          duration: 320,
          yoyo: true,
          repeat: 3,
          ease: 'Sine.easeInOut',
        });
      },
    });

    this.ui.showMascotBubble(title, quote, 3500);

    this.mascotHideEvent = this.time.delayedCall(3400, () => {
      this.tweens.add({
        targets: this.mascotSprite,
        y: this.scale.height + 150,
        duration: 320,
        ease: 'Cubic.easeIn',
        onComplete: () => this.mascotSprite.setVisible(false),
      });
    });
  }

  private spawnCelebrationBurst(cx: number, cy: number, count: number): void {
    const palette = [0x2ab0a6, 0xe69d2c, 0x9b72e6, 0xe56b6f, 0x44d4a0];
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.25;
      const dist = Phaser.Math.Between(55, 165);
      const col = palette[i % palette.length];
      const gem = this.add.polygon(cx, cy, [0, -7, 6, 0, 0, 7, -6, 0], col, 0.95).setDepth(25);
      this.tweens.add({
        targets: gem,
        x: cx + Math.cos(ang) * dist,
        y: cy + Math.sin(ang) * dist,
        angle: Phaser.Math.Between(-220, 220),
        scale: 0.2,
        alpha: 0,
        duration: Phaser.Math.Between(520, 820),
        ease: 'Cubic.easeOut',
        onComplete: () => gem.destroy(),
      });
    }
  }

  private handleKeyDown(ev: KeyboardEvent): void {
    if (this.screen === 'title' && (ev.code === 'Space' || ev.code === 'Enter')) {
      ev.preventDefault();
      this.startLab();
      return;
    }
    if (this.screen !== 'playing') return;

    if (ev.key === '1') this.runDiagnosticTest('metabolism');
    else if (ev.key === '2') this.runDiagnosticTest('ribosomes');
    else if (ev.key === '3') this.runDiagnosticTest('shell');
    else if (ev.key === '4') this.runDiagnosticTest('host');
    else if (ev.key.toLowerCase() === 'q') this.sortIntoTray('chemistry');
    else if (ev.key.toLowerCase() === 'w') this.sortIntoTray('virus');
    else if (ev.key.toLowerCase() === 'e') this.sortIntoTray('giant');
    else if (ev.key.toLowerCase() === 'r') this.sortIntoTray('living');
    else if (ev.code === 'Space' && this.disruptedTray !== null) {
      ev.preventDefault();
      this.decontaminateTray();
    }
  }

  private clearAutoTestTimers(): void {
    for (const ev of this.autoTestEvents) {
      ev.remove(false);
    }
    this.autoTestEvents = [];
  }

  private persistProgress(): void {
    this.onSaveRequest(this.buildSaveData());
  }

  buildSaveData(): SaveData {
    return {
      schemaVersion: 1,
      round: this.round,
      rp: this.rp,
      score: this.score,
      totalSorted: this.totalSorted,
      discoveredIds: Array.from(this.discoveredIds),
      ownedPipettes: Array.from(this.ownedPipettes),
    };
  }

  getStateSnapshot(): GameStateSnapshot {
    return {
      screen: this.screen,
      score: this.score,
      lives: 3,
      round: this.round,
      rp: this.rp,
      specimenIndex: this.specimenIndex,
      roundTotal: this.roundQueue.length,
      activeSpecimenId: this.activeSpecimen?.id ?? null,
      revealedTraits: Array.from(this.revealedTraits),
      disruptedTray: this.disruptedTray,
      ownedPipettes: Array.from(this.ownedPipettes),
      discoveredCount: this.discoveredIds.size,
      player: {
        x: Math.round(this.activeSprite?.x ?? this.stageX),
        y: Math.round(this.activeSprite?.y ?? this.stageY),
      },
    };
  }

  stepSim(dtSeconds: number): void {
    this.simTime += dtSeconds;
    const w = this.scale.width;
    const h = this.scale.height;

    // Gentle floating optical motes
    for (const m of this.motes) {
      m.gfx.x += m.vx * dtSeconds;
      m.gfx.y += m.vy * dtSeconds;
      if (m.gfx.x < -12) m.gfx.x = w + 12;
      if (m.gfx.x > w + 12) m.gfx.x = -12;
      if (m.gfx.y < -12) m.gfx.y = h + 12;
      if (m.gfx.y > h + 12) m.gfx.y = -12;
      m.gfx.setAlpha(m.baseAlpha * (0.7 + 0.3 * Math.sin(this.simTime * 1.6 + m.phase)));
    }

    // Orbiting showcase specimens on title screen
    if (this.screen === 'title' && this.titleFloaters.length > 0) {
      const rx = Math.min(w * 0.38, 440);
      const ry = Math.min(h * 0.35, 240);
      for (const fl of this.titleFloaters) {
        const ang = ((fl.getData('orbitAngle') as number) || 0) + ((fl.getData('orbitSpeed') as number) || 0.15) * dtSeconds;
        fl.setData('orbitAngle', ang);
        fl.setPosition(w * 0.5 + Math.cos(ang) * rx, h * 0.5 + Math.sin(ang) * ry);
        fl.setRotation(Math.sin(this.simTime * 0.9 + ang) * 0.12);
      }
    }

    // Calm living float & breathing pulse on active specimen
    if (this.screen === 'playing' && this.activeSprite && !this.isDragging && !this.isTransitioning) {
      const bobY = Math.sin(this.simTime * 2.1) * 5;
      this.activeSprite.y = this.stageY + bobY;
      this.activeSprite.rotation = Math.sin(this.simTime * 1.1) * 0.05;
    }
  }

  update(_time: number, delta: number): void {
    this.stepSim(Math.min(delta, 50) / 1000);
  }
}
