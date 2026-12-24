import Phaser from 'phaser';
import { loadState, registerAutoSave, saveState } from '@pillowfort/web-kit/platform';
import { gameAudio } from '../audio';
import {
  DEFAULT_SAVE,
  GAME_CONSTANTS,
  PALETTE,
  PATHOGEN_PREFIXES,
  RECEPTOR_COLORS,
  RECEPTOR_SHAPES,
  WAVE_CONFIGS,
} from '../config';
import { computeLayout, pointInRect, type GameLayout, type Rect } from '../layout';
import type {
  AntigenBlueprint,
  CellKind,
  ChamberSlot,
  ClonalParticle,
  ClonalWave,
  ConveyorCell,
  FloatingCallout,
  GameScreen,
  GameStateSnapshot,
  ReceptorColor,
  ReceptorShape,
  ReceptorSpec,
  SaveRecord,
  SparkParticle,
  WaveConfig,
  ZapArc,
} from '../types';
import {
  drawAntigenBlueprint,
  drawHelperTCell,
  drawImmuneCell,
  drawReceptorShape,
} from '../vectorRenderer';

const STORAGE_KEY = 'lymph_node_matchmaker_records';

export class GameScene extends Phaser.Scene {
  private layout!: GameLayout;
  private bgImage!: Phaser.GameObjects.Image;
  private worldGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;

  // Persistent HUD & Panel text objects
  private texts: Record<string, Phaser.GameObjects.Text> = {};
  private floatingTextPool: Phaser.GameObjects.Text[] = [];
  private laneDivertTexts: Phaser.GameObjects.Text[] = [];

  // Game state
  private screen: GameScreen = 'title';
  private paused = false;
  private score = 0;
  private bestScore = 0;
  private bestWave = 1;
  private totalClonesLifetime = 0;
  private integrity: number = GAME_CONSTANTS.MAX_INTEGRITY;
  private energy = 30;
  private waveIndex = 0;
  private waveClears = 0;
  private combo = 0;
  private clonesLaunched = 0;
  private matchesAttempted = 0;
  private matchesCorrect = 0;

  // Entities
  private nextEntityId = 1;
  private activeBlueprint: AntigenBlueprint | null = null;
  private nextBlueprint: AntigenBlueprint | null = null;
  private cells: ConveyorCell[] = [];
  private chamber: ChamberSlot | null = null;
  private clonalWaves: ClonalWave[] = [];
  private sparks: SparkParticle[] = [];
  private callouts: FloatingCallout[] = [];
  private zapArcs: ZapArc[] = [];

  // Timers & feedback
  private elapsedSec = 0;
  private spawnTimer = 0;
  private scrollOffset = 0;
  private flashAlpha = 0;
  private flashColor = 0x00f5ff;
  private shakeTimer = 0;
  private waveBannerTimer = 0;
  private waveBannerText = '';
  private selectedLane = 1;
  private hoveredCellId: number | null = null;
  private ambientDots: Array<{ x: number; y: number; r: number; speed: number; alpha: number }> = [];

  // Input state
  private gamepadCooldown = 0;
  private titleCtaRect: Rect = { x: 0, y: 0, w: 0, h: 0 };
  private modalCtaRect: Rect = { x: 0, y: 0, w: 0, h: 0 };
  private unsubscribeAutoSave: (() => void) | null = null;
  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'GameScene' });
  }

  preload(): void {
    if (!this.textures.exists('bg_lymph_node')) {
      this.load.image('bg_lymph_node', 'assets/images/bg_lymph_node.png');
    }
  }

  create(): void {
    // Reset per-run flags cleanly on scene restart
    this.screen = 'title';
    this.paused = false;
    this.hoveredCellId = null;
    this.cells = [];
    this.chamber = null;
    this.clonalWaves = [];
    this.sparks = [];
    this.callouts = [];
    this.zapArcs = [];
    this.elapsedSec = 0;
    this.flashAlpha = 0;
    this.shakeTimer = 0;
    this.waveBannerTimer = 0;
    this.selectedLane = 1;

    // Preload audio assets asynchronously
    void gameAudio.preload();

    // Hydrate saved records
    void this.hydrateSave();

    // Register auto-save
    this.unsubscribeAutoSave = registerAutoSave(
      () => ({
        [STORAGE_KEY]: {
          schemaVersion: 1,
          bestScore: Math.max(this.bestScore, this.score),
          bestWave: Math.max(this.bestWave, this.waveIndex + 1),
          totalClones: this.totalClonesLifetime + this.clonesLaunched,
        } satisfies SaveRecord,
      }),
      { intervalMs: 12000 }
    );

    // Layout
    this.layout = computeLayout(this.scale.width, this.scale.height);

    // Background image
    this.bgImage = this.add.image(this.layout.w / 2, this.layout.h / 2, 'bg_lymph_node');
    this.bgImage.setAlpha(0.75);
    this.fitBackground();

    // Ambient bio-plasma floating dots
    this.ambientDots = Array.from({ length: 28 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 1.5 + Math.random() * 3,
      speed: 0.008 + Math.random() * 0.018,
      alpha: 0.14 + Math.random() * 0.25,
    }));

    // Layered Graphics
    this.worldGfx = this.add.graphics().setDepth(10);
    this.fxGfx = this.add.graphics().setDepth(20);
    this.overlayGfx = this.add.graphics().setDepth(40);

    this.createTextObjects();
    this.positionTextObjects();
    this.setupInputs();
    this.registerWindowHandle();

    // Seed decorative preview state on title screen so background is alive
    this.seedTitleBackgroundCells();

    // Resize listener with clean teardown
    this.onResizeBound = (gameSize: Phaser.Structs.Size) => {
      this.handleResize(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once('shutdown', () => {
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
      }
      if (this.unsubscribeAutoSave) {
        this.unsubscribeAutoSave();
        this.unsubscribeAutoSave = null;
      }
    });
  }

  private async hydrateSave(): Promise<void> {
    const saved = await loadState<SaveRecord>(STORAGE_KEY, DEFAULT_SAVE);
    if (saved && typeof saved === 'object') {
      this.bestScore = Number.isFinite(saved.bestScore) ? Math.max(0, saved.bestScore) : 0;
      this.bestWave = Number.isFinite(saved.bestWave) ? Math.max(1, saved.bestWave) : 1;
      this.totalClonesLifetime = Number.isFinite(saved.totalClones) ? Math.max(0, saved.totalClones) : 0;
    }
  }

  private persistRecords(): void {
    const updatedBest = Math.max(this.bestScore, this.score);
    const updatedWave = Math.max(this.bestWave, this.waveIndex + 1);
    this.bestScore = updatedBest;
    this.bestWave = updatedWave;
    void saveState<SaveRecord>(STORAGE_KEY, {
      schemaVersion: 1,
      bestScore: updatedBest,
      bestWave: updatedWave,
      totalClones: this.totalClonesLifetime + this.clonesLaunched,
    });
  }

  private fitBackground(): void {
    if (!this.bgImage || !this.layout) return;
    this.bgImage.setPosition(this.layout.w / 2, this.layout.h / 2);
    const scaleX = this.layout.w / Math.max(1, this.bgImage.width);
    const scaleY = this.layout.h / Math.max(1, this.bgImage.height);
    this.bgImage.setScale(Math.max(scaleX, scaleY));
  }

  private makeText(
    key: string,
    text: string,
    size: number,
    color: string,
    bold = true,
    depth = 15
  ): Phaser.GameObjects.Text {
    const t = this.add
      .text(0, 0, text, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: `${size}px`,
        fontStyle: bold ? 'bold' : 'normal',
        color,
        align: 'center',
      })
      .setDepth(depth)
      .setShadow(0, 2, 'rgba(0,0,0,0.8)', 4, false, true);
    this.texts[key] = t;
    return t;
  }

  private createTextObjects(): void {
    this.texts = {};
    this.laneDivertTexts = [];
    this.floatingTextPool = [];

    // Top HUD
    this.makeText('hudIntegrityLabel', 'INTEGRITY', 13, PALETTE.textMuted, true, 16).setOrigin(0, 0.5);
    this.makeText('hudIntegrityVal', '100%', 16, PALETTE.successCss, true, 16).setOrigin(1, 0.5);
    this.makeText('hudWave', 'WAVE 1/5', 16, '#00f5ff', true, 16).setOrigin(0.5, 0.5);
    this.makeText('hudScore', 'SCORE 0', 16, PALETTE.textPrimary, true, 16).setOrigin(0.5, 0.5);
    this.makeText('hudCombo', 'COMBO x1', 14, PALETTE.goldCss, true, 16).setOrigin(0.5, 0.5);
    this.makeText('hudEnergyLabel', 'ENERGY', 13, PALETTE.textMuted, true, 16).setOrigin(0, 0.5);
    this.makeText('hudEnergyVal', '30%', 15, '#00f5ff', true, 16).setOrigin(1, 0.5);
    this.makeText('btnMute', 'SFX', 12, PALETTE.textPrimary, true, 16).setOrigin(0.5, 0.5);
    this.makeText('btnPause', 'II', 14, PALETTE.textPrimary, true, 16).setOrigin(0.5, 0.5);

    // Scanner Panel
    this.makeText('scannerHeader', 'ANTIGEN SCANNER', 14, '#00f5ff', true, 16).setOrigin(0.5, 0.5);
    this.makeText('antigenName', 'V-CAPSID', 13, PALETTE.textMuted, true, 16).setOrigin(0.5, 0.5);
    this.makeText('antigenSpec', 'CYAN DELTA', 15, '#00f5ff', true, 16).setOrigin(0.5, 0.5);
    this.makeText('breachLabel', 'BREACH TIMER', 11, PALETTE.textMuted, true, 16).setOrigin(0, 1);
    this.makeText('nextLabel', 'NEXT QUEUED', 11, PALETTE.textMuted, true, 16).setOrigin(0, 0.5);
    this.makeText('nextSpec', '---', 13, PALETTE.textPrimary, true, 16).setOrigin(0, 0.5);

    // Lanes Area
    this.makeText('lanesHeader', 'LYMPH CONVEYOR SORTER  •  CLICK MATCHING CELL', 13, PALETTE.textMuted, true, 16).setOrigin(0, 0.5);
    for (let i = 0; i < GAME_CONSTANTS.LANE_COUNT; i++) {
      const dt = this.add
        .text(0, 0, 'DIVERT', {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#ffb4c2',
          align: 'center',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(16);
      this.laneDivertTexts.push(dt);
    }

    // Activation Gate Panel
    this.makeText('gateHeader', 'ACTIVATION GATE', 14, '#4cff88', true, 16).setOrigin(0.5, 0.5);
    this.makeText('helperLabel', 'HELPER T-CELL', 11, '#7eb7cc', true, 16).setOrigin(0.5, 0.5);
    this.makeText('chamberStatus', 'STEP 1: LOCK MATCH', 13, PALETTE.textMuted, true, 16).setOrigin(0.5, 0.5);
    this.makeText('btnCoStim', 'CO-STIMULATE', 15, '#04141d', true, 16).setOrigin(0.5, 0.5);
    this.makeText('btnAbort', 'ABORT / DIVERT', 13, '#ffd0d8', true, 16).setOrigin(0.5, 0.5);
    this.makeText('btnZap', 'AUTO-ZAP [50%]', 14, '#ffd147', true, 16).setOrigin(0.5, 0.5);

    // Wave banner
    this.makeText('waveBanner', '', 28, '#00f5ff', true, 35).setOrigin(0.5, 0.5).setVisible(false);

    // Title & End Modal Texts (depth 45)
    this.makeText('titleMain', 'LYMPH NODE MATCHMAKER', 44, '#00f5ff', true, 45).setOrigin(0.5, 0.5);
    this.makeText('titleSub', 'T-CELL & B-CELL ADAPTIVE IMMUNE DEFENSE', 16, '#9ae8ff', false, 45).setOrigin(0.5, 0.5);
    this.makeText(
      'titleSteps',
      '1. CLICK MATCHING CELL   →   2. CO-STIMULATE HELPER T-CELL   →   3. CLONAL SURGE',
      14,
      '#e6fbff',
      true,
      45
    ).setOrigin(0.5, 0.5);
    this.makeText(
      'titleHint',
      'AVOID AUTOIMMUNE MISMATCHES  •  DIVERT CLOGS  •  USE AUTO-ZAP AT 50% ENERGY',
      12,
      '#7eb7cc',
      false,
      45
    ).setOrigin(0.5, 0.5);
    this.makeText('titleBest', '', 14, PALETTE.goldCss, true, 45).setOrigin(0.5, 0.5);
    this.makeText('titleCta', 'START OPERATIONS', 20, '#04141d', true, 45).setOrigin(0.5, 0.5);

    this.makeText('modalTitle', '', 38, '#4cff88', true, 45).setOrigin(0.5, 0.5);
    this.makeText('modalSub', '', 16, '#9ae8ff', false, 45).setOrigin(0.5, 0.5);
    this.makeText('modalStats', '', 16, '#e6fbff', true, 45).setOrigin(0.5, 0.5);
    this.makeText('modalCta', 'PLAY AGAIN', 19, '#04141d', true, 45).setOrigin(0.5, 0.5);

    // Floating callout text pool
    for (let i = 0; i < 16; i++) {
      const ft = this.add
        .text(0, 0, '', {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#ffffff',
          align: 'center',
        })
        .setOrigin(0.5, 0.5)
        .setDepth(32)
        .setShadow(0, 2, 'rgba(0,0,0,0.9)', 5, false, true)
        .setVisible(false);
      this.floatingTextPool.push(ft);
    }
  }

  private positionTextObjects(): void {
    const L = this.layout;
    const isTouch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    const c = L.compact;

    // Top HUD layout
    const hudMidY = L.hud.y + L.hud.h / 2;
    const integrityX = L.hud.x + 12;
    const integrityBarW = c ? 108 : 136;
    this.texts.hudIntegrityLabel
      .setFontSize(c ? 11 : 13)
      .setPosition(integrityX, hudMidY - (c ? 9 : 11));
    this.texts.hudIntegrityVal
      .setFontSize(c ? 12 : 14)
      .setPosition(integrityX + integrityBarW, hudMidY - (c ? 9 : 11));

    const energyBarW = c ? 80 : 124;
    const energyRightX = L.btnMute.x - (c ? 10 : 16);
    const energyLeftX = energyRightX - energyBarW;
    this.texts.hudEnergyLabel
      .setFontSize(c ? 11 : 13)
      .setPosition(energyLeftX, hudMidY - (c ? 9 : 11));
    this.texts.hudEnergyVal
      .setFontSize(c ? 12 : 14)
      .setPosition(energyRightX, hudMidY - (c ? 9 : 11));

    const centerLeft = integrityX + integrityBarW + 12;
    const centerRight = energyLeftX - 12;
    const centerSpan = Math.max(120, centerRight - centerLeft);
    this.texts.hudWave
      .setFontSize(c ? 13 : 16)
      .setPosition(centerLeft + centerSpan * 0.22, hudMidY);
    this.texts.hudScore
      .setFontSize(c ? 13 : 16)
      .setPosition(centerLeft + centerSpan * 0.56, hudMidY);
    this.texts.hudCombo
      .setFontSize(c ? 12 : 14)
      .setPosition(centerLeft + centerSpan * 0.86, hudMidY);

    this.texts.btnMute.setPosition(L.btnMute.x + L.btnMute.w / 2, L.btnMute.y + L.btnMute.h / 2);
    this.texts.btnPause.setPosition(L.btnPause.x + L.btnPause.w / 2, L.btnPause.y + L.btnPause.h / 2);

    // Scanner Panel
    this.texts.scannerHeader
      .setFontSize(c ? 12 : 14)
      .setPosition(L.scanner.x + L.scanner.w / 2, L.scanner.y + (c ? 13 : 18));
    this.texts.antigenName
      .setFontSize(c ? 11 : 12)
      .setPosition(L.scannerCenterX, L.scannerCenterY + L.scannerRadius * 1.2 + (c ? 8 : 12));
    this.texts.antigenSpec
      .setFontSize(c ? 13 : 15)
      .setPosition(L.scannerCenterX, L.scannerCenterY + L.scannerRadius * 1.2 + (c ? 22 : 29));
    this.texts.breachLabel
      .setFontSize(c ? 10 : 11)
      .setPosition(L.breachBar.x, L.breachBar.y - 3);
    this.texts.nextLabel
      .setFontSize(c ? 10 : 11)
      .setPosition(L.nextBox.x + 10, L.nextBox.y + (c ? 14 : 18));
    this.texts.nextSpec
      .setFontSize(c ? 11 : 13)
      .setPosition(L.nextBox.x + 10, L.nextBox.y + (c ? 33 : 44));

    // Lanes header & divert labels
    this.texts.lanesHeader
      .setFontSize(c ? 11 : 13)
      .setText(
        isTouch
          ? 'CONVEYOR SORTER  •  TAP MATCHING CELL'
          : 'CONVEYOR SORTER  •  CLICK MATCH  |  RIGHT-CLICK DIVERT'
      )
      .setPosition(L.lanesArea.x + 4, L.lanesArea.y + (c ? 11 : 15));

    L.lanes.forEach((lane, idx) => {
      this.laneDivertTexts[idx]
        .setFontSize(c ? 10 : 12)
        .setPosition(lane.divertBtn.x + lane.divertBtn.w / 2, lane.divertBtn.y + lane.divertBtn.h / 2);
    });

    // Activation Gate
    this.texts.gateHeader
      .setFontSize(c ? 12 : 14)
      .setPosition(L.gate.x + L.gate.w / 2, L.gate.y + (c ? 13 : 18));
    this.texts.helperLabel
      .setFontSize(c ? 9 : 11)
      .setPosition(L.chamberCenterX, L.gate.y + (c ? 28 : 38));
    this.texts.chamberStatus
      .setFontSize(c ? 11 : 13)
      .setPosition(L.chamberCenterX, L.btnCoStim.y - (c ? 11 : 15));

    this.texts.btnCoStim
      .setFontSize(c ? 13 : 15)
      .setPosition(L.btnCoStim.x + L.btnCoStim.w / 2, L.btnCoStim.y + L.btnCoStim.h / 2);
    this.texts.btnAbort
      .setFontSize(c ? 11 : 13)
      .setPosition(L.btnAbort.x + L.btnAbort.w / 2, L.btnAbort.y + L.btnAbort.h / 2);
    this.texts.btnZap
      .setFontSize(c ? 12 : 14)
      .setPosition(L.btnZap.x + L.btnZap.w / 2, L.btnZap.y + L.btnZap.h / 2);

    this.texts.waveBanner.setPosition(L.w / 2, L.h * 0.48);

    // Title Overlay layout
    const titleSize = Math.max(24, Math.min(48, Math.round(L.w * 0.042)));
    this.texts.titleMain.setFontSize(titleSize).setPosition(L.w / 2, L.h * 0.25);
    this.texts.titleSub.setFontSize(c ? 13 : 16).setPosition(L.w / 2, L.h * 0.34);
    this.texts.titleSteps
      .setFontSize(c ? 12 : 14)
      .setWordWrapWidth(L.w * 0.84)
      .setPosition(L.w / 2, L.h * 0.50);
    this.texts.titleHint
      .setFontSize(c ? 11 : 13)
      .setWordWrapWidth(L.w * 0.82)
      .setPosition(L.w / 2, L.h * 0.60);
    this.texts.titleBest.setFontSize(c ? 13 : 15).setPosition(L.w / 2, L.h * 0.68);

    const ctaW = Math.min(280, L.w * 0.6);
    const ctaH = c ? 48 : 56;
    this.titleCtaRect = {
      x: L.w / 2 - ctaW / 2,
      y: L.h * 0.78 - ctaH / 2,
      w: ctaW,
      h: ctaH,
    };
    this.texts.titleCta
      .setFontSize(c ? 17 : 20)
      .setPosition(L.w / 2, this.titleCtaRect.y + this.titleCtaRect.h / 2);

    // End Modal layout
    this.texts.modalTitle.setFontSize(c ? 28 : 40).setPosition(L.w / 2, L.h * 0.25);
    this.texts.modalSub.setFontSize(c ? 13 : 16).setPosition(L.w / 2, L.h * 0.35);
    this.texts.modalStats.setFontSize(c ? 14 : 17).setPosition(L.w / 2, L.h * 0.53);
    this.modalCtaRect = {
      x: L.w / 2 - ctaW / 2,
      y: L.h * 0.76 - ctaH / 2,
      w: ctaW,
      h: ctaH,
    };
    this.texts.modalCta
      .setFontSize(c ? 17 : 19)
      .setPosition(L.w / 2, this.modalCtaRect.y + this.modalCtaRect.h / 2);
  }

  private handleResize(w: number, h: number): void {
    const prevLayout = this.layout;
    this.layout = computeLayout(w, h);
    this.fitBackground();
    this.positionTextObjects();

    // Remap conveyor cell positions proportionally into new lane widths
    for (const cell of this.cells) {
      const oldLane = prevLayout.lanes[cell.lane];
      const newLane = this.layout.lanes[cell.lane];
      if (oldLane && newLane) {
        const span = Math.max(1, oldLane.gateX - oldLane.spawnX);
        const t = Phaser.Math.Clamp((cell.x - oldLane.spawnX) / span, 0, 1);
        cell.x = newLane.spawnX + t * (newLane.gateX - newLane.spawnX);
        cell.y = newLane.centerY;
      }
    }
  }

  private setupInputs(): void {
    // Disable browser context menu so right-click cleanly diverts cells
    this.input.mouse?.disableContextMenu();

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.paused) {
        this.hoveredCellId = null;
        return;
      }
      const hit = this.findCellAt(pointer.x, pointer.y);
      this.hoveredCellId = hit ? hit.id : null;
      if (hit) {
        this.selectedLane = hit.lane;
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      gameAudio.unlockAndStartBgm();

      const px = pointer.x;
      const py = pointer.y;

      if (this.screen === 'title') {
        // Clicking Start CTA or anywhere on canvas starts operations cleanly
        if (pointInRect(px, py, this.titleCtaRect) || py > this.layout.h * 0.15) {
          this.startNewRun();
        }
        return;
      }

      if (this.screen === 'gameover' || this.screen === 'victory') {
        if (pointInRect(px, py, this.modalCtaRect)) {
          this.startNewRun();
        }
        return;
      }

      // Mute / Pause buttons
      if (pointInRect(px, py, this.layout.btnMute)) {
        gameAudio.toggleMute();
        gameAudio.play('click', { volume: 0.6 });
        return;
      }
      if (pointInRect(px, py, this.layout.btnPause)) {
        this.paused = !this.paused;
        gameAudio.play('click', { volume: 0.6 });
        return;
      }

      if (this.paused) {
        this.paused = false;
        gameAudio.play('click', { volume: 0.6 });
        return;
      }

      // Activation Gate buttons
      if (pointInRect(px, py, this.layout.btnCoStim)) {
        this.confirmCoStimulation();
        return;
      }
      if (pointInRect(px, py, this.layout.btnAbort)) {
        this.abortOrDivert();
        return;
      }
      if (pointInRect(px, py, this.layout.btnZap)) {
        this.triggerAutoCorrectZap();
        return;
      }

      // Per-lane Divert Gate buttons
      for (const lane of this.layout.lanes) {
        if (pointInRect(px, py, lane.divertBtn)) {
          this.selectedLane = lane.index;
          this.divertFrontCellInLane(lane.index);
          return;
        }
      }

      // Conveyor cells
      const hitCell = this.findCellAt(px, py);
      if (hitCell) {
        this.selectedLane = hitCell.lane;
        if (pointer.rightButtonDown()) {
          this.divertCell(hitCell);
        } else {
          this.selectCellForChamber(hitCell);
        }
        return;
      }

      // Clicking empty lane selects that lane for keyboard/quick divert
      for (const lane of this.layout.lanes) {
        if (pointInRect(px, py, lane.track)) {
          this.selectedLane = lane.index;
          return;
        }
      }
    });

    // Keyboard controls
    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      gameAudio.unlockAndStartBgm();

      if (this.screen === 'title') {
        if (ev.code === 'Enter' || ev.code === 'Space') {
          this.startNewRun();
        }
        return;
      }

      if (this.screen === 'gameover' || this.screen === 'victory') {
        if (ev.code === 'Enter' || ev.code === 'Space' || ev.code === 'KeyR') {
          this.startNewRun();
        }
        return;
      }

      if (ev.code === 'KeyP' || ev.code === 'Escape') {
        this.paused = !this.paused;
        gameAudio.play('click', { volume: 0.6 });
        return;
      }
      if (ev.code === 'KeyM') {
        gameAudio.toggleMute();
        return;
      }
      if (this.paused) return;

      if (ev.code === 'ArrowUp' || ev.code === 'KeyW') {
        this.selectedLane = (this.selectedLane + GAME_CONSTANTS.LANE_COUNT - 1) % GAME_CONSTANTS.LANE_COUNT;
        gameAudio.play('click', { volume: 0.35, rate: 1.2 });
      } else if (ev.code === 'ArrowDown' || ev.code === 'KeyS') {
        this.selectedLane = (this.selectedLane + 1) % GAME_CONSTANTS.LANE_COUNT;
        gameAudio.play('click', { volume: 0.35, rate: 1.05 });
      } else if (ev.code === 'Digit1') {
        this.selectedLane = 0;
        this.selectFrontCellInLane(0);
      } else if (ev.code === 'Digit2') {
        this.selectedLane = 1;
        this.selectFrontCellInLane(1);
      } else if (ev.code === 'Digit3') {
        this.selectedLane = 2;
        this.selectFrontCellInLane(2);
      } else if (ev.code === 'Space' || ev.code === 'Enter') {
        if (this.chamber) {
          this.confirmCoStimulation();
        } else {
          this.selectFrontCellInLane(this.selectedLane);
        }
      } else if (ev.code === 'KeyX' || ev.code === 'Backspace' || ev.code === 'KeyQ') {
        this.abortOrDivert();
      } else if (ev.code === 'KeyE' || ev.code === 'KeyZ') {
        this.triggerAutoCorrectZap();
      }
    });
  }

  private pollHardwareGamepad(dt: number): void {
    if (this.gamepadCooldown > 0) {
      this.gamepadCooldown = Math.max(0, this.gamepadCooldown - dt);
    }
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = Array.from(pads).find((p) => p && p.connected);
    if (!pad || this.gamepadCooldown > 0) return;

    const btnA = pad.buttons[0]?.pressed;
    const btnB = pad.buttons[1]?.pressed;
    const btnX = pad.buttons[2]?.pressed;
    const btnY = pad.buttons[3]?.pressed;
    const btnStart = pad.buttons[9]?.pressed;
    const dpadUp = pad.buttons[12]?.pressed || (pad.axes[1] ?? 0) < -0.55;
    const dpadDown = pad.buttons[13]?.pressed || (pad.axes[1] ?? 0) > 0.55;

    if (this.screen === 'title' || this.screen === 'gameover' || this.screen === 'victory') {
      if (btnA || btnStart) {
        gameAudio.unlockAndStartBgm();
        this.startNewRun();
        this.gamepadCooldown = 0.28;
      }
      return;
    }

    if (dpadUp) {
      this.selectedLane = (this.selectedLane + GAME_CONSTANTS.LANE_COUNT - 1) % GAME_CONSTANTS.LANE_COUNT;
      this.gamepadCooldown = 0.18;
    } else if (dpadDown) {
      this.selectedLane = (this.selectedLane + 1) % GAME_CONSTANTS.LANE_COUNT;
      this.gamepadCooldown = 0.18;
    } else if (btnA) {
      if (this.chamber) this.confirmCoStimulation();
      else this.selectFrontCellInLane(this.selectedLane);
      this.gamepadCooldown = 0.22;
    } else if (btnB) {
      this.abortOrDivert();
      this.gamepadCooldown = 0.22;
    } else if (btnX || btnY) {
      this.triggerAutoCorrectZap();
      this.gamepadCooldown = 0.28;
    }
  }

  private seedTitleBackgroundCells(): void {
    this.cells = [];
    const cfg = WAVE_CONFIGS[0];
    this.activeBlueprint = this.createBlueprint(cfg);
    this.nextBlueprint = this.createBlueprint(cfg);
    for (let lane = 0; lane < GAME_CONSTANTS.LANE_COUNT; lane++) {
      const l = this.layout.lanes[lane];
      for (let k = 0; k < 2; k++) {
        const x = l.spawnX + (l.gateX - l.spawnX) * (0.2 + k * 0.42 + lane * 0.08);
        this.cells.push({
          id: this.nextEntityId++,
          lane,
          x: Math.min(l.gateX - 10, x),
          y: l.centerY,
          kind: Math.random() < 0.5 ? 'B-Cell' : 'T-Cell',
          receptor: this.randomReceptor(cfg),
          clogged: false,
          pulsePhase: Math.random() * Math.PI * 2,
          scale: 1,
        });
      }
    }
  }

  public startNewRun(): void {
    gameAudio.unlockAndStartBgm();
    gameAudio.play('activate', { volume: 0.7 });

    this.screen = 'playing';
    this.paused = false;
    this.score = 0;
    this.integrity = GAME_CONSTANTS.MAX_INTEGRITY;
    this.energy = 35;
    this.waveIndex = 0;
    this.waveClears = 0;
    this.combo = 0;
    this.clonesLaunched = 0;
    this.matchesAttempted = 0;
    this.matchesCorrect = 0;
    this.cells = [];
    this.chamber = null;
    this.clonalWaves = [];
    this.sparks = [];
    this.callouts = [];
    this.zapArcs = [];
    this.spawnTimer = 0.35;
    this.selectedLane = 1;

    const cfg = this.currentWaveConfig();
    this.activeBlueprint = this.createBlueprint(cfg);
    this.nextBlueprint = this.createBlueprint(cfg);

    // Spawn 3 starter cells immediately so gameplay feels responsive on frame 1
    this.spawnCell(0, true);
    this.spawnCell(1, false);
    this.spawnCell(2, false);

    this.showWaveBanner(`WAVE 1  •  ${cfg.title}`);
    this.syncWindowState();
  }

  private currentWaveConfig(): WaveConfig {
    return WAVE_CONFIGS[Math.min(this.waveIndex, WAVE_CONFIGS.length - 1)];
  }

  private randomReceptor(cfg: WaveConfig): ReceptorSpec {
    const shape = cfg.shapes[Math.floor(Math.random() * cfg.shapes.length)];
    const color = cfg.colors[Math.floor(Math.random() * cfg.colors.length)];
    return { shape, color };
  }

  private receptorsMatch(a: ReceptorSpec, b: ReceptorSpec): boolean {
    return a.shape === b.shape && a.color === b.color;
  }

  private createBlueprint(cfg: WaveConfig): AntigenBlueprint {
    const receptor = this.randomReceptor(cfg);
    const prefix = PATHOGEN_PREFIXES[Math.floor(Math.random() * PATHOGEN_PREFIXES.length)];
    return {
      id: this.nextEntityId++,
      receptor,
      name: `${prefix}-${10 + Math.floor(Math.random() * 89)}`,
      breachTime: cfg.breachSeconds,
      maxBreachTime: cfg.breachSeconds,
    };
  }

  private spawnCell(forcedLane?: number, forceMatch = false): void {
    const cfg = this.currentWaveConfig();
    // Pick least crowded lane if not forced
    let laneIdx = forcedLane ?? Math.floor(Math.random() * GAME_CONSTANTS.LANE_COUNT);
    if (forcedLane === undefined) {
      const counts = [0, 1, 2].map((i) => this.cells.filter((c) => c.lane === i).length);
      const minCount = Math.min(...counts);
      const candidates = [0, 1, 2].filter((i) => counts[i] === minCount);
      laneIdx = candidates[Math.floor(Math.random() * candidates.length)];
    }

    const lane = this.layout.lanes[laneIdx];
    // Prevent overlapping spawn if lane is clogged all the way back
    const nearSpawn = this.cells.some(
      (c) => c.lane === laneIdx && c.x < lane.spawnX + lane.cellRadius * 2.3
    );
    if (nearSpawn) return;

    // Ensure player always gets matching cells at a fair cadence
    const hasMatchOnBelt =
      this.activeBlueprint !== null &&
      this.cells.some((c) => this.receptorsMatch(c.receptor, this.activeBlueprint!.receptor));

    let receptor: ReceptorSpec;
    if (
      this.activeBlueprint &&
      (forceMatch || (!hasMatchOnBelt && Math.random() < 0.72) || Math.random() < cfg.matchBias)
    ) {
      receptor = { ...this.activeBlueprint.receptor };
    } else {
      receptor = this.randomReceptor(cfg);
    }

    const kind: CellKind = Math.random() < 0.52 ? 'B-Cell' : 'T-Cell';
    this.cells.push({
      id: this.nextEntityId++,
      lane: laneIdx,
      x: lane.spawnX,
      y: lane.centerY,
      kind,
      receptor,
      clogged: false,
      pulsePhase: Math.random() * Math.PI * 2,
      scale: 0.4,
    });
  }

  private findCellAt(px: number, py: number): ConveyorCell | null {
    for (let i = this.cells.length - 1; i >= 0; i--) {
      const cell = this.cells[i];
      const r = this.layout.lanes[cell.lane].cellRadius * 1.25;
      const dx = px - cell.x;
      const dy = py - cell.y;
      if (dx * dx + dy * dy <= r * r) {
        return cell;
      }
    }
    return null;
  }

  private selectFrontCellInLane(laneIdx: number): boolean {
    const inLane = this.cells
      .filter((c) => c.lane === laneIdx)
      .sort((a, b) => b.x - a.x);
    if (inLane.length === 0) return false;
    return this.selectCellForChamber(inLane[0]);
  }

  private selectCellForChamber(cell: ConveyorCell): boolean {
    if (this.screen !== 'playing' || !this.activeBlueprint) return false;

    // Remove cell from conveyor
    const idx = this.cells.findIndex((c) => c.id === cell.id);
    if (idx !== -1) {
      this.cells.splice(idx, 1);
    }

    const isMatch = this.receptorsMatch(cell.receptor, this.activeBlueprint.receptor);
    this.chamber = {
      cell,
      isMatch,
      dockProgress: 0,
      mismatchWarningTimer: isMatch ? 0 : 1.0,
    };

    const colorHex = RECEPTOR_COLORS[cell.receptor.color].hex;
    this.spawnSparks(cell.x, cell.y, colorHex, 10);
    this.spawnSparks(this.layout.chamberCenterX, this.layout.chamberCenterY, isMatch ? 0x4cff88 : 0xff3b5c, 12);

    if (isMatch) {
      gameAudio.play('lock', { volume: 0.85 });
      this.addCallout(
        this.layout.chamberCenterX,
        this.layout.chamberCenterY - this.layout.chamberRadius - 12,
        'LOCKED! CO-STIMULATE',
        '#4cff88',
        1.0
      );
      navigator.vibrate?.(12);
    } else {
      gameAudio.play('click', { volume: 0.75, rate: 0.75 });
      this.addCallout(
        this.layout.chamberCenterX,
        this.layout.chamberCenterY - this.layout.chamberRadius - 12,
        'MISMATCH! ABORT',
        '#ff6b81',
        1.0
      );
    }

    this.syncWindowState();
    return true;
  }

  public confirmCoStimulation(): boolean {
    if (this.screen !== 'playing' || this.paused || !this.chamber || !this.activeBlueprint) {
      return false;
    }

    const slot = this.chamber;
    this.chamber = null;
    this.matchesAttempted++;

    if (slot.isMatch) {
      // Mandatory Step 2 verified -> Exponential Clonal Expansion!
      this.matchesCorrect++;
      this.combo++;
      const waveMultiplier = this.waveIndex + 1;
      const points = Math.round((150 + this.combo * 45) * (1 + (waveMultiplier - 1) * 0.25));
      this.score += points;
      this.energy = Math.min(GAME_CONSTANTS.MAX_ENERGY, this.energy + GAME_CONSTANTS.MATCH_ENERGY_GAIN);
      const clones = 16; // 1 -> 2 -> 4 -> 8 -> 16 exponential expansion
      this.clonesLaunched += clones;

      // Small integrity recovery on 3+ combo streak
      if (this.combo >= 3 && this.integrity < GAME_CONSTANTS.MAX_INTEGRITY) {
        this.integrity = Math.min(GAME_CONSTANTS.MAX_INTEGRITY, this.integrity + 5);
      }

      this.flashColor = RECEPTOR_COLORS[slot.cell.receptor.color].hex;
      this.flashAlpha = 0.28;
      gameAudio.play('activate', { volume: 0.85 });
      gameAudio.play('clonal', { volume: 0.75 });
      navigator.vibrate?.([15, 25, 20]);

      this.spawnSparks(
        this.layout.chamberCenterX,
        this.layout.chamberCenterY,
        RECEPTOR_COLORS[slot.cell.receptor.color].hex,
        24
      );
      this.addCallout(
        this.layout.chamberCenterX,
        this.layout.chamberCenterY - 10,
        `16x CLONAL SURGE! +${points}`,
        RECEPTOR_COLORS[slot.cell.receptor.color].css,
        1.15
      );

      this.launchClonalExpansionWave(slot.cell.receptor);
      this.advancePathogenClear();
      this.persistRecords();
      this.syncWindowState();
      return true;
    } else {
      // AUTOIMMUNE FIRING PENALTY!
      this.combo = 0;
      this.applyIntegrityDamage(GAME_CONSTANTS.AUTOIMMUNE_PENALTY, 'AUTOIMMUNE FIRE! -20%');
      this.syncWindowState();
      return false;
    }
  }

  private launchClonalExpansionWave(receptor: ReceptorSpec): void {
    const particles: ClonalParticle[] = [];
    // Generations: 1, 2, 4, 8 -> 15 surging clones + 1 origin = 16x visual wave
    const generations = [1, 2, 4, 8];
    let delayBase = 0;
    for (const gen of generations) {
      for (let i = 0; i < gen; i++) {
        const spread = gen === 1 ? 0 : ((i / (gen - 1)) - 0.5) * 140;
        particles.push({
          x: this.layout.chamberCenterX,
          y: this.layout.chamberCenterY,
          vx: 0,
          vy: 0,
          delay: delayBase + i * 0.015,
          generation: gen,
          progress: 0,
          curveOffset: spread,
          alive: true,
        });
      }
      delayBase += 0.085;
    }

    this.clonalWaves.push({
      id: this.nextEntityId++,
      color: receptor.color,
      shape: receptor.shape,
      startX: this.layout.chamberCenterX,
      startY: this.layout.chamberCenterY,
      targetX: this.layout.scannerCenterX,
      targetY: this.layout.scannerCenterY,
      elapsed: 0,
      duration: 0.72,
      clonesSpawned: 16,
      particles,
      resolved: false,
    });
  }

  private advancePathogenClear(): void {
    const cfg = this.currentWaveConfig();
    this.waveClears++;

    if (this.waveClears >= cfg.targetClears) {
      if (this.waveIndex + 1 >= WAVE_CONFIGS.length) {
        // VICTORY!
        this.screen = 'victory';
        this.score += this.integrity * 10;
        gameAudio.play('wave', { volume: 0.9 });
        this.persistRecords();
        return;
      }
      // Next wave
      this.waveIndex++;
      this.waveClears = 0;
      const nextCfg = this.currentWaveConfig();
      this.activeBlueprint = this.createBlueprint(nextCfg);
      this.nextBlueprint = this.createBlueprint(nextCfg);
      this.energy = Math.min(GAME_CONSTANTS.MAX_ENERGY, this.energy + 20);
      gameAudio.play('wave', { volume: 0.85 });
      this.showWaveBanner(`WAVE ${nextCfg.wave}  •  ${nextCfg.title}`);
      // Ensure a fresh matching cell enters quickly
      this.spawnCell(undefined, true);
    } else {
      this.activeBlueprint = this.nextBlueprint ?? this.createBlueprint(cfg);
      this.nextBlueprint = this.createBlueprint(cfg);
    }
  }

  private abortOrDivert(): void {
    if (this.chamber) {
      this.spawnSparks(this.layout.chamberCenterX, this.layout.chamberCenterY, 0x7eb7cc, 10);
      this.chamber = null;
      gameAudio.play('divert', { volume: 0.7 });
      this.addCallout(
        this.layout.chamberCenterX,
        this.layout.chamberCenterY,
        'EJECTED SAFELY',
        '#9ae8ff',
        0.95
      );
      this.syncWindowState();
      return;
    }
    this.divertFrontCellInLane(this.selectedLane);
  }

  private divertFrontCellInLane(laneIdx: number): void {
    const inLane = this.cells
      .filter((c) => c.lane === laneIdx)
      .sort((a, b) => b.x - a.x);
    if (inLane.length === 0) return;
    this.divertCell(inLane[0]);
  }

  private divertCell(cell: ConveyorCell): void {
    const idx = this.cells.findIndex((c) => c.id === cell.id);
    if (idx === -1) return;
    this.cells.splice(idx, 1);

    const isMatch =
      this.activeBlueprint !== null &&
      this.receptorsMatch(cell.receptor, this.activeBlueprint.receptor);

    if (!isMatch) {
      this.energy = Math.min(GAME_CONSTANTS.MAX_ENERGY, this.energy + GAME_CONSTANTS.DIVERT_ENERGY_GAIN);
      this.score += 15;
      this.addCallout(cell.x, cell.y - 12, '+6% ENERGY', '#00f5ff', 0.85);
    } else {
      this.addCallout(cell.x, cell.y - 12, 'DIVERTED', '#ffd147', 0.85);
    }

    this.spawnSparks(cell.x, cell.y, 0xff9d00, 10);
    gameAudio.play('divert', { volume: 0.7 });
    this.syncWindowState();
  }

  public triggerAutoCorrectZap(): boolean {
    if (this.screen !== 'playing' || this.paused) return false;
    if (this.energy < GAME_CONSTANTS.ZAP_COST || !this.activeBlueprint) {
      gameAudio.play('click', { volume: 0.45, rate: 0.65 });
      return false;
    }

    this.energy -= GAME_CONSTANTS.ZAP_COST;
    gameAudio.play('zap', { volume: 0.9 });
    this.flashColor = 0xffd147;
    this.flashAlpha = 0.24;
    this.shakeTimer = 0.22;
    navigator.vibrate?.([20, 20, 30]);

    // Find a matching cell on any lane (or synthesize one cleanly if none currently on belt)
    let matchedCell: ConveyorCell | null = null;
    const removedCells: ConveyorCell[] = [];

    for (const cell of this.cells) {
      if (!matchedCell && this.receptorsMatch(cell.receptor, this.activeBlueprint.receptor)) {
        matchedCell = cell;
      } else {
        removedCells.push(cell);
      }
    }

    // Create electric zap arcs from gate across all cleared cells
    for (const lane of this.layout.lanes) {
      const pts: Array<{ x: number; y: number }> = [];
      const steps = 7;
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        pts.push({
          x: lane.track.x + lane.track.w * t,
          y: lane.centerY + (s === 0 || s === steps ? 0 : (Math.random() - 0.5) * 24),
        });
      }
      this.zapArcs.push({ points: pts, life: 0.34, maxLife: 0.34, color: 0x00f5ff });
    }

    for (const rc of removedCells) {
      this.spawnSparks(rc.x, rc.y, 0xffd147, 7);
    }

    // Clear all non-matching cloggers
    this.cells = [];

    if (!matchedCell) {
      matchedCell = {
        id: this.nextEntityId++,
        lane: 1,
        x: this.layout.lanes[1].gateX,
        y: this.layout.lanes[1].centerY,
        kind: 'B-Cell',
        receptor: { ...this.activeBlueprint.receptor },
        clogged: false,
        pulsePhase: 0,
        scale: 1,
      };
    }

    // Pull matched cell straight into Step 1 Lock-In!
    this.chamber = {
      cell: matchedCell,
      isMatch: true,
      dockProgress: 0.4,
      mismatchWarningTimer: 0,
    };

    this.addCallout(
      this.layout.lanesArea.x + this.layout.lanesArea.w / 2,
      this.layout.lanesArea.y + this.layout.lanesArea.h / 2,
      'AUTO-ZAP CLEAR! LOCKED IN',
      '#ffd147',
      1.2
    );

    this.syncWindowState();
    return true;
  }

  private applyIntegrityDamage(amount: number, reason: string): void {
    this.integrity = Math.max(0, this.integrity - amount);
    this.flashColor = PALETTE.danger;
    this.flashAlpha = 0.36;
    this.shakeTimer = 0.34;
    gameAudio.play('error', { volume: 0.85 });
    navigator.vibrate?.([35, 30, 50]);

    this.addCallout(this.layout.w * 0.5, this.layout.h * 0.38, reason, '#ff3b5c', 1.2);

    if (this.integrity <= 0) {
      this.screen = 'gameover';
      this.persistRecords();
    }
  }

  private showWaveBanner(text: string): void {
    this.waveBannerText = text;
    this.waveBannerTimer = 2.0;
  }

  private spawnSparks(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 60 + Math.random() * 190;
      const life = 0.25 + Math.random() * 0.35;
      this.sparks.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        life,
        maxLife: life,
        color,
        size: 2 + Math.random() * 3.5,
      });
    }
  }

  private addCallout(x: number, y: number, text: string, color: string, scale = 1): void {
    const margin = this.layout.compact ? 115 : 140;
    const clampedX = Phaser.Math.Clamp(x, margin, Math.max(margin, this.layout.w - margin));
    const adjScale = this.layout.compact ? scale * 0.82 : scale;
    this.callouts.push({
      x: clampedX,
      y,
      vy: -42,
      text,
      color,
      life: 1.05,
      maxLife: 1.05,
      scale: adjScale,
    });
  }

  public stepSimulation(dt: number): void {
    this.elapsedSec += dt;
    this.pollHardwareGamepad(dt);

    // Ambient plasma motion
    for (const d of this.ambientDots) {
      d.x += d.speed * dt;
      if (d.x > 1.04) d.x = -0.04;
    }

    if (this.flashAlpha > 0) {
      this.flashAlpha = Math.max(0, this.flashAlpha - dt * 1.4);
    }
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
    }
    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
    }

    // Update particles & FX regardless of pause
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.vx *= 0.94;
      s.vy *= 0.94;
      s.life -= dt;
      if (s.life <= 0) this.sparks.splice(i, 1);
    }

    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.y += c.vy * dt;
      c.life -= dt;
      if (c.life <= 0) this.callouts.splice(i, 1);
    }

    for (let i = this.zapArcs.length - 1; i >= 0; i--) {
      this.zapArcs[i].life -= dt;
      if (this.zapArcs[i].life <= 0) this.zapArcs.splice(i, 1);
    }

    for (let i = this.clonalWaves.length - 1; i >= 0; i--) {
      const cw = this.clonalWaves[i];
      cw.elapsed += dt;
      let anyAlive = false;
      for (const p of cw.particles) {
        if (!p.alive) continue;
        if (cw.elapsed < p.delay) {
          anyAlive = true;
          continue;
        }
        p.progress = Math.min(1, (cw.elapsed - p.delay) / cw.duration);
        const t = p.progress;
        const ease = 1 - Math.pow(1 - t, 3);
        // Parabolic arc from Launch Bay to Antigen Scanner
        const midX = (cw.startX + cw.targetX) * 0.5;
        const midY = (cw.startY + cw.targetY) * 0.5 + p.curveOffset;
        p.x = (1 - ease) * (1 - ease) * cw.startX + 2 * (1 - ease) * ease * midX + ease * ease * cw.targetX;
        p.y = (1 - ease) * (1 - ease) * cw.startY + 2 * (1 - ease) * ease * midY + ease * ease * cw.targetY;
        if (p.progress >= 1) {
          p.alive = false;
          this.spawnSparks(cw.targetX, cw.targetY, RECEPTOR_COLORS[cw.color].hex, 3);
        } else {
          anyAlive = true;
        }
      }
      if (!anyAlive) {
        this.clonalWaves.splice(i, 1);
      }
    }

    // Gentle conveyor preview motion on title screen
    if (this.screen === 'title') {
      this.scrollOffset = (this.scrollOffset + dt * 42) % 36;
      for (const cell of this.cells) {
        const lane = this.layout.lanes[cell.lane];
        cell.pulsePhase += dt;
        cell.x += (lane.gateX - lane.spawnX) * 0.1 * dt;
        if (cell.x > lane.gateX) cell.x = lane.spawnX;
      }
      return;
    }

    if (this.screen !== 'playing' || this.paused) return;

    const cfg = this.currentWaveConfig();
    this.scrollOffset = (this.scrollOffset + dt * (50 + this.waveIndex * 14)) % 36;

    // Chamber docking animation
    if (this.chamber) {
      this.chamber.dockProgress = Math.min(1, this.chamber.dockProgress + dt * 4.5);
    }

    // Spawn incoming naive cells
    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0) {
      this.spawnCell();
      this.spawnTimer = cfg.spawnInterval;
    }

    // Advance cells along each conveyor lane with clog stacking at the gate
    for (let laneIdx = 0; laneIdx < GAME_CONSTANTS.LANE_COUNT; laneIdx++) {
      const lane = this.layout.lanes[laneIdx];
      const laneSpan = Math.max(80, lane.gateX - lane.spawnX);
      const laneCells = this.cells
        .filter((c) => c.lane === laneIdx)
        .sort((a, b) => b.x - a.x); // Front-most first

      const spacing = Math.max(lane.cellRadius * 2.25, laneSpan * GAME_CONSTANTS.CELL_SPACING_NORM);

      for (let i = 0; i < laneCells.length; i++) {
        const cell = laneCells[i];
        cell.pulsePhase += dt;
        cell.scale = Math.min(1, cell.scale + dt * 5);

        const maxAllowedX = i === 0 ? lane.gateX : laneCells[i - 1].x - spacing;
        const speedPx = laneSpan * cfg.conveyorSpeed;
        const nextX = cell.x + speedPx * dt;

        if (nextX >= maxAllowedX) {
          cell.x = maxAllowedX;
          cell.clogged = i === 0 || laneCells[i - 1].clogged;
        } else {
          cell.x = nextX;
          cell.clogged = false;
        }
      }
    }

    // Pathogen breach countdown
    if (this.activeBlueprint) {
      this.activeBlueprint.breachTime -= dt;
      if (this.activeBlueprint.breachTime <= 0) {
        this.combo = 0;
        this.applyIntegrityDamage(GAME_CONSTANTS.BREACH_PENALTY, 'PATHOGEN BREACH! -20%');
        if (this.screen === 'playing') {
          this.activeBlueprint = this.nextBlueprint ?? this.createBlueprint(cfg);
          this.nextBlueprint = this.createBlueprint(cfg);
        }
      }
    }

    this.syncWindowState();
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.stepSimulation(dt);
    this.renderFrame();
  }

  private renderFrame(): void {
    const L = this.layout;
    const g = this.worldGfx;
    const fx = this.fxGfx;
    const ov = this.overlayGfx;
    g.clear();
    fx.clear();
    ov.clear();

    // Camera micro-shake offset for impacts
    const shakeX = this.shakeTimer > 0 ? (Math.random() - 0.5) * 10 * (this.shakeTimer / 0.34) : 0;
    const shakeY = this.shakeTimer > 0 ? (Math.random() - 0.5) * 10 * (this.shakeTimer / 0.34) : 0;
    g.setPosition(shakeX, shakeY);

    // Subtle ambient plasma dots
    for (const d of this.ambientDots) {
      g.fillStyle(0x00f5ff, d.alpha);
      g.fillCircle(d.x * L.w, d.y * L.h, d.r);
    }

    this.drawHud(g);
    this.drawScannerPanel(g);
    this.drawConveyorLanes(g);
    this.drawActivationGate(g);
    this.drawFx(fx);
    this.drawOverlays(ov);
  }

  private drawPanel(
    g: Phaser.GameObjects.Graphics,
    r: Rect,
    borderColor: number = PALETTE.panelBorder,
    fillAlpha = 0.84
  ): void {
    g.fillStyle(PALETTE.panelBg, fillAlpha);
    g.fillRoundedRect(r.x, r.y, r.w, r.h, 10);
    g.lineStyle(1.8, borderColor, 0.85);
    g.strokeRoundedRect(r.x, r.y, r.w, r.h, 10);
  }

  private drawHud(g: Phaser.GameObjects.Graphics): void {
    const L = this.layout;
    const c = L.compact;
    this.drawPanel(g, L.hud, 0x1b5a7a, 0.9);

    const hudMidY = L.hud.y + L.hud.h / 2;
    const integrityX = L.hud.x + 12;
    const integrityBarW = c ? 108 : 136;
    const barH = c ? 8 : 10;
    const barY = hudMidY + (c ? 4 : 6);

    // Integrity Bar
    g.fillStyle(0x05111b, 0.95);
    g.fillRoundedRect(integrityX, barY, integrityBarW, barH, 4);
    const intRatio = Phaser.Math.Clamp(this.integrity / GAME_CONSTANTS.MAX_INTEGRITY, 0, 1);
    const intColor = intRatio > 0.5 ? PALETTE.success : intRatio > 0.25 ? PALETTE.gold : PALETTE.danger;
    if (intRatio > 0) {
      g.fillStyle(intColor, 0.95);
      g.fillRoundedRect(integrityX, barY, Math.max(4, integrityBarW * intRatio), barH, 4);
    }

    // Energy Bar
    const energyBarW = c ? 80 : 124;
    const energyLeftX = L.btnMute.x - (c ? 10 : 16) - energyBarW;
    g.fillStyle(0x05111b, 0.95);
    g.fillRoundedRect(energyLeftX, barY, energyBarW, barH, 4);
    const engRatio = Phaser.Math.Clamp(this.energy / GAME_CONSTANTS.MAX_ENERGY, 0, 1);
    const zapReady = this.energy >= GAME_CONSTANTS.ZAP_COST;
    if (engRatio > 0) {
      g.fillStyle(zapReady ? PALETTE.gold : 0x00f5ff, 0.95);
      g.fillRoundedRect(energyLeftX, barY, Math.max(4, energyBarW * engRatio), barH, 4);
    }
    // 50% threshold tick on energy bar
    g.lineStyle(1.5, 0xffffff, 0.7);
    g.beginPath();
    g.moveTo(energyLeftX + energyBarW * 0.5, barY - 2);
    g.lineTo(energyLeftX + energyBarW * 0.5, barY + barH + 2);
    g.strokePath();

    // Mute & Pause buttons
    const drawIconBtn = (r: Rect, active: boolean) => {
      g.fillStyle(active ? 0x164966 : 0x0b2334, 0.95);
      g.fillRoundedRect(r.x, r.y, r.w, r.h, 7);
      g.lineStyle(1.5, active ? 0x00f5ff : 0x245e7d, 0.9);
      g.strokeRoundedRect(r.x, r.y, r.w, r.h, 7);
    };
    drawIconBtn(L.btnMute, !gameAudio.isMuted());
    drawIconBtn(L.btnPause, this.paused);

    // Update HUD text values
    const cfg = this.currentWaveConfig();
    this.texts.hudIntegrityVal
      .setText(`${Math.round(this.integrity)}%`)
      .setColor(intRatio > 0.5 ? PALETTE.successCss : intRatio > 0.25 ? PALETTE.goldCss : PALETTE.dangerCss);
    this.texts.hudWave.setText(`W${cfg.wave}/${WAVE_CONFIGS.length}  (${this.waveClears}/${cfg.targetClears})`);
    this.texts.hudScore.setText(`SCORE ${this.score}`);
    this.texts.hudCombo.setText(this.combo > 1 ? `COMBO x${this.combo}` : 'COMBO x1');
    this.texts.hudEnergyVal
      .setText(`${Math.round(this.energy)}%`)
      .setColor(zapReady ? PALETTE.goldCss : '#00f5ff');
    this.texts.btnMute.setText(gameAudio.isMuted() ? 'OFF' : 'SFX');
    this.texts.btnPause.setText(this.paused ? '▶' : 'II');
  }

  private drawScannerPanel(g: Phaser.GameObjects.Graphics): void {
    const L = this.layout;
    const bp = this.activeBlueprint;
    const dangerRatio = bp ? 1 - bp.breachTime / bp.maxBreachTime : 0;

    this.drawPanel(
      g,
      L.scanner,
      dangerRatio > 0.72 ? PALETTE.danger : 0x1b6685,
      0.86
    );

    if (bp) {
      drawAntigenBlueprint(
        g,
        L.scannerCenterX,
        L.scannerCenterY,
        L.scannerRadius,
        bp.receptor.shape,
        bp.receptor.color,
        this.elapsedSec,
        dangerRatio
      );

      const colorInfo = RECEPTOR_COLORS[bp.receptor.color];
      const shapeInfo = RECEPTOR_SHAPES[bp.receptor.shape];
      this.texts.antigenName.setText(bp.name);
      this.texts.antigenSpec.setText(`${colorInfo.label} ${shapeInfo.label}`).setColor(colorInfo.css);

      // Breach countdown bar
      g.fillStyle(0x05111b, 0.95);
      g.fillRoundedRect(L.breachBar.x, L.breachBar.y, L.breachBar.w, L.breachBar.h, 5);
      const remainRatio = Phaser.Math.Clamp(bp.breachTime / bp.maxBreachTime, 0, 1);
      const barCol = remainRatio > 0.45 ? 0x00f5ff : remainRatio > 0.25 ? PALETTE.gold : PALETTE.danger;
      g.fillStyle(barCol, 0.95);
      g.fillRoundedRect(
        L.breachBar.x,
        L.breachBar.y,
        Math.max(4, L.breachBar.w * remainRatio),
        L.breachBar.h,
        5
      );
    }

    // Next queued preview box
    g.fillStyle(0x05131f, 0.9);
    g.fillRoundedRect(L.nextBox.x, L.nextBox.y, L.nextBox.w, L.nextBox.h, 8);
    g.lineStyle(1.3, 0x184863, 0.85);
    g.strokeRoundedRect(L.nextBox.x, L.nextBox.y, L.nextBox.w, L.nextBox.h, 8);

    if (this.nextBlueprint) {
      const nb = this.nextBlueprint;
      const cInfo = RECEPTOR_COLORS[nb.receptor.color];
      const sInfo = RECEPTOR_SHAPES[nb.receptor.shape];
      this.texts.nextSpec.setText(`${cInfo.label} ${sInfo.label}`).setColor(cInfo.css);
      drawReceptorShape(
        g,
        nb.receptor.shape,
        nb.receptor.color,
        L.nextBox.x + L.nextBox.w - (L.compact ? 22 : 28),
        L.nextBox.y + L.nextBox.h / 2,
        L.compact ? 13 : 17,
        { hollow: true, glow: true }
      );
    }
  }

  private drawConveyorLanes(g: Phaser.GameObjects.Graphics): void {
    const L = this.layout;

    for (const lane of L.lanes) {
      const isSelected = lane.index === this.selectedLane && this.screen === 'playing';
      const cloggedCount = this.cells.filter((c) => c.lane === lane.index && c.clogged).length;
      const isClogged = cloggedCount > 0;

      // Track background
      g.fillStyle(PALETTE.laneBg, 0.88);
      g.fillRoundedRect(lane.track.x, lane.track.y, lane.track.w, lane.track.h, 9);
      const borderCol = isClogged ? PALETTE.laneClog : isSelected ? 0x00f5ff : PALETTE.laneBorder;
      g.lineStyle(isSelected || isClogged ? 2.2 : 1.4, borderCol, isSelected || isClogged ? 0.95 : 0.7);
      g.strokeRoundedRect(lane.track.x, lane.track.y, lane.track.w, lane.track.h, 9);

      // Animated scrolling conveyor chevrons
      g.lineStyle(1.6, isClogged ? PALETTE.laneClog : 0x16516e, isClogged ? 0.4 : 0.45);
      const step = 36;
      const startX = lane.track.x + 12 + (this.scrollOffset % step);
      const chevH = lane.track.h * 0.24;
      for (let cx = startX; cx < lane.track.x + lane.track.w - 16; cx += step) {
        g.beginPath();
        g.moveTo(cx - 7, lane.centerY - chevH);
        g.lineTo(cx + 4, lane.centerY);
        g.lineTo(cx - 7, lane.centerY + chevH);
        g.strokePath();
      }

      // Gate bumper zone on right end of track
      const gateZoneX = lane.gateX - lane.cellRadius * 1.15;
      g.lineStyle(1.4, isClogged ? PALETTE.laneClog : 0x00f5ff, 0.45);
      g.strokeRoundedRect(
        gateZoneX,
        lane.track.y + 5,
        lane.track.x + lane.track.w - gateZoneX - 5,
        lane.track.h - 10,
        6
      );

      // Divert Gate Button
      const hasCells = this.cells.some((c) => c.lane === lane.index);
      g.fillStyle(isClogged ? 0x5c2214 : hasCells ? 0x2e1320 : 0x0b1d2b, 0.92);
      g.fillRoundedRect(lane.divertBtn.x, lane.divertBtn.y, lane.divertBtn.w, lane.divertBtn.h, 8);
      g.lineStyle(1.6, isClogged ? 0xff9d00 : hasCells ? 0xff4d6d : 0x1a4259, 0.9);
      g.strokeRoundedRect(lane.divertBtn.x, lane.divertBtn.y, lane.divertBtn.w, lane.divertBtn.h, 8);
    }

    // Draw conveyor cells
    for (const cell of this.cells) {
      const lane = L.lanes[cell.lane];
      const isHovered = cell.id === this.hoveredCellId;
      drawImmuneCell(
        g,
        cell.x,
        cell.y,
        lane.cellRadius * cell.scale,
        cell.kind,
        cell.receptor.shape,
        cell.receptor.color,
        {
          highlighted: isHovered,
          clogged: cell.clogged,
          pulse: cell.pulsePhase,
        }
      );
    }
  }

  private drawActivationGate(g: Phaser.GameObjects.Graphics): void {
    const L = this.layout;
    const slot = this.chamber;
    const bp = this.activeBlueprint;

    const borderCol = !slot
      ? 0x1b5a7a
      : slot.isMatch
      ? PALETTE.success
      : PALETTE.danger;
    this.drawPanel(g, L.gate, borderCol, 0.88);

    // Helper T-Cell (Step 2 verification unit) animates downward when a match locks in
    const dockT = slot && slot.isMatch ? slot.dockProgress : 0;
    const helperY = Phaser.Math.Linear(L.helperStartY, L.helperDockedY, dockT);
    drawHelperTCell(
      g,
      L.chamberCenterX,
      helperY,
      Math.max(12, L.chamberRadius * 0.44),
      Boolean(slot && slot.isMatch),
      this.elapsedSec
    );

    // Lock-and-key Chamber Socket
    g.fillStyle(0x05131f, 0.95);
    g.fillCircle(L.chamberCenterX, L.chamberCenterY, L.chamberRadius * 1.18);
    g.lineStyle(2.2, borderCol, 0.9);
    g.strokeCircle(L.chamberCenterX, L.chamberCenterY, L.chamberRadius * 1.18);

    if (bp && !slot) {
      // Faint ghost outline of expected shape
      drawReceptorShape(
        g,
        bp.receptor.shape,
        bp.receptor.color,
        L.chamberCenterX,
        L.chamberCenterY,
        L.chamberRadius * 0.62,
        { hollow: true, alpha: 0.35, glow: false }
      );
      this.texts.chamberStatus.setText('STEP 1: LOCK MATCH').setColor(PALETTE.textMuted);
    } else if (slot) {
      drawImmuneCell(
        g,
        L.chamberCenterX,
        L.chamberCenterY,
        L.chamberRadius * 0.92,
        slot.cell.kind,
        slot.cell.receptor.shape,
        slot.cell.receptor.color,
        { highlighted: slot.isMatch, pulse: this.elapsedSec }
      );
      if (slot.isMatch) {
        this.texts.chamberStatus.setText('STEP 2: CO-STIMULATE!').setColor(PALETTE.successCss);
      } else {
        this.texts.chamberStatus.setText('MISMATCH — ABORT!').setColor(PALETTE.dangerCss);
      }
    }

    // Button 1: CO-STIMULATE
    const coActive = Boolean(slot);
    const coMatch = Boolean(slot && slot.isMatch);
    const coPulse = coMatch ? 0.88 + 0.12 * Math.sin(this.elapsedSec * 10) : 1;
    g.fillStyle(
      coMatch ? 0x4cff88 : coActive ? 0xff3b5c : 0x0d2838,
      coActive ? coPulse : 0.85
    );
    g.fillRoundedRect(L.btnCoStim.x, L.btnCoStim.y, L.btnCoStim.w, L.btnCoStim.h, 8);
    g.lineStyle(2, coMatch ? 0xbaffcf : coActive ? 0xff9aaa : 0x1e4f6b, 0.95);
    g.strokeRoundedRect(L.btnCoStim.x, L.btnCoStim.y, L.btnCoStim.w, L.btnCoStim.h, 8);
    this.texts.btnCoStim
      .setText(coMatch ? 'CO-STIMULATE [SPACE]' : coActive ? 'FIRE (AUTOIMMUNE!)' : 'CO-STIMULATE')
      .setColor(coMatch ? '#04141d' : coActive ? '#ffffff' : '#4a7a94');

    // Button 2: ABORT / DIVERT
    g.fillStyle(slot && !slot.isMatch ? 0x6b182a : 0x1d1729, 0.92);
    g.fillRoundedRect(L.btnAbort.x, L.btnAbort.y, L.btnAbort.w, L.btnAbort.h, 8);
    g.lineStyle(1.6, slot && !slot.isMatch ? 0xff5e7a : 0x66364d, 0.9);
    g.strokeRoundedRect(L.btnAbort.x, L.btnAbort.y, L.btnAbort.w, L.btnAbort.h, 8);
    this.texts.btnAbort.setText(slot ? 'ABORT CHAMBER [X]' : 'DIVERT LANE [X]');

    // Button 3: AUTO-ZAP
    const zapReady = this.energy >= GAME_CONSTANTS.ZAP_COST;
    g.fillStyle(zapReady ? 0x3b2f06 : 0x0a1c29, 0.94);
    g.fillRoundedRect(L.btnZap.x, L.btnZap.y, L.btnZap.w, L.btnZap.h, 8);
    g.lineStyle(zapReady ? 2.2 : 1.4, zapReady ? PALETTE.gold : 0x1c455e, zapReady ? 1 : 0.7);
    g.strokeRoundedRect(L.btnZap.x, L.btnZap.y, L.btnZap.w, L.btnZap.h, 8);
    this.texts.btnZap
      .setText(zapReady ? 'AUTO-ZAP READY! [E]' : `AUTO-ZAP (${Math.round(this.energy)}/50%)`)
      .setColor(zapReady ? PALETTE.goldCss : '#53829c');
  }

  private drawFx(fx: Phaser.GameObjects.Graphics): void {
    // Exponential Clonal Expansion waves
    for (const cw of this.clonalWaves) {
      const hex = RECEPTOR_COLORS[cw.color].hex;
      for (const p of cw.particles) {
        if (!p.alive || cw.elapsed < p.delay) continue;
        // Glowing defender clone
        fx.fillStyle(hex, 0.25);
        fx.fillCircle(p.x, p.y, 13);
        drawReceptorShape(fx, cw.shape, cw.color, p.x, p.y, 8, { glow: false });
      }
    }

    // Electric Auto-Correct Zap arcs
    for (const arc of this.zapArcs) {
      const a = arc.life / arc.maxLife;
      fx.lineStyle(6, arc.color, 0.35 * a);
      fx.beginPath();
      arc.points.forEach((pt, i) => (i === 0 ? fx.moveTo(pt.x, pt.y) : fx.lineTo(pt.x, pt.y)));
      fx.strokePath();

      fx.lineStyle(2.5, 0xffffff, 0.95 * a);
      fx.beginPath();
      arc.points.forEach((pt, i) => (i === 0 ? fx.moveTo(pt.x, pt.y) : fx.lineTo(pt.x, pt.y)));
      fx.strokePath();
    }

    // Crisp particle pops
    for (const s of this.sparks) {
      const a = Phaser.Math.Clamp(s.life / s.maxLife, 0, 1);
      fx.fillStyle(s.color, a);
      fx.fillCircle(s.x, s.y, s.size * a);
    }

    // Screen flash feedback
    if (this.flashAlpha > 0.01) {
      fx.fillStyle(this.flashColor, this.flashAlpha);
      fx.fillRect(0, 0, this.layout.w, this.layout.h);
    }

    // Floating score / status callouts
    for (let i = 0; i < this.floatingTextPool.length; i++) {
      const ft = this.floatingTextPool[i];
      const item = this.callouts[i];
      if (item) {
        const alpha = Phaser.Math.Clamp(item.life / (item.maxLife * 0.45), 0, 1);
        ft.setVisible(true)
          .setText(item.text)
          .setColor(item.color)
          .setScale(item.scale)
          .setAlpha(alpha)
          .setPosition(item.x, item.y);
      } else {
        ft.setVisible(false);
      }
    }

    // Wave banner
    if (this.waveBannerTimer > 0 && this.screen === 'playing') {
      const a = Phaser.Math.Clamp(this.waveBannerTimer * 1.5, 0, 1);
      this.texts.waveBanner.setVisible(true).setText(this.waveBannerText).setAlpha(a);
    } else {
      this.texts.waveBanner.setVisible(false);
    }
  }

  private drawOverlays(ov: Phaser.GameObjects.Graphics): void {
    const L = this.layout;
    const showTitle = this.screen === 'title';
    const showModal = this.screen === 'gameover' || this.screen === 'victory';

    // Toggle visibility of title vs modal texts
    this.texts.titleMain.setVisible(showTitle);
    this.texts.titleSub.setVisible(showTitle);
    this.texts.titleSteps.setVisible(showTitle);
    this.texts.titleHint.setVisible(showTitle);
    this.texts.titleBest.setVisible(showTitle && this.bestScore > 0);
    this.texts.titleCta.setVisible(showTitle);

    this.texts.modalTitle.setVisible(showModal);
    this.texts.modalSub.setVisible(showModal);
    this.texts.modalStats.setVisible(showModal);
    this.texts.modalCta.setVisible(showModal);

    if (showTitle) {
      // Translucent backdrop scrim so live lymph node conveyors remain visible behind title
      ov.fillStyle(0x030c14, 0.78);
      ov.fillRect(0, 0, L.w, L.h);

      // Decorative neon receptor showcase emblems flanking subtitle
      const demoY = L.h * 0.42;
      const shapes: Array<{ s: ReceptorShape; c: ReceptorColor }> = [
        { s: 'triangle', c: 'cyan' },
        { s: 'hexagon', c: 'magenta' },
        { s: 'diamond', c: 'lime' },
        { s: 'crescent', c: 'amber' },
        { s: 'star', c: 'cyan' },
      ];
      const spacing = Math.min(62, L.w * 0.11);
      const startX = L.w / 2 - ((shapes.length - 1) * spacing) / 2;
      shapes.forEach((item, idx) => {
        drawReceptorShape(
          ov,
          item.s,
          item.c,
          startX + idx * spacing,
          demoY,
          L.compact ? 12 : 16,
          { rotation: Math.sin(this.elapsedSec * 1.4 + idx) * 0.15 }
        );
      });

      if (this.bestScore > 0) {
        this.texts.titleBest.setText(`BEST SCORE: ${this.bestScore}   •   HIGHEST WAVE: ${this.bestWave}`);
      }

      // Glowing Start CTA button
      const r = this.titleCtaRect;
      const pulse = 0.92 + 0.08 * Math.sin(this.elapsedSec * 5);
      ov.fillStyle(0x00f5ff, pulse);
      ov.fillRoundedRect(r.x, r.y, r.w, r.h, 12);
      ov.lineStyle(2.5, 0xffffff, 0.9);
      ov.strokeRoundedRect(r.x, r.y, r.w, r.h, 12);
    } else if (showModal) {
      ov.fillStyle(0x030c14, 0.86);
      ov.fillRect(0, 0, L.w, L.h);

      const isWin = this.screen === 'victory';
      const cardW = Math.min(540, L.w * 0.88);
      const cardH = Math.min(340, L.h * 0.78);
      const cardX = (L.w - cardW) / 2;
      const cardY = (L.h - cardH) / 2;
      ov.fillStyle(0x071a29, 0.95);
      ov.fillRoundedRect(cardX, cardY, cardW, cardH, 16);
      ov.lineStyle(2.5, isWin ? PALETTE.success : PALETTE.danger, 0.95);
      ov.strokeRoundedRect(cardX, cardY, cardW, cardH, 16);

      const acc =
        this.matchesAttempted > 0
          ? Math.round((this.matchesCorrect / this.matchesAttempted) * 100)
          : 100;

      this.texts.modalTitle
        .setText(isWin ? 'HOST PROTECTED!' : 'IMMUNE BREACH')
        .setColor(isWin ? PALETTE.successCss : PALETTE.dangerCss);
      this.texts.modalSub.setText(
        isWin
          ? 'ALL 5 PATHOGEN WAVES NEUTRALIZED BY CLONAL EXPANSION'
          : 'HOST INTEGRITY DEPLETED — RECALIBRATE RECEPTOR SORTING'
      );
      this.texts.modalStats.setText(
        `FINAL SCORE: ${this.score}    •    BEST: ${this.bestScore}\n` +
          `WAVE: ${this.waveIndex + 1}/${WAVE_CONFIGS.length}    •    CLONES DEPLOYED: ${this.clonesLaunched}    •    ACCURACY: ${acc}%`
      );

      const r = this.modalCtaRect;
      ov.fillStyle(isWin ? PALETTE.success : 0x00f5ff, 0.96);
      ov.fillRoundedRect(r.x, r.y, r.w, r.h, 12);
      ov.lineStyle(2, 0xffffff, 0.9);
      ov.strokeRoundedRect(r.x, r.y, r.w, r.h, 12);
    } else if (this.paused) {
      ov.fillStyle(0x030c14, 0.65);
      ov.fillRect(0, 0, L.w, L.h);
      this.texts.waveBanner.setVisible(true).setText('PAUSED  —  CLICK OR PRESS P TO RESUME').setAlpha(1);
    }
  }

  private getSnapshot(): GameStateSnapshot {
    const cfg = this.currentWaveConfig();
    const lane = this.layout.lanes[this.selectedLane] ?? this.layout.lanes[0];
    return {
      screen: this.screen,
      score: this.score,
      bestScore: this.bestScore,
      lives: Math.ceil(this.integrity / 20),
      integrity: this.integrity,
      wave: cfg.wave,
      maxWaves: WAVE_CONFIGS.length,
      waveClears: this.waveClears,
      waveTarget: cfg.targetClears,
      energy: this.energy,
      combo: this.combo,
      clonesLaunched: this.clonesLaunched,
      paused: this.paused,
      muted: gameAudio.isMuted(),
      chamberLocked: Boolean(this.chamber),
      chamberMatch: Boolean(this.chamber?.isMatch),
      selectedLane: this.selectedLane,
      activeBlueprint: this.activeBlueprint
        ? {
            shape: this.activeBlueprint.receptor.shape,
            color: this.activeBlueprint.receptor.color,
            name: this.activeBlueprint.name,
          }
        : null,
      player: {
        x: lane ? Math.round(lane.gateX) : 0,
        y: lane ? Math.round(lane.centerY) : 0,
        lane: this.selectedLane,
      },
    };
  }

  private syncWindowState(): void {
    if (window.game) {
      window.game.state = this.getSnapshot();
    }
  }

  private registerWindowHandle(): void {
    const self = this;
    window.game = {
      state: this.getSnapshot(),
      sim(seconds: number) {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          self.stepSimulation(dt);
        }
        self.renderFrame();
        self.syncWindowState();
      },
      pause() {
        self.paused = true;
        self.syncWindowState();
      },
      resume() {
        self.paused = false;
        self.syncWindowState();
      },
      startGame() {
        self.startNewRun();
      },
      restartGame() {
        self.startNewRun();
      },
      triggerZap() {
        return self.triggerAutoCorrectZap();
      },
      selectMatchingCell() {
        if (!self.activeBlueprint) return false;
        const match = self.cells.find((c) =>
          self.receptorsMatch(c.receptor, self.activeBlueprint!.receptor)
        );
        if (!match) return false;
        return self.selectCellForChamber(match);
      },
      confirmCoStimulation() {
        return self.confirmCoStimulation();
      },
    };
  }
}
