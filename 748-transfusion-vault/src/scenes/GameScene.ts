import Phaser from 'phaser';
import type { BloodType, GameScreen, GameStateSnapshot, GateRoute, PatientOrder } from '../types';
import {
  createPatientOrder,
  formatShortAcceptsHint,
  getIncompatibilityReason,
  isCompatible,
  pickNextDonorBag,
} from '../bloodLogic';
import { badgeTextureKey, ensureBloodBadgeTextures } from '../tokenRenderer';
import type { GameAudio } from '../audioManager';

interface BagRuntime {
  id: number;
  bloodType: BloodType;
  container: Phaser.GameObjects.Container;
  bagSprite: Phaser.GameObjects.Image;
  badgeSprite: Phaser.GameObjects.Image;
  glowRing: Phaser.GameObjects.Arc;
  state: 'belt' | 'routing_transfuse' | 'routing_divert';
  progress: number; // 0..1 along belt or along chute
  startX: number;
  startY: number;
}

interface GooSplat {
  sprite: Phaser.GameObjects.Image;
  baseScale: number;
  phase: number;
}

interface FloatingCallout {
  text: Phaser.GameObjects.Text;
  life: number;
  maxLife: number;
  vy: number;
}

interface SceneLayout {
  w: number;
  h: number;
  compact: boolean;
  hudH: number;
  beltY: number;
  beltH: number;
  beltStartX: number;
  gateX: number;
  bayX: number;
  bayY: number;
  chuteX: number;
  chuteY: number;
  patientX: number;
  patientY: number;
  patientW: number;
  patientH: number;
  bagScale: number;
  bayScale: number;
}

export interface SceneCallbacks {
  onScreenChange: (screen: GameScreen, snapshot: GameStateSnapshot) => void;
  onScoreMilestone: (bestScore: number) => void;
  onReady: () => void;
}

export class GameScene extends Phaser.Scene {
  private audio!: GameAudio;
  private callbacks!: SceneCallbacks;

  // Deterministic PRNG for clean simulation
  private rngSeed = 133742;

  // Core game state
  private screen: GameScreen = 'title';
  private paused = false;
  private score = 0;
  private bestScore = 0;
  private stability = 100;
  private combo = 0;
  private bestCombo = 0;
  private wave = 1;
  private patientsStabilized = 0;
  private patientCounter = 0;
  private activePatient: PatientOrder | null = null;
  private nextPatient: PatientOrder | null = null;
  private gateRoute: GateRoute = 'transfuse';
  private beltSpeedMult = 1.0;
  private clogRemaining = 0;
  private clogDuration = 2.4;
  private spawnTimer = 0;
  private consecutiveIncompatible = 0;
  private bagIdCounter = 0;
  private beltScrollOffset = 0;
  private alarmPulseTimer = 0;
  private ecgPhase = 0;
  private shakeTimer = 0;
  private shakeIntensity = 0;
  private gamepadPrevUp = false;
  private gamepadPrevDown = false;

  // Layout
  private layout!: SceneLayout;

  // Display objects
  private bgImage!: Phaser.GameObjects.Image;
  private trackGfx!: Phaser.GameObjects.Graphics;
  private dynamicBeltGfx!: Phaser.GameObjects.Graphics;
  private hudGfx!: Phaser.GameObjects.Graphics;
  private emergencyGfx!: Phaser.GameObjects.Graphics;
  private ecgGfx!: Phaser.GameObjects.Graphics;

  private baySprite!: Phaser.GameObjects.Image;
  private chuteSprite!: Phaser.GameObjects.Image;
  private gateArmSprite!: Phaser.GameObjects.Image;

  private bayHitZone!: Phaser.GameObjects.Zone;
  private chuteHitZone!: Phaser.GameObjects.Zone;
  private bayBtnLabel!: Phaser.GameObjects.Text;
  private chuteBtnLabel!: Phaser.GameObjects.Text;

  // HUD texts
  private hudStabilityLabel!: Phaser.GameObjects.Text;
  private hudStabilityVal!: Phaser.GameObjects.Text;
  private hudScoreLabel!: Phaser.GameObjects.Text;
  private hudScoreVal!: Phaser.GameObjects.Text;
  private hudComboVal!: Phaser.GameObjects.Text;
  private hudWaveVal!: Phaser.GameObjects.Text;
  private hudSpeedVal!: Phaser.GameObjects.Text;
  private clogText!: Phaser.GameObjects.Text;

  // Patient monitor UI
  private patientHeaderTxt!: Phaser.GameObjects.Text;
  private patientNextTxt!: Phaser.GameObjects.Text;
  private patientBadgeImg!: Phaser.GameObjects.Image;
  private patientHintTxt!: Phaser.GameObjects.Text;
  private patientUnitsTxt!: Phaser.GameObjects.Text;
  private patientTimerTxt!: Phaser.GameObjects.Text;
  private scannerLabelTxt!: Phaser.GameObjects.Text;

  // Active entities
  private bags: BagRuntime[] = [];
  private gooSplats: GooSplat[] = [];
  private callouts: FloatingCallout[] = [];

  // Keyboard bindings
  private keyUp?: Phaser.Input.Keyboard.Key;
  private keyDown?: Phaser.Input.Keyboard.Key;
  private keyLeft?: Phaser.Input.Keyboard.Key;
  private keyRight?: Phaser.Input.Keyboard.Key;
  private keyW?: Phaser.Input.Keyboard.Key;
  private keyS?: Phaser.Input.Keyboard.Key;
  private keyA?: Phaser.Input.Keyboard.Key;
  private keyD?: Phaser.Input.Keyboard.Key;
  private keySpace?: Phaser.Input.Keyboard.Key;

  constructor() {
    super({ key: 'GameScene' });
  }

  configure(audio: GameAudio, callbacks: SceneCallbacks, initialBestScore: number): void {
    this.audio = audio;
    this.callbacks = callbacks;
    this.bestScore = initialBestScore;
  }

  setBestScore(best: number): void {
    if (best > this.bestScore) this.bestScore = best;
  }

  preload(): void {
    this.load.image('lab_floor', 'assets/backgrounds/lab_floor.png');
    this.load.image('blood_bag', 'assets/sprites/blood_bag.png');
    this.load.image('antibody_goo', 'assets/sprites/antibody_goo.png');
    this.load.image('transfusion_bay', 'assets/sprites/transfusion_bay.png');
    this.load.image('reject_chute', 'assets/sprites/reject_chute.png');
    this.load.image('gate_arm', 'assets/sprites/gate_arm.png');
  }

  create(): void {
    // Reset per-run collections on scene create/restart
    this.bags = [];
    this.gooSplats = [];
    this.callouts = [];
    this.paused = false;

    ensureBloodBadgeTextures(this);

    // 1. Full-bleed lab floor background
    this.bgImage = this.add.image(0, 0, 'lab_floor').setOrigin(0.5, 0.5).setDepth(0);

    // 2. Static & dynamic conveyor track layers
    this.trackGfx = this.add.graphics().setDepth(2);
    this.dynamicBeltGfx = this.add.graphics().setDepth(3);

    // 3. Transfusion Bay & Reject Chute pads
    this.baySprite = this.add.image(0, 0, 'transfusion_bay').setDepth(4);
    this.chuteSprite = this.add.image(0, 0, 'reject_chute').setDepth(4);

    // 4. Mechanical Sorter Gate Arm (pivot at servo hinge left-center)
    this.gateArmSprite = this.add.image(0, 0, 'gate_arm').setOrigin(0.16, 0.5).setDepth(12);

    // 5. Interactive hit zones + tactile action plates for Transfuse / Divert
    this.bayHitZone = this.add.zone(0, 0, 180, 140).setInteractive({ useHandCursor: true }).setDepth(18);
    this.chuteHitZone = this.add.zone(0, 0, 180, 140).setInteractive({ useHandCursor: true }).setDepth(18);

    this.bayHitZone.on('pointerdown', () => {
      if (this.screen === 'playing' && !this.paused) {
        this.routeAction('transfuse');
      }
    });
    this.chuteHitZone.on('pointerdown', () => {
      if (this.screen === 'playing' && !this.paused) {
        this.routeAction('divert');
      }
    });

    this.bayBtnLabel = this.add.text(0, 0, '▲ TRANSFUSE', {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#061a1e',
      backgroundColor: '#36e2d2',
      padding: { left: 10, right: 10, top: 5, bottom: 5 },
    }).setOrigin(0.5).setDepth(16);

    this.chuteBtnLabel = this.add.text(0, 0, '▼ DIVERT', {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#1b1404',
      backgroundColor: '#ffb703',
      padding: { left: 12, right: 12, top: 5, bottom: 5 },
    }).setOrigin(0.5).setDepth(16);

    this.scannerLabelTxt = this.add.text(0, 0, 'GATE SCANNER', {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#63f5e7',
    }).setOrigin(0.5).setDepth(14);

    // 6. Patient Monitor panel graphics & texts
    this.hudGfx = this.add.graphics().setDepth(15);
    this.ecgGfx = this.add.graphics().setDepth(16);
    this.emergencyGfx = this.add.graphics().setDepth(25);

    this.patientHeaderTxt = this.add.text(0, 0, 'TRAUMA-01', {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#52f0e0',
    }).setOrigin(0, 0.5).setDepth(17);

    this.patientNextTxt = this.add.text(0, 0, 'NEXT: O−', {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#b8d4e8',
    }).setOrigin(1, 0.5).setDepth(17);

    this.patientBadgeImg = this.add.image(0, 0, badgeTextureKey('A+')).setDepth(17);

    this.patientHintTxt = this.add.text(0, 0, 'Accepts: A/O (±)', {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#dbe9f4',
      align: 'center',
    }).setOrigin(0.5).setDepth(17);

    this.patientUnitsTxt = this.add.text(0, 0, 'UNITS: 0 / 2', {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5).setDepth(17);

    this.patientTimerTxt = this.add.text(0, 0, '18.0s', {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0.5).setDepth(17);

    // 7. Top HUD Texts
    this.hudStabilityLabel = this.add.text(0, 0, 'STABILITY', {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#9ec5de',
    }).setOrigin(0, 0.5).setDepth(17);

    this.hudStabilityVal = this.add.text(0, 0, '100%', {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#4ef2e1',
    }).setOrigin(1, 0.5).setDepth(17);

    this.hudScoreLabel = this.add.text(0, 0, 'SCORE', {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#9ec5de',
    }).setOrigin(0, 0.5).setDepth(17);

    this.hudScoreVal = this.add.text(0, 0, '0', {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '18px',
      fontStyle: 'bold',
      color: '#ffffff',
    }).setOrigin(0, 0.5).setDepth(17);

    this.hudComboVal = this.add.text(0, 0, 'COMBO x1', {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#ffb703',
    }).setOrigin(0, 0.5).setDepth(17);

    this.hudWaveVal = this.add.text(0, 0, 'SHIFT 1', {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#52f0e0',
    }).setOrigin(0, 0.5).setDepth(17);

    this.hudSpeedVal = this.add.text(0, 0, 'BELT 1.0x', {
      fontFamily: 'SpaceMono, monospace',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#a8cbe0',
    }).setOrigin(0.5).setDepth(17);

    this.clogText = this.add.text(0, 0, 'ANTIBODY CLUMP — CLEARING BELT...', {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '14px',
      fontStyle: 'bold',
      color: '#ffe5ec',
      backgroundColor: '#b5173c',
      padding: { left: 10, right: 10, top: 4, bottom: 4 },
    }).setOrigin(0.5).setDepth(24).setVisible(false);

    // 8. Keyboard setup
    if (this.input.keyboard) {
      this.keyUp = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.UP);
      this.keyDown = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.DOWN);
      this.keyLeft = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.LEFT);
      this.keyRight = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.RIGHT);
      this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
      this.keyS = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
      this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
      this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
      this.keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);
    }

    // 9. Responsive resize handler (cleaned up on shutdown)
    this.layoutScene(this.scale.width, this.scale.height);
    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.layoutScene(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
    });

    // Seed an attractive demo patient & belt bags for the live title backdrop
    this.prepareTitleBackdrop();
    this.callbacks?.onReady();
  }

  private nextRandom(): number {
    // Mulberry32 deterministic step
    this.rngSeed |= 0;
    this.rngSeed = (this.rngSeed + 0x6d2b79f5) | 0;
    let t = Math.imul(this.rngSeed ^ (this.rngSeed >>> 15), 1 | this.rngSeed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  private prepareTitleBackdrop(): void {
    this.screen = 'title';
    this.clearBagsAndGoo();
    this.patientCounter = 1;
    this.activePatient = createPatientOrder(1, () => this.nextRandom());
    this.nextPatient = createPatientOrder(2, () => this.nextRandom());
    this.gateRoute = 'transfuse';
    this.beltSpeedMult = 1.0;
    this.stability = 100;
    this.score = 0;
    this.combo = 0;
    this.wave = 1;
    this.patientsStabilized = 0;
    this.clogRemaining = 0;

    // Spawn 2 demo bags moving along the belt on the title screen
    this.spawnBag('O-', 0.25);
    this.spawnBag('A+', 0.65);
    this.syncPatientPanelUI();
    this.redrawDynamicFrame();
  }

  startNewShift(): void {
    this.audio?.unlockAndStartBgm();
    this.clearBagsAndGoo();
    this.screen = 'playing';
    this.paused = false;
    this.score = 0;
    this.stability = 100;
    this.combo = 0;
    this.bestCombo = 0;
    this.wave = 1;
    this.patientsStabilized = 0;
    this.patientCounter = 1;
    this.activePatient = createPatientOrder(1, () => this.nextRandom());
    this.nextPatient = createPatientOrder(2, () => this.nextRandom());
    this.gateRoute = 'transfuse';
    this.beltSpeedMult = 1.0;
    this.clogRemaining = 0;
    this.consecutiveIncompatible = 0;
    this.spawnTimer = 0.6;
    this.alarmPulseTimer = 0;
    this.shakeTimer = 0;

    // Put an immediate first bag on the conveyor so gameplay begins with zero dead air
    const firstBag = pickNextDonorBag(this.activePatient.bloodType, 0, () => this.nextRandom());
    this.spawnBag(firstBag, 0.22);

    this.syncPatientPanelUI();
    this.callbacks?.onScreenChange('playing', this.getStateSnapshot());
  }

  setPaused(isPaused: boolean): void {
    this.paused = isPaused;
  }

  routeAction(route: GateRoute): void {
    if (this.screen !== 'playing' || this.paused) return;
    this.audio?.unlockAndStartBgm();

    const changed = this.gateRoute !== route;
    this.gateRoute = route;
    if (changed) {
      this.audio?.playGateClick();
    }

    // Check if a bag is currently inside or right near the Gate Scanner Zone
    const candidate = this.findActiveGateBag();
    if (candidate) {
      this.dispatchBag(candidate, route);
    } else if (!changed) {
      this.audio?.playGateClick();
    }
  }

  private findActiveGateBag(): BagRuntime | null {
    let best: BagRuntime | null = null;
    let bestProg = -1;
    for (const bag of this.bags) {
      if (bag.state === 'belt' && bag.progress >= 0.62 && bag.progress <= 1.02) {
        if (bag.progress > bestProg) {
          bestProg = bag.progress;
          best = bag;
        }
      }
    }
    return best;
  }

  private dispatchBag(bag: BagRuntime, route: GateRoute): void {
    bag.state = route === 'transfuse' ? 'routing_transfuse' : 'routing_divert';
    bag.progress = 0;
    bag.startX = bag.container.x;
    bag.startY = bag.container.y;
    this.audio?.playGateClick();
  }

  private clearBagsAndGoo(): void {
    for (const b of this.bags) {
      b.container.destroy();
    }
    this.bags = [];
    for (const g of this.gooSplats) {
      g.sprite.destroy();
    }
    this.gooSplats = [];
    for (const c of this.callouts) {
      c.text.destroy();
    }
    this.callouts = [];
    this.clogText?.setVisible(false);
  }

  private layoutScene(width: number, height: number): void {
    const w = Math.max(320, width);
    const h = Math.max(240, height);
    const compact = h < 460 || w < 780;

    const hudH = compact ? 52 : 66;
    const beltY = h * (compact ? 0.56 : 0.54);
    const beltH = Phaser.Math.Clamp(h * 0.18, 68, 120);
    const beltStartX = -20;
    const gateX = w * 0.45;
    const bayX = w * 0.64;
    const bayY = hudH + (h - hudH) * 0.27;
    const chuteX = w * 0.64;
    const chuteY = hudH + (h - hudH) * 0.75;

    const patientW = Phaser.Math.Clamp(w * 0.22, 175, 250);
    const patientH = Phaser.Math.Clamp((h - hudH) * 0.66, 200, 340);
    const patientX = w - patientW * 0.5 - (compact ? 10 : 20);
    const patientY = hudH + (h - hudH) * 0.52;

    const bagScale = Phaser.Math.Clamp(beltH / 205, 0.34, 0.56);
    const bayScale = Phaser.Math.Clamp(Math.min(w * 0.14, (h - hudH) * 0.34) / 360, 0.22, 0.38);

    this.layout = {
      w,
      h,
      compact,
      hudH,
      beltY,
      beltH,
      beltStartX,
      gateX,
      bayX,
      bayY,
      chuteX,
      chuteY,
      patientX,
      patientY,
      patientW,
      patientH,
      bagScale,
      bayScale,
    };

    // Scale background to cover viewport
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);

    // Position bays & gate arm
    this.baySprite.setPosition(bayX, bayY).setScale(bayScale);
    this.chuteSprite.setPosition(chuteX, chuteY).setScale(bayScale * 1.15);

    const armScale = Phaser.Math.Clamp(beltH / 140, 0.48, 0.8);
    this.gateArmSprite.setPosition(gateX, beltY).setScale(armScale);

    // Interactive touch zones (generous >= 140x110 tap targets)
    const hitW = Math.max(150, w * 0.19);
    const hitH = Math.max(100, (h - hudH) * 0.42);
    this.bayHitZone.setPosition(bayX, bayY).setSize(hitW, hitH);
    this.chuteHitZone.setPosition(chuteX, chuteY).setSize(hitW, hitH);

    const isCoarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    this.bayBtnLabel
      .setText(isCoarse ? '▲ TRANSFUSE' : '▲ TRANSFUSE [W/↑]')
      .setFontSize(compact ? '12px' : '14px')
      .setPosition(bayX, bayY + bayScale * 225);

    this.chuteBtnLabel
      .setText(isCoarse ? '▼ DIVERT' : '▼ DIVERT [S/↓]')
      .setFontSize(compact ? '12px' : '14px')
      .setPosition(chuteX, Math.min(h - 18, chuteY + bayScale * 155));

    this.scannerLabelTxt
      .setFontSize(compact ? '10px' : '12px')
      .setStroke('#07111a', 3)
      .setPosition(gateX - beltH * 0.36, beltY - beltH * 0.68);

    this.hudSpeedVal
      .setFontSize(compact ? '11px' : '12px')
      .setStroke('#07111a', 3)
      .setPosition(gateX * 0.44, beltY + beltH * 0.68);

    this.clogText
      .setFontSize(compact ? '12px' : '14px')
      .setPosition(gateX * 0.72, beltY - beltH * 0.98);

    // Patient monitor layout
    const px = patientX;
    const py = patientY;
    const pw = patientW;
    const ph = patientH;

    this.patientHeaderTxt
      .setFontSize(compact ? '11px' : '13px')
      .setPosition(px - pw * 0.44, py - ph * 0.42);
    this.patientNextTxt
      .setFontSize(compact ? '10px' : '12px')
      .setPosition(px + pw * 0.44, py - ph * 0.42);

    const badgeScale = Phaser.Math.Clamp(Math.min(pw * 0.56, ph * 0.38) / 256, 0.28, 0.5);
    this.patientBadgeImg.setPosition(px, py - ph * 0.1).setScale(badgeScale);

    this.patientHintTxt
      .setFontSize(compact ? '11px' : '13px')
      .setPosition(px, py + ph * 0.16);
    this.patientUnitsTxt
      .setFontSize(compact ? '11px' : '13px')
      .setPosition(px, py + ph * 0.27);
    this.patientTimerTxt
      .setFontSize(compact ? '13px' : '16px')
      .setPosition(px, py + ph * 0.40);

    // Top HUD layout (kept strictly left of top-right HTML buttons)
    const hudY = hudH * 0.5;
    const stabX = compact ? 12 : 18;
    const stabW = compact ? 124 : 176;
    this.hudStabilityLabel.setPosition(stabX, hudY - 12);
    this.hudStabilityVal.setPosition(stabX + stabW, hudY - 12);

    const scoreX = stabX + stabW + (compact ? 18 : 28);
    this.hudScoreLabel.setPosition(scoreX, hudY - 12);
    this.hudScoreVal.setFontSize(compact ? '16px' : '19px').setPosition(scoreX, hudY + 8);

    const comboX = scoreX + (compact ? 86 : 112);
    this.hudComboVal.setFontSize(compact ? '12px' : '14px').setPosition(comboX, hudY - 9);
    this.hudWaveVal.setFontSize(compact ? '12px' : '14px').setPosition(comboX, hudY + 10);

    // Rescale existing bags
    for (const bag of this.bags) {
      bag.container.setScale(bagScale);
    }

    this.drawStaticTracks();
    this.redrawDynamicFrame();
  }

  private drawStaticTracks(): void {
    const g = this.trackGfx;
    const { beltY, beltH, gateX, bayX, bayY, chuteX, chuteY, patientX, patientY, patientW, patientH } = this.layout;
    g.clear();

    // Main horizontal conveyor bed shadow & steel housing
    g.fillStyle(0x071019, 0.85);
    g.fillRoundedRect(-10, beltY - beltH * 0.58, gateX + 26, beltH * 1.16, 12);

    // Brushed steel side rails
    g.lineStyle(4, 0x5c768d, 1);
    g.strokeRoundedRect(-10, beltY - beltH * 0.56, gateX + 24, beltH * 1.12, 10);

    // Dark conveyor rubber surface
    g.fillStyle(0x132230, 1);
    g.fillRect(0, beltY - beltH * 0.44, gateX + 6, beltH * 0.88);

    // Branching chute tracks (Gate -> Transfusion Bay, Gate -> Reject Chute)
    const drawBranch = (tx: number, ty: number, color: number) => {
      g.lineStyle(beltH * 0.62, 0x0b1622, 0.9);
      g.beginPath();
      g.moveTo(gateX, beltY);
      g.lineTo(tx, ty);
      g.strokePath();

      g.lineStyle(beltH * 0.52, 0x162838, 1);
      g.beginPath();
      g.moveTo(gateX, beltY);
      g.lineTo(tx, ty);
      g.strokePath();

      g.lineStyle(3, color, 0.65);
      g.beginPath();
      g.moveTo(gateX, beltY);
      g.lineTo(tx, ty);
      g.strokePath();
    };

    drawBranch(bayX, bayY, 0x2ec4b6);
    drawBranch(chuteX, chuteY, 0xffb703);

    // IV Tubing line connecting Transfusion Bay to Active Patient Monitor
    g.lineStyle(8, 0x102231, 1);
    g.beginPath();
    g.moveTo(bayX + 24, bayY);
    g.lineTo(patientX - patientW * 0.5, bayY);
    g.strokePath();

    g.lineStyle(3, 0x36e2d2, 0.85);
    g.beginPath();
    g.moveTo(bayX + 24, bayY);
    g.lineTo(patientX - patientW * 0.5, bayY);
    g.strokePath();

    // Patient Monitor outer frame
    g.fillStyle(0x0c1926, 0.94);
    g.fillRoundedRect(
      patientX - patientW * 0.5,
      patientY - patientH * 0.5,
      patientW,
      patientH,
      14,
    );
    g.lineStyle(2.5, 0x2ec4b6, 0.85);
    g.strokeRoundedRect(
      patientX - patientW * 0.5,
      patientY - patientH * 0.5,
      patientW,
      patientH,
      14,
    );
  }

  private spawnBag(bloodType: BloodType, initialProgress = 0): void {
    const container = this.add.container(0, this.layout.beltY).setDepth(10);
    container.setScale(this.layout.bagScale);

    const glowRing = this.add.circle(0, 0, 118, 0x36e2d2, 0).setStrokeStyle(6, 0x36e2d2, 0);
    const bagSprite = this.add.image(0, 0, 'blood_bag');
    const badgeSprite = this.add.image(0, -8, badgeTextureKey(bloodType)).setScale(0.56);

    container.add([glowRing, bagSprite, badgeSprite]);

    const bag: BagRuntime = {
      id: ++this.bagIdCounter,
      bloodType,
      container,
      bagSprite,
      badgeSprite,
      glowRing,
      state: 'belt',
      progress: initialProgress,
      startX: 0,
      startY: this.layout.beltY,
    };

    this.updateBagTransform(bag);
    this.bags.push(bag);
  }

  private updateBagTransform(bag: BagRuntime): void {
    const { beltStartX, gateX, beltY, bayX, bayY, chuteX, chuteY } = this.layout;
    if (bag.state === 'belt') {
      const x = Phaser.Math.Linear(beltStartX, gateX - 10, bag.progress);
      bag.container.setPosition(x, beltY);
      const inZone = bag.progress >= 0.62;
      bag.glowRing.setStrokeStyle(6, this.gateRoute === 'transfuse' ? 0x36e2d2 : 0xffb703, inZone ? 0.9 : 0);
    } else if (bag.state === 'routing_transfuse') {
      const t = Phaser.Math.Easing.Cubic.Out(bag.progress);
      bag.container.setPosition(
        Phaser.Math.Linear(bag.startX, bayX, t),
        Phaser.Math.Linear(bag.startY, bayY, t),
      );
      bag.container.setScale(this.layout.bagScale * (1 - 0.35 * t));
      bag.glowRing.setStrokeStyle(6, 0x36e2d2, 0);
    } else {
      const t = Phaser.Math.Easing.Cubic.Out(bag.progress);
      bag.container.setPosition(
        Phaser.Math.Linear(bag.startX, chuteX, t),
        Phaser.Math.Linear(bag.startY, chuteY, t),
      );
      bag.container.setScale(this.layout.bagScale * (1 - 0.4 * t));
      bag.glowRing.setStrokeStyle(6, 0xffb703, 0);
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.pollInputs();
    this.stepSimulation(dt);
  }

  private pollInputs(): void {
    if (this.screen !== 'playing' || this.paused) return;

    const transfusePressed =
      (this.keyUp && Phaser.Input.Keyboard.JustDown(this.keyUp)) ||
      (this.keyW && Phaser.Input.Keyboard.JustDown(this.keyW)) ||
      (this.keyRight && Phaser.Input.Keyboard.JustDown(this.keyRight)) ||
      (this.keyD && Phaser.Input.Keyboard.JustDown(this.keyD)) ||
      (this.keySpace && Phaser.Input.Keyboard.JustDown(this.keySpace));

    const divertPressed =
      (this.keyDown && Phaser.Input.Keyboard.JustDown(this.keyDown)) ||
      (this.keyS && Phaser.Input.Keyboard.JustDown(this.keyS)) ||
      (this.keyLeft && Phaser.Input.Keyboard.JustDown(this.keyLeft)) ||
      (this.keyA && Phaser.Input.Keyboard.JustDown(this.keyA));

    if (transfusePressed) {
      this.routeAction('transfuse');
    } else if (divertPressed) {
      this.routeAction('divert');
    }

    // Hardware gamepad support
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads?.[0];
    if (pad) {
      const upNow = Boolean(pad.buttons[12]?.pressed || pad.buttons[15]?.pressed || pad.buttons[0]?.pressed || (pad.axes[1] ?? 0) < -0.5);
      const downNow = Boolean(pad.buttons[13]?.pressed || pad.buttons[14]?.pressed || pad.buttons[1]?.pressed || (pad.axes[1] ?? 0) > 0.5);
      if (upNow && !this.gamepadPrevUp) this.routeAction('transfuse');
      if (downNow && !this.gamepadPrevDown) this.routeAction('divert');
      this.gamepadPrevUp = upNow;
      this.gamepadPrevDown = downNow;
    }
  }

  /**
   * Deterministic simulation step (also invoked by window.game.sim(seconds)).
   */
  stepSimulation(dt: number): void {
    if (this.paused) return;

    this.ecgPhase += dt * (this.activePatient?.inOvertime ? 7.5 : 3.4);

    // Smoothly pivot the gate arm directly along the active branch track angle
    const tx = this.gateRoute === 'transfuse' ? this.layout.bayX : this.layout.chuteX;
    const ty = this.gateRoute === 'transfuse' ? this.layout.bayY : this.layout.chuteY;
    const targetDeg = Phaser.Math.RadToDeg(Math.atan2(ty - this.layout.beltY, tx - this.layout.gateX));
    const currentDeg = this.gateArmSprite.angle;
    this.gateArmSprite.setAngle(Phaser.Math.Linear(currentDeg, targetDeg, Math.min(1, dt * 18)));

    // Screen shake decay
    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      const mag = this.shakeIntensity * (this.shakeTimer / 0.35);
      this.cameras.main.setScroll(
        (Math.sin(this.ecgPhase * 19) * mag),
        (Math.cos(this.ecgPhase * 23) * mag),
      );
    } else if (this.cameras.main.scrollX !== 0 || this.cameras.main.scrollY !== 0) {
      this.cameras.main.setScroll(0, 0);
    }

    // Animate title backdrop gently
    if (this.screen === 'title') {
      this.beltScrollOffset = (this.beltScrollOffset + dt * 65) % 44;
      for (const bag of this.bags) {
        bag.progress += dt * 0.14;
        if (bag.progress > 0.96) bag.progress = 0.04;
        this.updateBagTransform(bag);
      }
      this.redrawDynamicFrame();
      return;
    }

    if (this.screen !== 'playing') {
      this.redrawDynamicFrame();
      return;
    }

    // Clog countdown & antibody goo animation
    let clogSpeedFactor = 1.0;
    if (this.clogRemaining > 0) {
      this.clogRemaining = Math.max(0, this.clogRemaining - dt);
      clogSpeedFactor = 0.16;
      this.clogText.setVisible(true);
      for (const g of this.gooSplats) {
        g.phase += dt * 6.5;
        const pulse = 1 + Math.sin(g.phase) * 0.07;
        g.sprite.setScale(g.baseScale * pulse);
        g.sprite.setAlpha(Math.min(1, this.clogRemaining / 0.55));
      }
      if (this.clogRemaining <= 0) {
        this.clearGooSplats();
        this.clogText.setVisible(false);
      }
    }

    // Conveyor belt speed (base rises with shift/wave + combo speed-up!)
    const baseRate = 0.155 + Math.min(0.11, (this.wave - 1) * 0.014);
    const effectiveBeltRate = baseRate * this.beltSpeedMult * clogSpeedFactor;
    this.beltScrollOffset = (this.beltScrollOffset + dt * 440 * effectiveBeltRate) % 44;

    // Spawn donor bags with clean spacing
    this.spawnTimer -= dt * this.beltSpeedMult * (this.clogRemaining > 0 ? 0.25 : 1.0);
    const leftmostProgress = this.getLeftmostBeltBagProgress();
    if (this.spawnTimer <= 0 && leftmostProgress > 0.28 && this.activePatient) {
      const donorType = pickNextDonorBag(
        this.activePatient.bloodType,
        this.consecutiveIncompatible,
        () => this.nextRandom(),
      );
      if (isCompatible(donorType, this.activePatient.bloodType)) {
        this.consecutiveIncompatible = 0;
      } else {
        this.consecutiveIncompatible++;
      }
      this.spawnBag(donorType, 0);
      this.spawnTimer = Math.max(1.25, 2.35 - (this.wave - 1) * 0.08);
    }

    // Update bags
    for (let i = this.bags.length - 1; i >= 0; i--) {
      const bag = this.bags[i];
      if (bag.state === 'belt') {
        bag.progress += dt * effectiveBeltRate;
        if (bag.progress >= 1.0) {
          // Bag reached the gate: auto-route along current gate position
          this.dispatchBag(bag, this.gateRoute);
        } else {
          this.updateBagTransform(bag);
        }
      } else {
        bag.progress += dt * 3.6;
        if (bag.progress >= 1.0) {
          this.resolveBagArrival(bag);
          bag.container.destroy();
          this.bags.splice(i, 1);
        } else {
          this.updateBagTransform(bag);
        }
      }
    }

    // Update active patient trauma-center timer
    if (this.activePatient) {
      if (this.activePatient.timer > 0) {
        this.activePatient.timer = Math.max(0, this.activePatient.timer - dt);
        if (this.activePatient.timer <= 0) {
          this.activePatient.inOvertime = true;
          this.alarmPulseTimer = 0;
        }
      } else {
        this.activePatient.inOvertime = true;
        // Stability ticks down continuously during critical overtime!
        this.stability = Math.max(0, this.stability - dt * 6.5);
        this.alarmPulseTimer -= dt;
        if (this.alarmPulseTimer <= 0) {
          this.alarmPulseTimer = 0.85;
          this.audio?.playAlarmPulse();
        }
        if (this.stability <= 0) {
          this.triggerGameOver('Trauma bay stability reached 0% during critical overtime.');
          return;
        }
      }
    }

    // Update floating callouts
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life -= dt;
      c.text.y += c.vy * dt;
      c.text.setAlpha(Phaser.Math.Clamp(c.life / (c.maxLife * 0.4), 0, 1));
      if (c.life <= 0) {
        c.text.destroy();
        this.callouts.splice(i, 1);
      }
    }

    this.syncPatientPanelUI();
    this.redrawDynamicFrame();
  }

  private getLeftmostBeltBagProgress(): number {
    let minProg = 1.0;
    for (const b of this.bags) {
      if (b.state === 'belt' && b.progress < minProg) {
        minProg = b.progress;
      }
    }
    return minProg;
  }

  private resolveBagArrival(bag: BagRuntime): void {
    if (!this.activePatient) return;

    const compatible = isCompatible(bag.bloodType, this.activePatient.bloodType);

    if (bag.state === 'routing_transfuse') {
      if (compatible) {
        // Compatible transfusion!
        this.combo++;
        if (this.combo > this.bestCombo) this.bestCombo = this.combo;
        const mult = Math.min(5, 1 + Math.floor(this.combo / 3));
        const pts = 100 * mult;
        this.score += pts;
        this.checkBestScore();

        // Pumping out quick matches speeds up the incoming belt!
        this.beltSpeedMult = Math.min(1.75, this.beltSpeedMult + 0.08);
        this.activePatient.unitsDelivered++;
        this.audio?.playTransfuseOk(this.combo);
        this.pulseSprite(this.baySprite, 0x4ef2e1);

        const universalBonus = bag.bloodType === 'O-' ? ' (UNIVERSAL O−!)' : '';
        this.spawnCallout(
          this.layout.bayX,
          this.layout.bayY - 40,
          `+${pts} SAFE MATCH${universalBonus}`,
          '#4ef2e1',
        );

        if (this.activePatient.unitsDelivered >= this.activePatient.unitsNeeded) {
          this.completeActivePatient();
        }
      } else {
        // Incompatible transfusion -> Instant antibody clumping goo!
        this.combo = 0;
        this.beltSpeedMult = Math.max(1.0, this.beltSpeedMult - 0.25);
        this.stability = Math.max(0, this.stability - 18);
        this.clogRemaining = this.clogDuration;
        this.shakeTimer = 0.35;
        this.shakeIntensity = 7;

        const reason = getIncompatibilityReason(bag.bloodType, this.activePatient.bloodType);
        this.audio?.playAntibodySplat();
        this.pulseSprite(this.baySprite, 0xff4d6d);
        this.spawnGooSplats();
        this.spawnCallout(this.layout.bayX, this.layout.bayY - 42, reason, '#ff5c7a');

        if (this.stability <= 0) {
          this.triggerGameOver(`Incompatible ${bag.bloodType} transfusion caused fatal antibody clumping!`);
          return;
        }
      }
    } else {
      // Diverted to Return Chute
      if (!compatible) {
        this.combo++;
        if (this.combo > this.bestCombo) this.bestCombo = this.combo;
        const pts = 25 * Math.min(4, 1 + Math.floor(this.combo / 4));
        this.score += pts;
        this.checkBestScore();
        this.beltSpeedMult = Math.min(1.75, this.beltSpeedMult + 0.03);
        this.audio?.playSafeReject();
        this.pulseSprite(this.chuteSprite, 0xffd166);
        this.spawnCallout(this.layout.chuteX, this.layout.chuteY - 36, `+${pts} SAFE DIVERT`, '#ffd166');
      } else {
        // Diverted a compatible bag — gentle feedback, no clog or stability hit
        this.combo = 0;
        this.audio?.playGateClick();
        this.spawnCallout(this.layout.chuteX, this.layout.chuteY - 36, 'COMPATIBLE DIVERTED', '#94b8d4');
      }
    }
  }

  private completeActivePatient(): void {
    this.patientsStabilized++;
    const bonus = 250 + this.wave * 50;
    this.score += bonus;
    this.checkBestScore();
    this.stability = Math.min(100, this.stability + 10);
    this.wave = 1 + Math.floor(this.patientsStabilized / 2);

    this.audio?.playPatientStabilized();
    this.spawnCallout(
      this.layout.patientX,
      this.layout.patientY - this.layout.patientH * 0.42,
      `PATIENT STABILIZED +${bonus}!`,
      '#7ef7ea',
    );

    // Advance queue
    this.activePatient = this.nextPatient ?? createPatientOrder(++this.patientCounter, () => this.nextRandom());
    this.patientCounter = Math.max(this.patientCounter, this.activePatient.id) + 1;
    this.nextPatient = createPatientOrder(this.patientCounter, () => this.nextRandom());
    this.consecutiveIncompatible = 0;
    this.syncPatientPanelUI();
  }

  private checkBestScore(): void {
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.callbacks?.onScoreMilestone(this.bestScore);
    }
  }

  private triggerGameOver(reason: string): void {
    this.screen = 'gameover';
    this.audio?.playGameOver();
    this.clearGooSplats();
    this.clogText.setVisible(false);
    const snap = this.getStateSnapshot();
    const reasonEl = document.getElementById('gameover-reason');
    if (reasonEl) reasonEl.textContent = reason;
    this.callbacks?.onScreenChange('gameover', snap);
  }

  private pulseSprite(sprite: Phaser.GameObjects.Image, tintColor: number): void {
    sprite.setTint(tintColor);
    this.time.delayedCall(180, () => {
      if (sprite.active) sprite.clearTint();
    });
  }

  private spawnGooSplats(): void {
    this.clearGooSplats();
    const { gateX, beltY, beltH } = this.layout;
    const spots = [
      { x: gateX - 6, y: beltY, s: beltH / 230 },
      { x: gateX - beltH * 0.72, y: beltY - beltH * 0.14, s: beltH / 270 },
      { x: gateX - beltH * 1.28, y: beltY + beltH * 0.12, s: beltH / 290 },
    ];
    for (let i = 0; i < spots.length; i++) {
      const sp = spots[i];
      const img = this.add.image(sp.x, sp.y, 'antibody_goo').setDepth(13).setScale(sp.s);
      img.setAngle(i * 47 - 20);
      this.gooSplats.push({ sprite: img, baseScale: sp.s, phase: i * 1.4 });
    }
  }

  private clearGooSplats(): void {
    for (const g of this.gooSplats) {
      g.sprite.destroy();
    }
    this.gooSplats = [];
  }

  private spawnCallout(x: number, y: number, message: string, color: string): void {
    const txt = this.add.text(x, y, message, {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: this.layout.compact ? '13px' : '16px',
      fontStyle: 'bold',
      color,
      stroke: '#07111a',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(26);

    this.callouts.push({ text: txt, life: 1.35, maxLife: 1.35, vy: -34 });
  }

  private syncPatientPanelUI(): void {
    if (!this.activePatient) return;
    this.patientHeaderTxt.setText(this.activePatient.codeName);
    const nextLabel = this.nextPatient ? this.nextPatient.bloodType.replace('-', '−') : '---';
    this.patientNextTxt.setText(`NEXT: ${nextLabel}`);
    this.patientBadgeImg.setTexture(badgeTextureKey(this.activePatient.bloodType));

    // Show explicit accepts hint on early shifts; keep universal hints always helpful
    if (this.wave <= 2 || this.activePatient.bloodType === 'O-' || this.activePatient.bloodType === 'AB+') {
      this.patientHintTxt.setText(formatShortAcceptsHint(this.activePatient.bloodType));
    } else {
      this.patientHintTxt.setText('Match sugar flags safely');
    }

    const filled = '● '.repeat(this.activePatient.unitsDelivered);
    const empty = '○ '.repeat(Math.max(0, this.activePatient.unitsNeeded - this.activePatient.unitsDelivered));
    this.patientUnitsTxt.setText(`UNITS: ${(filled + empty).trim()}`);

    if (this.activePatient.inOvertime) {
      this.patientTimerTxt.setText('CRITICAL! 0.0s').setColor('#ff5c7a');
    } else {
      const t = this.activePatient.timer;
      this.patientTimerTxt
        .setText(`${t.toFixed(1)}s`)
        .setColor(t < 4.5 ? '#ffb703' : '#ffffff');
    }
  }

  private redrawDynamicFrame(): void {
    const {
      w, h, compact, hudH, beltY, beltH, gateX, bayX, bayY, chuteX, chuteY,
      patientX, patientY, patientW, patientH,
    } = this.layout;

    // 1. Animated conveyor treads, scanner brackets, and active route chevrons
    const bg = this.dynamicBeltGfx;
    bg.clear();

    // Metallic conveyor rollers scrolling left-to-right
    bg.lineStyle(3, 0x263f54, 0.9);
    for (let x = this.beltScrollOffset; x < gateX; x += 44) {
      bg.beginPath();
      bg.moveTo(x, beltY - beltH * 0.42);
      bg.lineTo(x, beltY + beltH * 0.42);
      bg.strokePath();
    }

    // Center glowing guide chevron stripe along belt
    bg.lineStyle(2, this.clogRemaining > 0 ? 0xff4d6d : 0x2ec4b6, 0.45);
    bg.beginPath();
    bg.moveTo(0, beltY);
    bg.lineTo(gateX - 8, beltY);
    bg.strokePath();

    // Highlight active branch track
    const activeTargetX = this.gateRoute === 'transfuse' ? bayX : chuteX;
    const activeTargetY = this.gateRoute === 'transfuse' ? bayY : chuteY;
    const activeColor = this.gateRoute === 'transfuse' ? 0x4ef2e1 : 0xffb703;
    bg.lineStyle(6, activeColor, 0.45);
    bg.beginPath();
    bg.moveTo(gateX, beltY);
    bg.lineTo(activeTargetX, activeTargetY);
    bg.strokePath();

    // Gate Scanner bracket box
    const scanW = beltH * 0.95;
    const scanH = beltH * 1.06;
    const scanX = gateX - beltH * 0.84;
    const scanY = beltY - scanH * 0.5;
    bg.lineStyle(3, activeColor, 0.95);
    const corner = 14;
    const drawCorner = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => {
      bg.beginPath();
      bg.moveTo(x1, y1);
      bg.lineTo(x2, y2);
      bg.lineTo(x3, y3);
      bg.strokePath();
    };
    // Top-left
    drawCorner(scanX, scanY + corner, scanX, scanY, scanX + corner, scanY);
    // Top-right
    drawCorner(scanX + scanW - corner, scanY, scanX + scanW, scanY, scanX + scanW, scanY + corner);
    // Bottom-left
    drawCorner(scanX, scanY + scanH - corner, scanX, scanY + scanH, scanX + corner, scanY + scanH);
    // Bottom-right
    drawCorner(scanX + scanW - corner, scanY + scanH, scanX + scanW, scanY + scanH, scanX + scanW, scanY + scanH - corner);

    // 2. Top HUD bar & Stability meter + Patient Timer bar + Clog clearing bar
    const hg = this.hudGfx;
    hg.clear();

    // Top clinical header bar (full width, semi-opaque dark slate)
    hg.fillStyle(0x09131e, 0.88);
    hg.fillRect(0, 0, w, hudH);
    hg.lineStyle(2, 0x2ec4b6, 0.45);
    hg.beginPath();
    hg.moveTo(0, hudH);
    hg.lineTo(w, hudH);
    hg.strokePath();

    // Stability progress bar
    const stabX = compact ? 12 : 18;
    const stabW = compact ? 124 : 176;
    const stabY = hudH * 0.5 + 4;
    const stabH = 12;
    hg.fillStyle(0x182b3d, 1);
    hg.fillRoundedRect(stabX, stabY, stabW, stabH, 5);
    const stabFrac = Phaser.Math.Clamp(this.stability / 100, 0, 1);
    const stabCol = this.stability > 50 ? 0x2ec4b6 : this.stability > 25 ? 0xffb703 : 0xff4d6d;
    hg.fillStyle(stabCol, 1);
    hg.fillRoundedRect(stabX, stabY, Math.max(4, stabW * stabFrac), stabH, 5);

    this.hudStabilityVal
      .setText(`${Math.ceil(this.stability)}%`)
      .setColor(this.stability > 50 ? '#4ef2e1' : this.stability > 25 ? '#ffb703' : '#ff5c7a');
    this.hudScoreVal.setText(`${this.score}`);
    this.hudComboVal.setText(`COMBO x${Math.max(1, this.combo)}`);
    this.hudWaveVal.setText(`SHIFT ${this.wave}`);
    this.hudSpeedVal.setText(`BELT ${this.beltSpeedMult.toFixed(2)}x`);

    // Patient trauma timer bar inside patient card
    if (this.activePatient) {
      const barW = patientW * 0.82;
      const barH = 10;
      const barX = patientX - barW * 0.5;
      const barY = patientY + patientH * 0.32;
      const frac = Phaser.Math.Clamp(this.activePatient.timer / this.activePatient.maxTimer, 0, 1);
      hg.fillStyle(0x16293b, 1);
      hg.fillRoundedRect(barX, barY, barW, barH, 4);
      const tCol = this.activePatient.inOvertime ? 0xff4d6d : frac < 0.28 ? 0xffb703 : 0x36e2d2;
      hg.fillStyle(tCol, 1);
      hg.fillRoundedRect(barX, barY, barW * frac, barH, 4);
    }

    // Clog clearing progress bar
    if (this.clogRemaining > 0) {
      const cw = 180;
      const cx = gateX * 0.72 - cw * 0.5;
      const cy = beltY - beltH * 0.78;
      hg.fillStyle(0x280c16, 0.9);
      hg.fillRoundedRect(cx, cy, cw, 8, 4);
      hg.fillStyle(0xff4d6d, 1);
      hg.fillRoundedRect(cx, cy, cw * (this.clogRemaining / this.clogDuration), 8, 4);
    }

    // 3. Live ECG heartbeat waveform on patient card
    const eg = this.ecgGfx;
    eg.clear();
    const ecgX = patientX - patientW * 0.4;
    const ecgW = patientW * 0.8;
    const ecgY = patientY - patientH * 0.33;
    const ecgCol = this.activePatient?.inOvertime ? 0xff4d6d : 0x36e2d2;
    eg.lineStyle(2, ecgCol, 0.85);
    eg.beginPath();
    const steps = 28;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const px = ecgX + t * ecgW;
      const wavePos = ((t * 2.2 - this.ecgPhase * 0.35) % 1 + 1) % 1;
      let offset = 0;
      if (wavePos > 0.42 && wavePos < 0.47) offset = -10;
      else if (wavePos >= 0.47 && wavePos < 0.51) offset = 7;
      else if (wavePos >= 0.51 && wavePos < 0.56) offset = -4;
      if (i === 0) eg.moveTo(px, ecgY + offset);
      else eg.lineTo(px, ecgY + offset);
    }
    eg.strokePath();

    // 4. Red Emergency Lights flash when patient timer runs out!
    const em = this.emergencyGfx;
    em.clear();
    if (this.screen === 'playing' && this.activePatient?.inOvertime) {
      const pulse = 0.5 + 0.5 * Math.sin(this.ecgPhase * 1.4);
      const alpha = 0.14 + pulse * 0.24;
      em.lineStyle(14, 0xff2a54, alpha + 0.18);
      em.strokeRect(7, hudH + 7, w - 14, h - hudH - 14);

      // Flashing red beacon rings around patient monitor
      em.lineStyle(5, 0xff2a54, 0.4 + pulse * 0.55);
      em.strokeRoundedRect(
        patientX - patientW * 0.5 - 4,
        patientY - patientH * 0.5 - 4,
        patientW + 8,
        patientH + 8,
        16,
      );
    }
  }

  getStateSnapshot(): GameStateSnapshot {
    const gateBag = this.findActiveGateBag();
    const activeBag =
      gateBag && this.activePatient
        ? {
            bloodType: gateBag.bloodType,
            compatible: isCompatible(gateBag.bloodType, this.activePatient.bloodType),
          }
        : null;

    return {
      screen: this.screen,
      score: this.score,
      bestScore: this.bestScore,
      lives: Math.ceil(this.stability / 20),
      stability: Math.round(this.stability),
      combo: this.combo,
      bestCombo: this.bestCombo,
      wave: this.wave,
      patientsStabilized: this.patientsStabilized,
      gateRoute: this.gateRoute,
      beltSpeedMultiplier: Number(this.beltSpeedMult.toFixed(2)),
      clogRemaining: Number(this.clogRemaining.toFixed(2)),
      activePatient: this.activePatient
        ? {
            bloodType: this.activePatient.bloodType,
            unitsDelivered: this.activePatient.unitsDelivered,
            unitsNeeded: this.activePatient.unitsNeeded,
            timer: Number(this.activePatient.timer.toFixed(2)),
            inOvertime: this.activePatient.inOvertime,
          }
        : null,
      activeBag,
      player: {
        gateRoute: this.gateRoute,
        stability: Math.round(this.stability),
      },
    };
  }
}
