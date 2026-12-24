import Phaser from 'phaser';
import { loadState, saveState, registerAutoSave } from '@pillowfort/web-kit/platform';
import {
  DEFAULT_RECORD,
  MAST_CELL_BODY_HEIGHTS,
  PARTICLE_DEFS,
  WAVES,
  getWaveConfig,
} from '../config';
import { gameAudio } from '../audio';
import type {
  GameStateSnapshot,
  LaneChoice,
  ParticleKind,
  PersistentRecord,
  ScreenState,
} from '../types';

interface FlowParticle {
  id: number;
  kind: ParticleKind;
  isThreat: boolean;
  sprite: Phaser.GameObjects.Image;
  halo: Phaser.GameObjects.Arc;
  labelBg: Phaser.GameObjects.Rectangle;
  labelText: Phaser.GameObjects.Text;
  x: number;
  y: number;
  baseY: number;
  speed: number;
  phase: number;
  state: 'incoming' | 'routing_top' | 'routing_bottom' | 'resolved';
  routeProgress: number;
  routeStartX: number;
  routeStartY: number;
  resolved: boolean;
  dragActive: boolean;
  dragStartY: number;
}

interface AmbientMote {
  dot: Phaser.GameObjects.Image;
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  baseAlpha: number;
}

interface FloatingBanner {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface HistamineCloud {
  circle: Phaser.GameObjects.Arc;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
}

interface CalmWaveRing {
  ring: Phaser.GameObjects.Arc;
  life: number;
  maxLife: number;
  maxRadius: number;
}

interface LayoutMetrics {
  w: number;
  h: number;
  isCompact: boolean;
  isCoarsePointer: boolean;
  safeLeft: number;
  safeRight: number;
  safeTop: number;
  safeBottom: number;
  scale: number;
  spawnX: number;
  gateX: number;
  mastX: number;
  exitX: number;
  channelY: number;
  topLaneY: number;
  botLaneY: number;
  channelHalfH: number;
}

export class GameScene extends Phaser.Scene {
  // Persistent records
  private record: PersistentRecord = { ...DEFAULT_RECORD };
  private unsubscribeAutoSave: (() => void) | null = null;

  // Core game state
  private screen: ScreenState = 'title';
  private paused = false;
  private score = 0;
  private patience = 100;
  private readonly maxPatience = 100;
  private wave = 1;
  private waveProgress = 0;
  private streak = 0;
  private desensitization = 0;
  private toleranceLevel = 1;
  private mastSensitivity = 52;
  private gateLane: LaneChoice = 'tolerance';
  private sortedCorrect = 0;
  private sortedWrong = 0;
  private calmWaveSlowTimer = 0;
  private swellPulse = 0;
  private spawnTimerMs = 0;
  private heartbeatTimer = 0;
  private simTime = 0;
  private nextParticleId = 1;
  private endlessMode = false;
  private mastAlertFlashTimer = 0;
  private mastCalmFlashTimer = 0;
  private waveBannerTimer = 0;

  // Gamepad edge detection
  private prevGpUp = false;
  private prevGpDown = false;
  private prevGpA = false;
  private prevGpB = false;

  // Layout
  private layout!: LayoutMetrics;

  // World layers & visuals
  private bgImage!: Phaser.GameObjects.Image;
  private calmOverlay!: Phaser.GameObjects.Rectangle;
  private channelGfx!: Phaser.GameObjects.Graphics;
  private gateGfx!: Phaser.GameObjects.Graphics;
  private receptorGfx!: Phaser.GameObjects.Graphics;
  private swellGfx!: Phaser.GameObjects.Graphics;
  private mastSprite!: Phaser.GameObjects.Image;
  private mastCurrentTexture = 'mast_cell';
  private mastRingGfx!: Phaser.GameObjects.Graphics;

  // Interactive lane zones & labels
  private topLaneZone!: Phaser.GameObjects.Zone;
  private botLaneZone!: Phaser.GameObjects.Zone;
  private topLaneBadge!: Phaser.GameObjects.Container;
  private botLaneBadge!: Phaser.GameObjects.Container;
  private topLaneBg!: Phaser.GameObjects.Graphics;
  private botLaneBg!: Phaser.GameObjects.Graphics;
  private topLaneTitle!: Phaser.GameObjects.Text;
  private topLaneSub!: Phaser.GameObjects.Text;
  private botLaneTitle!: Phaser.GameObjects.Text;
  private botLaneSub!: Phaser.GameObjects.Text;

  // Calm Pulse button (near Mast Cell / bottom left)
  private calmBtnContainer!: Phaser.GameObjects.Container;
  private calmBtnBg!: Phaser.GameObjects.Graphics;
  private calmBtnText!: Phaser.GameObjects.Text;
  private calmBtnHit!: Phaser.GameObjects.Zone;

  // HUD objects
  private hudContainer!: Phaser.GameObjects.Container;
  private patiencePanelBg!: Phaser.GameObjects.Graphics;
  private patienceBarGfx!: Phaser.GameObjects.Graphics;
  private patienceLabel!: Phaser.GameObjects.Text;
  private patienceValueText!: Phaser.GameObjects.Text;

  private wavePanelBg!: Phaser.GameObjects.Graphics;
  private waveTitleText!: Phaser.GameObjects.Text;
  private waveProgressText!: Phaser.GameObjects.Text;

  private scorePanelBg!: Phaser.GameObjects.Graphics;
  private scoreValueText!: Phaser.GameObjects.Text;
  private streakBadgeText!: Phaser.GameObjects.Text;

  private muteBtnBg!: Phaser.GameObjects.Graphics;
  private muteBtnText!: Phaser.GameObjects.Text;
  private muteBtnZone!: Phaser.GameObjects.Zone;

  private bottomHintBg!: Phaser.GameObjects.Graphics;
  private bottomHintText!: Phaser.GameObjects.Text;

  private tolerancePanelBg!: Phaser.GameObjects.Graphics;
  private toleranceLabelText!: Phaser.GameObjects.Text;
  private sensitivityBarGfx!: Phaser.GameObjects.Graphics;

  private waveAnnounceContainer!: Phaser.GameObjects.Container;
  private waveAnnounceBg!: Phaser.GameObjects.Graphics;
  private waveAnnounceTitle!: Phaser.GameObjects.Text;
  private waveAnnounceSub!: Phaser.GameObjects.Text;

  // Overlays (Title, Victory, Game Over)
  private overlayContainer!: Phaser.GameObjects.Container;

  // Dynamic entities
  private particles: FlowParticle[] = [];
  private ambientMotes: AmbientMote[] = [];
  private banners: FloatingBanner[] = [];
  private clouds: HistamineCloud[] = [];
  private calmRings: CalmWaveRing[] = [];
  private draggingParticle: FlowParticle | null = null;
  private gateAngleCurrent = -0.42;

  constructor() {
    super('GameScene');
  }

  init(): void {
    this.screen = 'title';
    this.paused = false;
    this.score = 0;
    this.patience = this.maxPatience;
    this.wave = 1;
    this.waveProgress = 0;
    this.streak = 0;
    this.desensitization = 0;
    this.toleranceLevel = 1;
    this.mastSensitivity = 52;
    this.gateLane = 'tolerance';
    this.sortedCorrect = 0;
    this.sortedWrong = 0;
    this.calmWaveSlowTimer = 0;
    this.swellPulse = 0;
    this.spawnTimerMs = 600;
    this.heartbeatTimer = 0;
    this.simTime = 0;
    this.nextParticleId = 1;
    this.endlessMode = false;
    this.mastAlertFlashTimer = 0;
    this.mastCalmFlashTimer = 0;
    this.waveBannerTimer = 0;
    this.particles = [];
    this.ambientMotes = [];
    this.banners = [];
    this.clouds = [];
    this.calmRings = [];
    this.draggingParticle = null;
    this.gateAngleCurrent = -0.42;
  }

  create(): void {
    this.computeLayout(this.scale.width, this.scale.height);

    // Load saved best score asynchronously
    void loadState<PersistentRecord>('pollen_peacekeeper_records', DEFAULT_RECORD).then((saved) => {
      if (saved && typeof saved === 'object') {
        this.record = {
          schemaVersion: 1,
          bestScore: Number.isFinite(saved.bestScore) ? saved.bestScore : 0,
          highestWave: Number.isFinite(saved.highestWave) ? saved.highestWave : 1,
          bestToleranceLevel: Number.isFinite(saved.bestToleranceLevel)
            ? saved.bestToleranceLevel
            : 1,
        };
      }
    });

    this.unsubscribeAutoSave = registerAutoSave(
      () => ({
        pollen_peacekeeper_records: {
          schemaVersion: 1,
          bestScore: Math.max(this.record.bestScore, this.score),
          highestWave: Math.max(this.record.highestWave, this.wave),
          bestToleranceLevel: Math.max(this.record.bestToleranceLevel, this.toleranceLevel),
        },
      }),
      { intervalMs: 12000 },
    );

    this.createWorldLayers();
    this.createInteractiveZones();
    this.createHud();
    this.createOverlayContainer();
    this.bindInputs();

    this.layoutAll();
    this.showTitleOverlay();

    // Spawn a couple of gentle attract-mode particles for a lively title background
    this.spawnParticle('pollen', 0.22);
    this.spawnParticle('pathogen', 0.48);

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
      if (this.unsubscribeAutoSave) {
        this.unsubscribeAutoSave();
        this.unsubscribeAutoSave = null;
      }
    });
  }

  private computeLayout(w: number, h: number): void {
    const isCoarsePointer =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(pointer: coarse)').matches;
    const isCompact = w < 900 || h < 480;
    const scale = Math.min(w / 1280, h / 720);

    // Leave extra left safe zone on compact/phone viewports to clear host Play menu
    const safeLeft = isCompact ? 58 : 20;
    const safeRight = isCompact ? 16 : 20;
    const safeTop = isCompact ? 10 : 16;
    const safeBottom = isCompact ? 10 : 16;

    const channelY = h * 0.52;
    const laneSpread = Math.max(82, Math.min(168, h * 0.24));

    this.layout = {
      w,
      h,
      isCompact,
      isCoarsePointer,
      safeLeft,
      safeRight,
      safeTop,
      safeBottom,
      scale: Math.max(0.54, Math.min(1.25, scale)),
      spawnX: -48,
      gateX: w * 0.56,
      mastX: w * 0.67,
      exitX: w + 64,
      channelY,
      topLaneY: channelY - laneSpread,
      botLaneY: channelY + laneSpread,
      channelHalfH: Math.max(54, Math.min(92, h * 0.13)),
    };
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    if (!this.scene || !this.scene.isActive()) return;
    this.computeLayout(gameSize.width, gameSize.height);
    this.layoutAll();
  }

  private createWorldLayers(): void {
    this.bgImage = this.add.image(0, 0, 'vascular_bg').setOrigin(0.5, 0.5).setDepth(0);

    // Subtle soothing tint overlay when Calm Bonus is active
    this.calmOverlay = this.add
      .rectangle(0, 0, 100, 100, 0x34d399, 0)
      .setOrigin(0, 0)
      .setDepth(1);

    // Ambient floating golden pollen dust
    for (let i = 0; i < 24; i++) {
      const dot = this.add
        .image(0, 0, 'soft_dot')
        .setTint(i % 3 === 0 ? 0xffe082 : 0xffd54f)
        .setDepth(2)
        .setBlendMode(Phaser.BlendModes.ADD);
      const scale = 0.22 + Math.random() * 0.45;
      dot.setScale(scale);
      this.ambientMotes.push({
        dot,
        x: Math.random() * this.layout.w,
        y: Math.random() * this.layout.h,
        vx: 14 + Math.random() * 28,
        vy: (Math.random() - 0.5) * 14,
        phase: Math.random() * Math.PI * 2,
        baseAlpha: 0.18 + Math.random() * 0.3,
      });
    }

    // Channel guides & streamlines
    this.channelGfx = this.add.graphics().setDepth(3);

    // Swelling airway walls overlay (pulses on histamine detonation)
    this.swellGfx = this.add.graphics().setDepth(4);

    // Gate diverter valve graphics
    this.gateGfx = this.add.graphics().setDepth(8);

    // Mast Cell IgE receptors behind/around Mast Cell
    this.receptorGfx = this.add.graphics().setDepth(11);

    // Mast Cell desensitization ring
    this.mastRingGfx = this.add.graphics().setDepth(12);

    // Mast Cell character sprite
    this.mastSprite = this.add
      .image(0, 0, 'mast_cell')
      .setOrigin(0.5, 0.5)
      .setDepth(13)
      .setInteractive({ useHandCursor: true });
    this.mastSprite.on('pointerdown', () => {
      gameAudio.unlockAndPlayBgm();
      if (this.screen === 'playing') {
        if (!this.triggerCalmPulse()) {
          // Clicking Mast Cell when not fully charged toggles gate for intuitive play
          this.toggleGate();
        }
      }
    });
  }

  private createInteractiveZones(): void {
    // Top Lane (Tolerance) clickable zone & label badge
    this.topLaneZone = this.add
      .zone(0, 0, 260, 120)
      .setOrigin(0.5, 0.5)
      .setDepth(15)
      .setInteractive({ useHandCursor: true });
    this.topLaneZone.on('pointerdown', () => {
      gameAudio.unlockAndPlayBgm();
      if (this.screen === 'playing') {
        this.setGate('tolerance');
      }
    });

    this.topLaneBg = this.add.graphics();
    this.topLaneTitle = this.add
      .text(0, -10, '▲ TOLERANCE', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '20px',
        color: '#eafff2',
        stroke: '#0b4a2b',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5);
    this.topLaneSub = this.add
      .text(0, 11, 'Harmless Proteins', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '13px',
        color: '#c9ffe1',
      })
      .setOrigin(0.5, 0.5);
    this.topLaneBadge = this.add
      .container(0, 0, [this.topLaneBg, this.topLaneTitle, this.topLaneSub])
      .setDepth(14);

    // Bottom Lane (Quarantine) clickable zone & label badge
    this.botLaneZone = this.add
      .zone(0, 0, 260, 120)
      .setOrigin(0.5, 0.5)
      .setDepth(15)
      .setInteractive({ useHandCursor: true });
    this.botLaneZone.on('pointerdown', () => {
      gameAudio.unlockAndPlayBgm();
      if (this.screen === 'playing') {
        this.setGate('quarantine');
      }
    });

    this.botLaneBg = this.add.graphics();
    this.botLaneTitle = this.add
      .text(0, -10, '▼ QUARANTINE', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '20px',
        color: '#eef2ff',
        stroke: '#1e1b4b',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5);
    this.botLaneSub = this.add
      .text(0, 11, 'Real Threats', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '13px',
        color: '#c7d2fe',
      })
      .setOrigin(0.5, 0.5);
    this.botLaneBadge = this.add
      .container(0, 0, [this.botLaneBg, this.botLaneTitle, this.botLaneSub])
      .setDepth(14);

    // Calm Pulse button (Desensitization trigger)
    this.calmBtnBg = this.add.graphics();
    this.calmBtnText = this.add
      .text(0, 0, 'CALM PULSE 0%', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '16px',
        color: '#ffffff',
        stroke: '#0a3d24',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5);
    this.calmBtnHit = this.add
      .zone(0, 0, 180, 46)
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true });
    this.calmBtnHit.on('pointerdown', () => {
      gameAudio.unlockAndPlayBgm();
      if (this.screen === 'playing') {
        this.triggerCalmPulse();
      }
    });
    this.calmBtnContainer = this.add
      .container(0, 0, [this.calmBtnBg, this.calmBtnText, this.calmBtnHit])
      .setDepth(22);
  }

  private createHud(): void {
    this.patiencePanelBg = this.add.graphics();
    this.patienceBarGfx = this.add.graphics();
    this.patienceLabel = this.add
      .text(0, 0, 'AIRWAY CALMNESS', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '14px',
        color: '#fff3e0',
        stroke: '#3a1420',
        strokeThickness: 3,
      })
      .setOrigin(0, 0.5);
    this.patienceValueText = this.add
      .text(0, 0, '100%', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '15px',
        color: '#a7f3d0',
        stroke: '#1b2e26',
        strokeThickness: 3,
      })
      .setOrigin(1, 0.5);

    this.wavePanelBg = this.add.graphics();
    this.waveTitleText = this.add
      .text(0, 0, 'WAVE 1 • SPRING BREEZE', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '17px',
        color: '#fffbeb',
        stroke: '#3a1420',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5);
    this.waveProgressText = this.add
      .text(0, 0, '0 / 12 Sorted', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '13px',
        color: '#fde68a',
      })
      .setOrigin(0.5, 0.5);

    this.scorePanelBg = this.add.graphics();
    this.scoreValueText = this.add
      .text(0, 0, '0', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '22px',
        color: '#fff8e1',
        stroke: '#3a1420',
        strokeThickness: 4,
      })
      .setOrigin(1, 0.5);
    this.streakBadgeText = this.add
      .text(0, 0, 'STREAK x1', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '13px',
        color: '#ffd54f',
      })
      .setOrigin(1, 0.5);

    this.muteBtnBg = this.add.graphics();
    this.muteBtnText = this.add
      .text(0, 0, 'SFX ON', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '13px',
        color: '#fff8e1',
      })
      .setOrigin(0.5, 0.5);
    this.muteBtnZone = this.add
      .zone(0, 0, 64, 44)
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true });
    this.muteBtnZone.on('pointerdown', () => {
      gameAudio.unlockAndPlayBgm();
      const muted = gameAudio.toggleMute();
      this.muteBtnText.setText(muted ? 'MUTED' : 'SFX ON');
      this.drawHudPanels();
    });

    this.tolerancePanelBg = this.add.graphics();
    this.sensitivityBarGfx = this.add.graphics();
    this.toleranceLabelText = this.add
      .text(0, 0, 'TOLERANCE LV.1 • IgE CALM', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '14px',
        color: '#fff8e1',
        stroke: '#3a1420',
        strokeThickness: 3,
      })
      .setOrigin(0, 0.5);

    this.bottomHintBg = this.add.graphics();
    this.bottomHintText = this.add
      .text(0, 0, '', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '13px',
        color: '#fff3e0',
      })
      .setOrigin(1, 0.5);

    this.hudContainer = this.add
      .container(0, 0, [
        this.patiencePanelBg,
        this.patienceBarGfx,
        this.patienceLabel,
        this.patienceValueText,
        this.wavePanelBg,
        this.waveTitleText,
        this.waveProgressText,
        this.scorePanelBg,
        this.scoreValueText,
        this.streakBadgeText,
        this.muteBtnBg,
        this.muteBtnText,
        this.muteBtnZone,
        this.tolerancePanelBg,
        this.sensitivityBarGfx,
        this.toleranceLabelText,
        this.bottomHintBg,
        this.bottomHintText,
      ])
      .setDepth(25);
    this.hudContainer.setScrollFactor(0, 0, true);

    // Wave announcement banner (brief center toast)
    this.waveAnnounceBg = this.add.graphics();
    this.waveAnnounceTitle = this.add
      .text(0, -10, 'WAVE 1', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: '28px',
        color: '#fffbeb',
        stroke: '#3a1420',
        strokeThickness: 5,
      })
      .setOrigin(0.5, 0.5);
    this.waveAnnounceSub = this.add
      .text(0, 16, 'Spring Breeze', {
        fontFamily: 'VarelaRound, sans-serif',
        fontSize: '15px',
        color: '#fde68a',
      })
      .setOrigin(0.5, 0.5);
    this.waveAnnounceContainer = this.add
      .container(0, 0, [this.waveAnnounceBg, this.waveAnnounceTitle, this.waveAnnounceSub])
      .setDepth(28)
      .setAlpha(0);
    this.waveAnnounceContainer.setScrollFactor(0, 0, true);
  }

  private createOverlayContainer(): void {
    this.overlayContainer = this.add.container(0, 0).setDepth(40);
    this.overlayContainer.setScrollFactor(0, 0, true);
  }

  private bindInputs(): void {
    const kb = this.input.keyboard;
    if (kb) {
      kb.on('keydown-W', () => this.handleGateKey('tolerance'));
      kb.on('keydown-UP', () => this.handleGateKey('tolerance'));
      kb.on('keydown-A', () => this.handleGateKey('tolerance'));
      kb.on('keydown-LEFT', () => this.handleGateKey('tolerance'));

      kb.on('keydown-S', () => this.handleGateKey('quarantine'));
      kb.on('keydown-DOWN', () => this.handleGateKey('quarantine'));
      kb.on('keydown-D', () => this.handleGateKey('quarantine'));
      kb.on('keydown-RIGHT', () => this.handleGateKey('quarantine'));

      kb.on('keydown-SPACE', () => {
        gameAudio.unlockAndPlayBgm();
        if (this.screen === 'playing') {
          this.toggleGate();
        } else if (this.screen === 'title' || this.screen === 'gameover') {
          this.startNewRun();
        } else if (this.screen === 'victory') {
          this.continueEndless();
        }
      });

      kb.on('keydown-ENTER', () => {
        gameAudio.unlockAndPlayBgm();
        if (this.screen === 'title' || this.screen === 'gameover') {
          this.startNewRun();
        } else if (this.screen === 'victory') {
          this.continueEndless();
        }
      });

      kb.on('keydown-E', () => {
        gameAudio.unlockAndPlayBgm();
        if (this.screen === 'playing') this.triggerCalmPulse();
      });
      kb.on('keydown-SHIFT', () => {
        gameAudio.unlockAndPlayBgm();
        if (this.screen === 'playing') this.triggerCalmPulse();
      });

      kb.on('keydown-M', () => {
        gameAudio.unlockAndPlayBgm();
        const muted = gameAudio.toggleMute();
        this.muteBtnText.setText(muted ? 'MUTED' : 'SFX ON');
        this.drawHudPanels();
      });
    }

    // Global pointer move & up for direct particle drag-flick sorting
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.draggingParticle || this.screen !== 'playing') return;
      const p = this.draggingParticle;
      if (p.state !== 'incoming') {
        this.draggingParticle = null;
        return;
      }
      const dy = pointer.y - p.dragStartY;
      p.y = Phaser.Math.Clamp(pointer.y, this.layout.topLaneY - 24, this.layout.botLaneY + 24);
      if (Math.abs(dy) >= 26) {
        const chosen: LaneChoice = dy < 0 ? 'tolerance' : 'quarantine';
        p.dragActive = false;
        this.draggingParticle = null;
        this.routeParticle(p, chosen, true);
      }
    });

    this.input.on('pointerup', () => {
      if (this.draggingParticle) {
        this.draggingParticle.dragActive = false;
        this.draggingParticle = null;
      }
    });
  }

  private handleGateKey(lane: LaneChoice): void {
    gameAudio.unlockAndPlayBgm();
    if (this.screen === 'playing') {
      this.setGate(lane);
    }
  }

  private layoutAll(): void {
    const { w, h, isCompact, isCoarsePointer, mastX, channelY, topLaneY, botLaneY, gateX } =
      this.layout;

    // Cover viewport with vascular background while preserving aspect ratio
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bgImage.setPosition(w / 2, h / 2).setScale(bgScale);

    this.calmOverlay.setPosition(0, 0).setSize(w, h);

    // Position Mast Cell at junction right side
    this.mastSprite.setPosition(mastX, channelY);
    this.applyMastCellVisual(this.mastCurrentTexture);

    // Position interactive lane zones on right half of the junction
    const zoneCenterX = (gateX + w) * 0.52;
    const zoneWidth = Math.max(180, (w - gateX) * 0.82);
    const zoneHeight = Math.max(76, Math.min(130, h * 0.24));

    this.topLaneZone.setPosition(zoneCenterX, topLaneY).setSize(zoneWidth, zoneHeight);
    this.botLaneZone.setPosition(zoneCenterX, botLaneY).setSize(zoneWidth, zoneHeight);

    const badgeX = Math.min(w - (isCompact ? 96 : 126), mastX + (isCompact ? 118 : 165));
    this.topLaneBadge.setPosition(badgeX, topLaneY);
    this.botLaneBadge.setPosition(badgeX, botLaneY);

    const titleSz = isCompact ? '16px' : '20px';
    const subSz = isCompact ? '12px' : '13px';
    this.topLaneTitle.setFontSize(titleSz);
    this.topLaneSub.setFontSize(subSz);
    this.botLaneTitle.setFontSize(titleSz);
    this.botLaneSub.setFontSize(subSz);

    // Calm Pulse button sits neatly below the Mast Cell / bottom-center-left
    const calmBtnX = isCompact ? Math.max(this.layout.safeLeft + 100, w * 0.42) : mastX;
    const calmBtnY = isCompact ? h - 28 : Math.min(h - 40, botLaneY + 72);
    this.calmBtnContainer.setPosition(calmBtnX, calmBtnY);

    // Update control hint copy based on device pointer type
    if (isCoarsePointer || isCompact) {
      this.bottomHintText.setText('Tap Lanes or Flick Particles • Tap Mast Cell to Calm');
    } else {
      this.bottomHintText.setText('W/S or Tap Lanes • Drag Particles • E: Calm Pulse');
    }

    this.waveAnnounceContainer.setPosition(w * 0.5, h * 0.3);

    this.drawChannelAndLanes();
    this.drawLaneBadges();
    this.drawHudPanels();
    this.drawCalmPulseButton();

    // Rebuild active overlay so it stays centered on resize
    if (this.screen === 'title') {
      this.showTitleOverlay();
    } else if (this.screen === 'victory') {
      this.showVictoryOverlay();
    } else if (this.screen === 'gameover') {
      this.showGameOverOverlay();
    }
  }

  private applyMastCellVisual(textureKey: string): void {
    this.mastCurrentTexture = textureKey;
    this.mastSprite.setTexture(textureKey);
    const bodyH = MAST_CELL_BODY_HEIGHTS[textureKey] ?? 301;
    const targetDiameter = Math.max(82, Math.min(138, 124 * this.layout.scale));
    const scale = targetDiameter / bodyH;
    this.mastSprite.setScale(scale);
    // mast_cell_alarm body sits lower in its 512px canvas (center y ~352/512 = 0.688)
    const originY = textureKey === 'mast_cell_alarm' ? 0.688 : 0.5;
    this.mastSprite.setOrigin(0.5, originY);
  }

  private drawChannelAndLanes(): void {
    const g = this.channelGfx;
    g.clear();
    const { w, gateX, channelY, topLaneY, botLaneY, channelHalfH } = this.layout;

    // Soft glowing central conveyor corridor
    g.fillStyle(0xfff5e4, 0.22);
    g.fillRoundedRect(0, channelY - channelHalfH, gateX + 26, channelHalfH * 2, 16);
    g.lineStyle(3, 0xffd8a8, 0.48);
    g.lineBetween(0, channelY - channelHalfH, gateX, channelY - channelHalfH);
    g.lineBetween(0, channelY + channelHalfH, gateX, channelY + channelHalfH);

    // Top lane (Tolerance - warm emerald/botanical green)
    const topActive = this.gateLane === 'tolerance';
    g.fillStyle(0x10b981, topActive ? 0.28 : 0.12);
    g.beginPath();
    g.moveTo(gateX - 10, channelY - channelHalfH * 0.85);
    g.lineTo(w, topLaneY - channelHalfH * 0.72);
    g.lineTo(w, topLaneY + channelHalfH * 0.72);
    g.lineTo(gateX + 12, channelY - 4);
    g.closePath();
    g.fillPath();

    g.lineStyle(topActive ? 4 : 2, 0x34d399, topActive ? 0.92 : 0.4);
    g.lineBetween(gateX - 6, channelY - channelHalfH * 0.85, w, topLaneY - channelHalfH * 0.72);
    g.lineBetween(gateX + 12, channelY - 4, w, topLaneY + channelHalfH * 0.72);

    // Bottom lane (Quarantine - crisp cobalt/indigo shield)
    const botActive = this.gateLane === 'quarantine';
    g.fillStyle(0x6366f1, botActive ? 0.3 : 0.12);
    g.beginPath();
    g.moveTo(gateX + 12, channelY + 4);
    g.lineTo(w, botLaneY - channelHalfH * 0.72);
    g.lineTo(w, botLaneY + channelHalfH * 0.72);
    g.lineTo(gateX - 10, channelY + channelHalfH * 0.85);
    g.closePath();
    g.fillPath();

    g.lineStyle(botActive ? 4 : 2, 0x818cf8, botActive ? 0.92 : 0.4);
    g.lineBetween(gateX + 12, channelY + 4, w, botLaneY - channelHalfH * 0.72);
    g.lineBetween(gateX - 6, channelY + channelHalfH * 0.85, w, botLaneY + channelHalfH * 0.72);

    // Animated chevron flow arrows along incoming channel
    const spacing = 86;
    const offset = (this.simTime * 75) % spacing;
    g.lineStyle(3, 0xffecb3, 0.35);
    for (let x = offset; x < gateX - 28; x += spacing) {
      g.lineBetween(x - 10, channelY - 12, x + 2, channelY);
      g.lineBetween(x + 2, channelY, x - 10, channelY + 12);
    }
  }

  private drawLaneBadges(): void {
    const bw = this.layout.isCompact ? 156 : 196;
    const bh = this.layout.isCompact ? 46 : 54;
    const topActive = this.gateLane === 'tolerance';
    const botActive = this.gateLane === 'quarantine';

    this.topLaneBg.clear();
    this.topLaneBg.fillStyle(topActive ? 0x065f46 : 0x1a382e, topActive ? 0.92 : 0.72);
    this.topLaneBg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 14);
    this.topLaneBg.lineStyle(topActive ? 3.5 : 2, topActive ? 0x6ee7b7 : 0x34d399, topActive ? 1 : 0.55);
    this.topLaneBg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 14);

    this.botLaneBg.clear();
    this.botLaneBg.fillStyle(botActive ? 0x312e81 : 0x1e1b3a, botActive ? 0.92 : 0.72);
    this.botLaneBg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 14);
    this.botLaneBg.lineStyle(botActive ? 3.5 : 2, botActive ? 0xa5b4fc : 0x818cf8, botActive ? 1 : 0.55);
    this.botLaneBg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 14);
  }

  private drawGateDiverter(): void {
    const g = this.gateGfx;
    g.clear();
    const { gateX, channelY, scale } = this.layout;
    const targetAngle = this.gateLane === 'tolerance' ? -0.46 : 0.46;
    this.gateAngleCurrent = Phaser.Math.Linear(this.gateAngleCurrent, targetAngle, 0.24);

    const len = Math.max(54, 78 * scale);
    const tipX = gateX + Math.cos(this.gateAngleCurrent) * len;
    const tipY = channelY + Math.sin(this.gateAngleCurrent) * len;

    const activeColor = this.gateLane === 'tolerance' ? 0x34d399 : 0x818cf8;

    // Glowing organic hinge base
    g.fillStyle(0x2b121c, 0.85);
    g.fillCircle(gateX, channelY, 18 * scale);
    g.lineStyle(4, activeColor, 0.95);
    g.strokeCircle(gateX, channelY, 18 * scale);

    // Diverter arm
    g.lineStyle(12 * scale, 0x2b121c, 0.85);
    g.lineBetween(gateX, channelY, tipX, tipY);
    g.lineStyle(7 * scale, activeColor, 1);
    g.lineBetween(gateX, channelY, tipX, tipY);

    // Glowing tip orb
    g.fillStyle(0xffffff, 0.95);
    g.fillCircle(tipX, tipY, 6 * scale);
  }

  private drawMastReceptorsAndRing(): void {
    const g = this.receptorGfx;
    g.clear();
    const rg = this.mastRingGfx;
    rg.clear();

    const { mastX, channelY, scale } = this.layout;
    const radius = Math.max(46, 66 * scale);
    const stress = Phaser.Math.Clamp(this.mastSensitivity / 100, 0, 1);

    // Draw 6 animated Y-shaped IgE receptors around the Mast Cell
    const receptorColor =
      stress > 0.72 ? 0xff3d71 : stress > 0.42 ? 0xffb74d : 0x34d399;
    const count = 6;
    for (let i = 0; i < count; i++) {
      const baseAngle = (i / count) * Math.PI * 2 + Math.PI / 6;
      const twitch =
        stress > 0.45
          ? Math.sin(this.simTime * (8 + stress * 16) + i * 2.1) * 0.14 * stress
          : Math.sin(this.simTime * 2.4 + i) * 0.05;
      const angle = baseAngle + twitch;

      const stalkLen = (16 + stress * 12) * scale;
      const forkLen = (11 + stress * 5) * scale;
      const forkSpread = 0.46 - (1 - stress) * 0.12;

      const x0 = mastX + Math.cos(angle) * (radius * 0.88);
      const y0 = channelY + Math.sin(angle) * (radius * 0.88);
      const x1 = mastX + Math.cos(angle) * (radius * 0.88 + stalkLen);
      const y1 = channelY + Math.sin(angle) * (radius * 0.88 + stalkLen);

      const fx1 = x1 + Math.cos(angle - forkSpread) * forkLen;
      const fy1 = y1 + Math.sin(angle - forkSpread) * forkLen;
      const fx2 = x1 + Math.cos(angle + forkSpread) * forkLen;
      const fy2 = y1 + Math.sin(angle + forkSpread) * forkLen;

      g.lineStyle(Math.max(3, 4.2 * scale), receptorColor, 0.92);
      g.lineBetween(x0, y0, x1, y1);
      g.lineBetween(x1, y1, fx1, fy1);
      g.lineBetween(x1, y1, fx2, fy2);

      // Tiny glowing IgE binding tips
      g.fillStyle(0xfffbeb, 0.9);
      g.fillCircle(fx1, fy1, 2.8 * scale);
      g.fillCircle(fx2, fy2, 2.8 * scale);
    }

    // Desensitization progress ring around Mast Cell
    const ringR = radius + 24 * scale;
    rg.lineStyle(5 * scale, 0x1f2937, 0.45);
    rg.strokeCircle(mastX, channelY, ringR);

    const frac = Phaser.Math.Clamp(this.desensitization / 100, 0, 1);
    if (frac > 0.01) {
      const ready = this.desensitization >= 100;
      const pulseAlpha = ready ? 0.78 + 0.22 * Math.sin(this.simTime * 9) : 0.9;
      rg.lineStyle(6 * scale, ready ? 0x6ee7b7 : 0xfcd34d, pulseAlpha);
      rg.beginPath();
      rg.arc(
        mastX,
        channelY,
        ringR,
        -Math.PI / 2,
        -Math.PI / 2 + Math.PI * 2 * frac,
        false,
      );
      rg.strokePath();
    }
  }

  private drawAirwaySwell(): void {
    const g = this.swellGfx;
    g.clear();
    if (this.swellPulse <= 0.01) return;

    const { w, h } = this.layout;
    const thickness = Math.min(90, 68 * this.swellPulse);
    g.fillStyle(0xff2e63, 0.36 * this.swellPulse);
    g.fillRect(0, 0, w, thickness);
    g.fillRect(0, h - thickness, w, thickness);
  }

  private drawCalmPulseButton(): void {
    const ready = this.desensitization >= 100;
    const bw = this.layout.isCompact ? 168 : 194;
    const bh = 44;
    this.calmBtnBg.clear();

    if (ready) {
      const glow = 0.85 + 0.15 * Math.sin(this.simTime * 8);
      this.calmBtnBg.fillStyle(0x059669, 0.96);
      this.calmBtnBg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 22);
      this.calmBtnBg.lineStyle(3.5, 0xa7f3d0, glow);
      this.calmBtnBg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 22);
      this.calmBtnText.setText('CALM PULSE READY!');
      this.calmBtnText.setColor('#ecfdf5');
    } else {
      const pct = Math.min(100, Math.floor(this.desensitization));
      this.calmBtnBg.fillStyle(0x2d1822, 0.84);
      this.calmBtnBg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 22);
      // Inner progress fill
      const fillW = ((bw - 8) * pct) / 100;
      if (fillW > 4) {
        this.calmBtnBg.fillStyle(0x10b981, 0.45);
        this.calmBtnBg.fillRoundedRect(-bw / 2 + 4, -bh / 2 + 4, fillW, bh - 8, 18);
      }
      this.calmBtnBg.lineStyle(2, 0xfcd34d, 0.6);
      this.calmBtnBg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 22);
      this.calmBtnText.setText(`MICRO-EXPOSURE ${pct}%`);
      this.calmBtnText.setColor('#fef3c7');
    }

    this.calmBtnText.setFontSize(this.layout.isCompact ? '13px' : '15px');
    this.calmBtnHit.setSize(bw, bh);
    this.calmBtnContainer.setVisible(this.screen === 'playing');
  }

  private drawHudPanels(): void {
    const { w, h, isCompact, safeLeft, safeRight, safeTop, safeBottom } = this.layout;
    const panelH = isCompact ? 48 : 56;
    const topY = safeTop;

    // 1. Left Panel: Airway Calmness (Station Patience)
    const patW = isCompact ? Math.min(200, w * 0.25) : 250;
    const patX = safeLeft;
    this.patiencePanelBg.clear();
    this.patiencePanelBg.fillStyle(0x281019, 0.86);
    this.patiencePanelBg.fillRoundedRect(patX, topY, patW, panelH, 14);
    this.patiencePanelBg.lineStyle(2, 0xfdba74, 0.55);
    this.patiencePanelBg.strokeRoundedRect(patX, topY, patW, panelH, 14);

    this.patienceLabel
      .setFontSize(isCompact ? '12px' : '14px')
      .setPosition(patX + 12, topY + (isCompact ? 14 : 16));
    const patPct = Math.max(0, Math.round(this.patience));
    this.patienceValueText
      .setFontSize(isCompact ? '13px' : '15px')
      .setText(`${patPct}%`)
      .setColor(patPct > 55 ? '#6ee7b7' : patPct > 28 ? '#fde68a' : '#fda4af')
      .setPosition(patX + patW - 12, topY + (isCompact ? 14 : 16));

    // Patience bar fill
    const barX = patX + 12;
    const barY = topY + (isCompact ? 29 : 34);
    const barW = patW - 24;
    const barH = isCompact ? 10 : 12;
    this.patienceBarGfx.clear();
    this.patienceBarGfx.fillStyle(0x451a28, 0.9);
    this.patienceBarGfx.fillRoundedRect(barX, barY, barW, barH, 6);
    const fillColor = patPct > 55 ? 0x34d399 : patPct > 28 ? 0xfbbf24 : 0xf43f5e;
    if (patPct > 0) {
      this.patienceBarGfx.fillStyle(fillColor, 1);
      this.patienceBarGfx.fillRoundedRect(barX, barY, Math.max(6, (barW * patPct) / 100), barH, 6);
    }

    // 2. Center Panel: Wave & Progress
    const waveCfg = getWaveConfig(this.wave);
    const waveW = isCompact ? Math.min(230, w * 0.3) : 286;
    const waveX = w * 0.5 - waveW / 2;
    this.wavePanelBg.clear();
    this.wavePanelBg.fillStyle(0x281019, 0.86);
    this.wavePanelBg.fillRoundedRect(waveX, topY, waveW, panelH, 14);
    this.wavePanelBg.lineStyle(2, 0xfde68a, 0.55);
    this.wavePanelBg.strokeRoundedRect(waveX, topY, waveW, panelH, 14);

    this.waveTitleText
      .setFontSize(isCompact ? '13px' : '16px')
      .setText(`WAVE ${this.wave} • ${waveCfg.title.toUpperCase()}`)
      .setPosition(w * 0.5, topY + (isCompact ? 16 : 19));
    this.waveProgressText
      .setFontSize(isCompact ? '12px' : '13px')
      .setText(`${this.waveProgress} / ${waveCfg.targetSorts} Sorted`)
      .setPosition(w * 0.5, topY + (isCompact ? 34 : 39));

    // 3. Right Panel: Score + Streak + Mute button
    const muteW = isCompact ? 56 : 64;
    const muteH = 44;
    const muteX = w - safeRight - muteW / 2;
    const muteY = topY + panelH / 2;

    this.muteBtnBg.clear();
    this.muteBtnBg.fillStyle(gameAudio.isMuted() ? 0x4c1d2e : 0x281019, 0.88);
    this.muteBtnBg.fillRoundedRect(muteX - muteW / 2, muteY - muteH / 2, muteW, muteH, 12);
    this.muteBtnBg.lineStyle(2, 0xfdba74, 0.55);
    this.muteBtnBg.strokeRoundedRect(muteX - muteW / 2, muteY - muteH / 2, muteW, muteH, 12);
    this.muteBtnText.setPosition(muteX, muteY).setFontSize(isCompact ? '12px' : '13px');
    this.muteBtnZone.setPosition(muteX, muteY).setSize(muteW, muteH);

    const scoreW = isCompact ? 132 : 168;
    const scoreX = muteX - muteW / 2 - 10 - scoreW;
    this.scorePanelBg.clear();
    this.scorePanelBg.fillStyle(0x281019, 0.86);
    this.scorePanelBg.fillRoundedRect(scoreX, topY, scoreW, panelH, 14);
    this.scorePanelBg.lineStyle(2, this.isCalmBonusActive() ? 0x34d399 : 0xfdba74, 0.72);
    this.scorePanelBg.strokeRoundedRect(scoreX, topY, scoreW, panelH, 14);

    this.scoreValueText
      .setFontSize(isCompact ? '18px' : '22px')
      .setText(this.score.toLocaleString())
      .setPosition(scoreX + scoreW - 12, topY + (isCompact ? 17 : 19));
    const mult = this.getStreakMultiplier();
    const calmTag = this.isCalmBonusActive() ? 'CALM x' : 'STREAK x';
    this.streakBadgeText
      .setFontSize(isCompact ? '11px' : '13px')
      .setText(`${calmTag}${mult} (${this.streak})`)
      .setColor(this.isCalmBonusActive() ? '#6ee7b7' : '#fde68a')
      .setPosition(scoreX + scoreW - 12, topY + (isCompact ? 36 : 40));

    // 4. Bottom-Left Panel: Tolerance Level & IgE Sensitivity
    const tolW = isCompact ? 196 : 254;
    const tolH = isCompact ? 42 : 48;
    const tolX = isCompact ? 14 : safeLeft;
    const tolY = h - safeBottom - tolH;

    this.tolerancePanelBg.clear();
    this.tolerancePanelBg.fillStyle(0x281019, 0.86);
    this.tolerancePanelBg.fillRoundedRect(tolX, tolY, tolW, tolH, 12);
    this.tolerancePanelBg.lineStyle(2, 0xfdba74, 0.5);
    this.tolerancePanelBg.strokeRoundedRect(tolX, tolY, tolW, tolH, 12);

    const sensPct = Math.round(this.mastSensitivity);
    const sensState = sensPct >= 75 ? 'HAIR-TRIGGER!' : sensPct >= 45 ? 'TWITCHY' : 'CALM';
    this.toleranceLabelText
      .setFontSize(isCompact ? '11px' : '13px')
      .setText(`TOLERANCE LV.${this.toleranceLevel} • IgE ${sensState}`)
      .setColor(sensPct >= 75 ? '#fda4af' : sensPct >= 45 ? '#fde68a' : '#6ee7b7')
      .setPosition(tolX + 10, tolY + (isCompact ? 13 : 15));

    const sBarX = tolX + 10;
    const sBarY = tolY + (isCompact ? 26 : 30);
    const sBarW = tolW - 20;
    const sBarH = 9;
    this.sensitivityBarGfx.clear();
    this.sensitivityBarGfx.fillStyle(0x451a28, 0.9);
    this.sensitivityBarGfx.fillRoundedRect(sBarX, sBarY, sBarW, sBarH, 5);
    const sCol = sensPct >= 75 ? 0xff3d71 : sensPct >= 45 ? 0xfbbf24 : 0x34d399;
    if (sensPct > 0) {
      this.sensitivityBarGfx.fillStyle(sCol, 1);
      this.sensitivityBarGfx.fillRoundedRect(
        sBarX,
        sBarY,
        Math.max(5, (sBarW * sensPct) / 100),
        sBarH,
        5,
      );
    }

    // 5. Bottom-Right Control Hint (hidden on very tight mobile if overlapping Calm Pulse button)
    const showHint = !isCompact || w >= 720;
    this.bottomHintBg.setVisible(showHint && this.screen === 'playing');
    this.bottomHintText.setVisible(showHint && this.screen === 'playing');
    if (showHint) {
      this.bottomHintText.setFontSize(isCompact ? '11px' : '13px');
      const hintW = Math.min(w * 0.44, this.bottomHintText.width + 24);
      const hintH = 30;
      const hintX = w - safeRight - hintW;
      const hintY = h - safeBottom - hintH;
      this.bottomHintBg.clear();
      this.bottomHintBg.fillStyle(0x281019, 0.78);
      this.bottomHintBg.fillRoundedRect(hintX, hintY, hintW, hintH, 10);
      this.bottomHintText.setPosition(w - safeRight - 12, hintY + hintH / 2);
    }

    const showHud = this.screen === 'playing';
    this.hudContainer.setVisible(showHud);
  }

  private clearOverlay(): void {
    this.overlayContainer.removeAll(true);
  }

  private showTitleOverlay(): void {
    this.clearOverlay();
    const { w, h, isCompact } = this.layout;

    // Subtle warm vignette scrim so live animated world remains visible behind card
    const scrim = this.add.rectangle(0, 0, w, h, 0x1e0b12, 0.54).setOrigin(0, 0);

    const cardW = Math.min(w - 36, isCompact ? 560 : 650);
    const cardH = Math.min(h - 32, isCompact ? 320 : 440);
    const cx = w / 2;
    const cy = h / 2;

    const cardBg = this.add.graphics();
    cardBg.fillStyle(0x2b111c, 0.94);
    cardBg.fillRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 24);
    cardBg.lineStyle(3.5, 0xfdba74, 0.85);
    cardBg.strokeRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 24);

    const title = this.add
      .text(cx, cy - cardH * 0.34, 'POLLEN PEACEKEEPER', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: isCompact ? '32px' : '46px',
        color: '#fffbeb',
        stroke: '#581c2b',
        strokeThickness: 7,
      })
      .setOrigin(0.5, 0.5);

    const subtitle = this.add
      .text(
        cx,
        cy - cardH * 0.2,
        'Calm overzealous Mast Cells by routing harmless proteins to Tolerance!',
        {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: isCompact ? '13px' : '16px',
          color: '#fde68a',
          align: 'center',
          wordWrap: { width: cardW - 48 },
        },
      )
      .setOrigin(0.5, 0.5);

    // Visual sorting legend row (Harmless vs Threat)
    const legendY = cy - cardH * 0.01;
    const boxW = cardW * 0.43;
    const boxH = isCompact ? 86 : 112;
    const leftBoxX = cx - cardW * 0.24;
    const rightBoxX = cx + cardW * 0.24;

    const legendGfx = this.add.graphics();
    // Left box: Tolerance (Harmless)
    legendGfx.fillStyle(0x064e3b, 0.72);
    legendGfx.fillRoundedRect(leftBoxX - boxW / 2, legendY - boxH / 2, boxW, boxH, 16);
    legendGfx.lineStyle(2, 0x34d399, 0.8);
    legendGfx.strokeRoundedRect(leftBoxX - boxW / 2, legendY - boxH / 2, boxW, boxH, 16);

    // Right box: Quarantine (Threats)
    legendGfx.fillStyle(0x1e1b4b, 0.78);
    legendGfx.fillRoundedRect(rightBoxX - boxW / 2, legendY - boxH / 2, boxW, boxH, 16);
    legendGfx.lineStyle(2, 0x818cf8, 0.8);
    legendGfx.strokeRoundedRect(rightBoxX - boxW / 2, legendY - boxH / 2, boxW, boxH, 16);

    const tolHeader = this.add
      .text(leftBoxX, legendY - boxH * 0.3, 'TOP: TOLERANCE', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: isCompact ? '14px' : '17px',
        color: '#6ee7b7',
      })
      .setOrigin(0.5, 0.5);

    const quarHeader = this.add
      .text(rightBoxX, legendY - boxH * 0.3, 'BOTTOM: QUARANTINE', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: isCompact ? '14px' : '17px',
        color: '#a5b4fc',
      })
      .setOrigin(0.5, 0.5);

    const iconSize = isCompact ? 34 : 44;
    const iconY = legendY + boxH * 0.12;
    const pollenIcon = this.add
      .image(leftBoxX - boxW * 0.27, iconY, 'pollen')
      .setDisplaySize(iconSize, iconSize);
    const peanutIcon = this.add
      .image(leftBoxX, iconY, 'peanut')
      .setDisplaySize(iconSize * 0.82, iconSize);
    const danderIcon = this.add
      .image(leftBoxX + boxW * 0.27, iconY, 'dander')
      .setDisplaySize(iconSize, iconSize);

    const pathIcon = this.add
      .image(rightBoxX - boxW * 0.2, iconY, 'pathogen')
      .setDisplaySize(iconSize * 1.15, iconSize * 0.9);
    const helmIcon = this.add
      .image(rightBoxX + boxW * 0.2, iconY, 'helminth')
      .setDisplaySize(iconSize * 1.35, iconSize * 0.72);

    const bestLabel = this.add
      .text(
        cx,
        cy + cardH * 0.21,
        this.record.bestScore > 0
          ? `Best Score: ${this.record.bestScore.toLocaleString()}  •  Fill Micro-Exposure to Calm IgE!`
          : 'Route Harmless Proteins to fill Micro-Exposure & prevent Histamine Grenades!',
        {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: isCompact ? '12px' : '14px',
          color: '#fed7aa',
          align: 'center',
          wordWrap: { width: cardW - 44 },
        },
      )
      .setOrigin(0.5, 0.5);

    // Primary Start CTA button
    const btnW = isCompact ? 200 : 240;
    const btnH = isCompact ? 48 : 56;
    const btnY = cy + cardH * 0.36;

    const btnBg = this.add.graphics();
    btnBg.fillStyle(0x10b981, 1);
    btnBg.fillRoundedRect(cx - btnW / 2, btnY - btnH / 2, btnW, btnH, 28);
    btnBg.lineStyle(3, 0xa7f3d0, 1);
    btnBg.strokeRoundedRect(cx - btnW / 2, btnY - btnH / 2, btnW, btnH, 28);

    const btnText = this.add
      .text(cx, btnY, 'START SHIFT', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: isCompact ? '22px' : '26px',
        color: '#ffffff',
        stroke: '#064e3b',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5);

    const btnZone = this.add
      .zone(cx, btnY, btnW, btnH)
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true });
    btnZone.on('pointerdown', () => {
      gameAudio.unlockAndPlayBgm();
      this.startNewRun();
    });

    this.overlayContainer.add([
      scrim,
      cardBg,
      title,
      subtitle,
      legendGfx,
      tolHeader,
      quarHeader,
      pollenIcon,
      peanutIcon,
      danderIcon,
      pathIcon,
      helmIcon,
      bestLabel,
      btnBg,
      btnText,
      btnZone,
    ]);
  }

  private showVictoryOverlay(): void {
    this.clearOverlay();
    const { w, h, isCompact } = this.layout;
    const scrim = this.add.rectangle(0, 0, w, h, 0x0b261d, 0.62).setOrigin(0, 0);

    const cardW = Math.min(w - 36, isCompact ? 480 : 540);
    const cardH = Math.min(h - 32, isCompact ? 290 : 360);
    const cx = w / 2;
    const cy = h / 2;

    const cardBg = this.add.graphics();
    cardBg.fillStyle(0x122b23, 0.95);
    cardBg.fillRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 24);
    cardBg.lineStyle(3.5, 0x6ee7b7, 0.9);
    cardBg.strokeRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 24);

    const mastIcon = this.add
      .image(cx, cy - cardH * 0.34, 'mast_cell_calm')
      .setDisplaySize(isCompact ? 56 : 72, isCompact ? 56 : 72);

    const title = this.add
      .text(cx, cy - cardH * 0.14, 'SHIFT COMPLETE!', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: isCompact ? '30px' : '38px',
        color: '#a7f3d0',
        stroke: '#064e3b',
        strokeThickness: 6,
      })
      .setOrigin(0.5, 0.5);

    const total = Math.max(1, this.sortedCorrect + this.sortedWrong);
    const acc = Math.round((this.sortedCorrect / total) * 100);
    const stats = this.add
      .text(
        cx,
        cy + cardH * 0.06,
        `Score: ${this.score.toLocaleString()}   •   Best: ${Math.max(this.record.bestScore, this.score).toLocaleString()}\nAccuracy: ${acc}%   •   Tolerance Lv.${this.toleranceLevel}`,
        {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: isCompact ? '14px' : '16px',
          color: '#ecfdf5',
          align: 'center',
          lineSpacing: 6,
        },
      )
      .setOrigin(0.5, 0.5);

    const btnW = isCompact ? 170 : 196;
    const btnH = isCompact ? 46 : 52;
    const btnY = cy + cardH * 0.32;

    // Left button: Endless Shift
    const endX = cx - btnW * 0.56;
    const endBg = this.add.graphics();
    endBg.fillStyle(0x10b981, 1);
    endBg.fillRoundedRect(endX - btnW / 2, btnY - btnH / 2, btnW, btnH, 26);
    endBg.lineStyle(2.5, 0xa7f3d0, 1);
    endBg.strokeRoundedRect(endX - btnW / 2, btnY - btnH / 2, btnW, btnH, 26);
    const endTxt = this.add
      .text(endX, btnY, 'ENDLESS SHIFT', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: isCompact ? '16px' : '19px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0.5);
    const endZone = this.add
      .zone(endX, btnY, btnW, btnH)
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true });
    endZone.on('pointerdown', () => {
      gameAudio.unlockAndPlayBgm();
      this.continueEndless();
    });

    // Right button: Play Again
    const repX = cx + btnW * 0.56;
    const repBg = this.add.graphics();
    repBg.fillStyle(0x334155, 1);
    repBg.fillRoundedRect(repX - btnW / 2, btnY - btnH / 2, btnW, btnH, 26);
    repBg.lineStyle(2.5, 0xcbd5e1, 0.8);
    repBg.strokeRoundedRect(repX - btnW / 2, btnY - btnH / 2, btnW, btnH, 26);
    const repTxt = this.add
      .text(repX, btnY, 'PLAY AGAIN', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: isCompact ? '16px' : '19px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0.5);
    const repZone = this.add
      .zone(repX, btnY, btnW, btnH)
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true });
    repZone.on('pointerdown', () => {
      gameAudio.unlockAndPlayBgm();
      this.startNewRun();
    });

    this.overlayContainer.add([
      scrim,
      cardBg,
      mastIcon,
      title,
      stats,
      endBg,
      endTxt,
      endZone,
      repBg,
      repTxt,
      repZone,
    ]);
  }

  private showGameOverOverlay(): void {
    this.clearOverlay();
    const { w, h, isCompact } = this.layout;
    const scrim = this.add.rectangle(0, 0, w, h, 0x260812, 0.68).setOrigin(0, 0);

    const cardW = Math.min(w - 36, isCompact ? 460 : 520);
    const cardH = Math.min(h - 32, isCompact ? 290 : 360);
    const cx = w / 2;
    const cy = h / 2;

    const cardBg = this.add.graphics();
    cardBg.fillStyle(0x2f101c, 0.96);
    cardBg.fillRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 24);
    cardBg.lineStyle(3.5, 0xfb7185, 0.9);
    cardBg.strokeRoundedRect(cx - cardW / 2, cy - cardH / 2, cardW, cardH, 24);

    const mastIcon = this.add
      .image(cx, cy - cardH * 0.34, 'mast_cell_alarm')
      .setOrigin(0.5, 0.688)
      .setScale((isCompact ? 56 : 70) / 289);

    const title = this.add
      .text(cx, cy - cardH * 0.13, 'AIRWAY SWOLLEN!', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: isCompact ? '30px' : '38px',
        color: '#fda4af',
        stroke: '#4c0519',
        strokeThickness: 6,
      })
      .setOrigin(0.5, 0.5);

    const total = Math.max(1, this.sortedCorrect + this.sortedWrong);
    const acc = Math.round((this.sortedCorrect / total) * 100);
    const stats = this.add
      .text(
        cx,
        cy + cardH * 0.06,
        `Score: ${this.score.toLocaleString()}   •   Best: ${Math.max(this.record.bestScore, this.score).toLocaleString()}\nReached Wave ${this.wave}   •   Accuracy: ${acc}%   •   Tolerance Lv.${this.toleranceLevel}`,
        {
          fontFamily: 'VarelaRound, sans-serif',
          fontSize: isCompact ? '13px' : '16px',
          color: '#ffe4e6',
          align: 'center',
          lineSpacing: 6,
        },
      )
      .setOrigin(0.5, 0.5);

    const btnW = isCompact ? 200 : 230;
    const btnH = isCompact ? 48 : 54;
    const btnY = cy + cardH * 0.33;

    const btnBg = this.add.graphics();
    btnBg.fillStyle(0xf43f5e, 1);
    btnBg.fillRoundedRect(cx - btnW / 2, btnY - btnH / 2, btnW, btnH, 27);
    btnBg.lineStyle(3, 0xfecdd3, 1);
    btnBg.strokeRoundedRect(cx - btnW / 2, btnY - btnH / 2, btnW, btnH, 27);

    const btnTxt = this.add
      .text(cx, btnY, 'RESTART SHIFT', {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: isCompact ? '20px' : '24px',
        color: '#ffffff',
        stroke: '#4c0519',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5);

    const btnZone = this.add
      .zone(cx, btnY, btnW, btnH)
      .setOrigin(0.5, 0.5)
      .setInteractive({ useHandCursor: true });
    btnZone.on('pointerdown', () => {
      gameAudio.unlockAndPlayBgm();
      this.startNewRun();
    });

    this.overlayContainer.add([scrim, cardBg, mastIcon, title, stats, btnBg, btnTxt, btnZone]);
  }

  public startNewRun(): void {
    this.clearParticles();
    this.clearOverlay();
    this.screen = 'playing';
    this.paused = false;
    this.score = 0;
    this.patience = this.maxPatience;
    this.wave = 1;
    this.waveProgress = 0;
    this.streak = 0;
    this.desensitization = 0;
    this.toleranceLevel = 1;
    this.mastSensitivity = 48;
    this.gateLane = 'tolerance';
    this.sortedCorrect = 0;
    this.sortedWrong = 0;
    this.calmWaveSlowTimer = 0;
    this.swellPulse = 0;
    this.spawnTimerMs = 450;
    this.endlessMode = false;
    this.mastAlertFlashTimer = 0;
    this.mastCalmFlashTimer = 0;

    this.announceWave(1);
    this.drawChannelAndLanes();
    this.drawLaneBadges();
    this.drawHudPanels();
    this.drawCalmPulseButton();
  }

  private continueEndless(): void {
    this.clearOverlay();
    this.endlessMode = true;
    this.screen = 'playing';
    this.wave += 1;
    this.waveProgress = 0;
    this.patience = Math.min(this.maxPatience, this.patience + 25);
    this.spawnTimerMs = 600;
    this.announceWave(this.wave);
    this.drawHudPanels();
    this.drawCalmPulseButton();
  }

  private announceWave(waveNum: number): void {
    const cfg = getWaveConfig(waveNum);
    this.waveAnnounceTitle.setText(`WAVE ${waveNum} • ${cfg.title.toUpperCase()}`);
    this.waveAnnounceSub.setText(cfg.subtitle);
    const bw = Math.max(300, this.waveAnnounceTitle.width + 52);
    const bh = 74;
    this.waveAnnounceBg.clear();
    this.waveAnnounceBg.fillStyle(0x281019, 0.9);
    this.waveAnnounceBg.fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 18);
    this.waveAnnounceBg.lineStyle(3, 0xfde68a, 0.85);
    this.waveAnnounceBg.strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 18);
    this.waveAnnounceContainer.setAlpha(1);
    this.waveBannerTimer = 2.4;
  }

  public setGate(lane: LaneChoice): void {
    if (this.gateLane === lane) return;
    this.gateLane = lane;
    gameAudio.playGateSwitch(lane === 'tolerance');
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(10);
    }
    this.drawChannelAndLanes();
    this.drawLaneBadges();
  }

  private toggleGate(): void {
    this.setGate(this.gateLane === 'tolerance' ? 'quarantine' : 'tolerance');
  }

  public triggerCalmPulse(): boolean {
    if (this.screen !== 'playing' || this.desensitization < 100) return false;

    this.desensitization = Math.max(0, this.desensitization - 100);
    this.toleranceLevel += 1;
    this.mastSensitivity = Math.max(12, this.mastSensitivity - 48);
    this.patience = Math.min(this.maxPatience, this.patience + 14);
    this.calmWaveSlowTimer = 4.2;
    this.mastCalmFlashTimer = 2.6;

    const bonus = 250 * this.toleranceLevel;
    this.score += bonus;
    this.syncBestRecord();

    gameAudio.playDesensitizeWave();
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([15, 40, 20]);
    }

    // Expanding botanical-emerald calm wave ring
    const ring = this.add
      .circle(this.layout.mastX, this.layout.channelY, 36)
      .setStrokeStyle(6, 0x6ee7b7, 0.95)
      .setFillStyle(0x34d399, 0.16)
      .setDepth(16);
    this.calmRings.push({
      ring,
      life: 0,
      maxLife: 0.95,
      maxRadius: Math.max(this.layout.w, this.layout.h) * 0.65,
    });

    this.spawnSparkleBurst(this.layout.mastX, this.layout.channelY, 0x6ee7b7, 16);
    this.spawnFloatingBanner(
      this.layout.mastX,
      this.layout.channelY - 64,
      `DESENSITIZED! LV.${this.toleranceLevel} +${bonus}`,
      '#6ee7b7',
    );

    this.drawHudPanels();
    this.drawCalmPulseButton();
    return true;
  }

  private isCalmBonusActive(): boolean {
    return this.streak >= 4 || this.calmWaveSlowTimer > 0;
  }

  private getStreakMultiplier(): number {
    if (this.streak >= 12) return 4;
    if (this.streak >= 8) return 3;
    if (this.streak >= 4) return 2;
    return 1;
  }

  private clearParticles(): void {
    for (const p of this.particles) {
      p.sprite.destroy();
      p.halo.destroy();
      p.labelBg.destroy();
      p.labelText.destroy();
    }
    this.particles = [];
    this.draggingParticle = null;
  }

  private spawnParticle(forcedKind?: ParticleKind, startFraction = 0): void {
    const waveCfg = getWaveConfig(this.wave);
    let kind: ParticleKind;
    if (forcedKind) {
      kind = forcedKind;
    } else {
      const harmlessPool = waveCfg.allowedKinds.filter((k) => !PARTICLE_DEFS[k].isThreat);
      const threatPool = waveCfg.allowedKinds.filter((k) => PARTICLE_DEFS[k].isThreat);
      const pickThreat = Math.random() < waveCfg.threatRatio;
      const pool = pickThreat && threatPool.length > 0 ? threatPool : harmlessPool;
      kind = pool[Math.floor(Math.random() * pool.length)];
    }

    const def = PARTICLE_DEFS[kind];
    const startX =
      startFraction > 0
        ? this.layout.w * startFraction
        : this.layout.spawnX;
    const laneJitter = (Math.random() - 0.5) * (this.layout.channelHalfH * 0.72);
    const startY = this.layout.channelY + laneJitter;

    const targetPx = Math.max(46, def.displaySize * this.layout.scale);
    const spriteScale = targetPx / def.sourceBodyWidth;

    const halo = this.add
      .circle(startX, startY, targetPx * 0.54, def.accentColor, def.isThreat ? 0.24 : 0.2)
      .setStrokeStyle(2.5, def.accentColor, def.isThreat ? 0.85 : 0.75)
      .setDepth(9);

    const sprite = this.add
      .image(startX, startY, def.textureKey)
      .setScale(spriteScale)
      .setDepth(10)
      .setInteractive({ useHandCursor: true });

    const labelText = this.add
      .text(startX, startY + targetPx * 0.56, def.shortLabel, {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: this.layout.isCompact ? '10px' : '11px',
        color: def.isThreat ? '#ffe4e6' : '#fffbeb',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(10.6);

    const labelBg = this.add
      .rectangle(
        startX,
        startY + targetPx * 0.56,
        labelText.width + 10,
        16,
        def.isThreat ? 0x581128 : 0x164e3b,
        0.82,
      )
      .setDepth(10.5);

    const particle: FlowParticle = {
      id: this.nextParticleId++,
      kind,
      isThreat: def.isThreat,
      sprite,
      halo,
      labelBg,
      labelText,
      x: startX,
      y: startY,
      baseY: startY,
      speed: waveCfg.baseSpeed * (0.94 + Math.random() * 0.14),
      phase: Math.random() * Math.PI * 2,
      state: 'incoming',
      routeProgress: 0,
      routeStartX: startX,
      routeStartY: startY,
      resolved: false,
      dragActive: false,
      dragStartY: startY,
    };

    // Enable direct drag-flick sorting on any incoming particle
    sprite.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      gameAudio.unlockAndPlayBgm();
      if (this.screen !== 'playing' || particle.state !== 'incoming') return;
      particle.dragActive = true;
      particle.dragStartY = pointer.y;
      this.draggingParticle = particle;
    });

    this.particles.push(particle);
  }

  private routeParticle(p: FlowParticle, lane: LaneChoice, viaDirectFlick: boolean): void {
    if (p.state !== 'incoming') return;
    p.state = lane === 'tolerance' ? 'routing_top' : 'routing_bottom';
    p.routeProgress = 0;
    p.routeStartX = p.x;
    p.routeStartY = p.y;

    if (this.screen === 'playing') {
      this.evaluateSort(p, lane, viaDirectFlick);
    }
  }

  private evaluateSort(p: FlowParticle, lane: LaneChoice, viaDirectFlick: boolean): void {
    if (p.resolved) return;
    p.resolved = true;

    const correct =
      (lane === 'tolerance' && !p.isThreat) || (lane === 'quarantine' && p.isThreat);

    const def = PARTICLE_DEFS[p.kind];
    const fxX = Math.max(this.layout.gateX, p.x);
    const fxY = lane === 'tolerance' ? this.layout.topLaneY : this.layout.botLaneY;

    if (correct) {
      this.sortedCorrect += 1;
      this.streak += 1;
      this.waveProgress += 1;
      const mult = this.getStreakMultiplier();
      const flickBonus = viaDirectFlick ? 15 : 0;
      const pts = (def.points + flickBonus) * mult;
      this.score += pts;

      if (!p.isThreat) {
        // Harmless protein routed to Tolerance -> builds Micro-Exposure Desensitization!
        this.desensitization = Math.min(125, this.desensitization + 22);
        this.mastSensitivity = Math.max(10, this.mastSensitivity - 6);
        gameAudio.playToleranceChime(this.streak);
        this.spawnSparkleBurst(fxX, fxY, 0x6ee7b7, 10);
        this.spawnFloatingBanner(fxX, fxY - 24, `TOLERATED! +${pts}`, '#6ee7b7');

        // Auto-trigger calm pulse on overflow so players always get rewarded
        if (this.desensitization >= 120) {
          this.triggerCalmPulse();
        }
      } else {
        // Real threat routed to Quarantine -> neutralized!
        gameAudio.playQuarantinePop(this.streak);
        this.spawnSparkleBurst(fxX, fxY, 0xa5b4fc, 12);
        this.spawnFloatingBanner(fxX, fxY - 24, `QUARANTINED! +${pts}`, '#a5b4fc');
      }

      if (this.isCalmBonusActive()) {
        this.patience = Math.min(this.maxPatience, this.patience + 1.8);
      }

      this.syncBestRecord();
      this.checkWaveCompletion();
    } else {
      // Wrong classification -> Histamine Grenade or Pathogen Breach!
      this.sortedWrong += 1;
      this.streak = 0;

      if (!p.isThreat && lane === 'quarantine') {
        // False alarm on harmless protein -> Histamine Grenade!
        this.triggerHistamineGrenade(
          fxX,
          fxY,
          18,
          'FALSE ALARM! HISTAMINE -18%',
        );
      } else {
        // Real threat slipped into Tolerance -> Airway Breach!
        this.triggerHistamineGrenade(
          fxX,
          fxY,
          22,
          'THREAT BREACH! -22%',
        );
      }
    }

    this.drawHudPanels();
    this.drawCalmPulseButton();
  }

  private triggerHistamineGrenade(x: number, y: number, damage: number, message: string): void {
    this.patience = Math.max(0, this.patience - damage);
    this.mastSensitivity = Math.min(95, this.mastSensitivity + 16);
    this.swellPulse = 1.0;
    this.mastAlertFlashTimer = 1.3;

    gameAudio.playHistamineBoom();
    this.cameras.main.shake(260, 0.011);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate([30, 30, 40]);
    }

    // Glowing histamine cloud puffs
    const colors = [0xff2e63, 0xff6b6b, 0xfbbf24, 0xd946ef];
    for (let i = 0; i < 12; i++) {
      const angle = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 40 + Math.random() * 110;
      const c = this.add
        .circle(x, y, 16 + Math.random() * 14, colors[i % colors.length], 0.72)
        .setDepth(18);
      this.clouds.push({
        circle: c,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0,
        maxLife: 0.75 + Math.random() * 0.35,
        startScale: 0.5,
        endScale: 2.1 + Math.random() * 0.9,
      });
    }

    this.spawnFloatingBanner(x, y - 28, message, '#fda4af');

    if (this.patience <= 0) {
      this.handleGameOver();
    }
  }

  private checkWaveCompletion(): void {
    const waveCfg = getWaveConfig(this.wave);
    if (this.waveProgress < waveCfg.targetSorts) return;

    gameAudio.playWaveClear();
    this.syncBestRecord();

    if (!this.endlessMode && this.wave >= WAVES.length) {
      this.screen = 'victory';
      this.clearParticles();
      this.drawHudPanels();
      this.drawCalmPulseButton();
      this.showVictoryOverlay();
      return;
    }

    this.wave += 1;
    this.waveProgress = 0;
    this.patience = Math.min(this.maxPatience, this.patience + 18);
    this.announceWave(this.wave);
  }

  private handleGameOver(): void {
    this.screen = 'gameover';
    this.syncBestRecord();
    this.clearParticles();
    this.drawHudPanels();
    this.drawCalmPulseButton();
    this.showGameOverOverlay();
  }

  private syncBestRecord(): void {
    const improved =
      this.score > this.record.bestScore ||
      this.wave > this.record.highestWave ||
      this.toleranceLevel > this.record.bestToleranceLevel;
    if (!improved) return;
    this.record = {
      schemaVersion: 1,
      bestScore: Math.max(this.record.bestScore, this.score),
      highestWave: Math.max(this.record.highestWave, this.wave),
      bestToleranceLevel: Math.max(this.record.bestToleranceLevel, this.toleranceLevel),
    };
    void saveState('pollen_peacekeeper_records', this.record);
  }

  private spawnSparkleBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const star = this.add
        .image(x, y, 'sparkle_star')
        .setTint(color)
        .setScale(0.35 + Math.random() * 0.45)
        .setDepth(19)
        .setBlendMode(Phaser.BlendModes.ADD);
      const angle = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const dist = 34 + Math.random() * 64;
      this.tweens.add({
        targets: star,
        x: x + Math.cos(angle) * dist,
        y: y + Math.sin(angle) * dist,
        alpha: 0,
        scale: 0.08,
        angle: 120,
        duration: 460 + Math.random() * 220,
        ease: 'Cubic.easeOut',
        onComplete: () => star.destroy(),
      });
    }
  }

  private spawnFloatingBanner(x: number, y: number, msg: string, color: string): void {
    const clampedX = Phaser.Math.Clamp(x, 120, this.layout.w - 120);
    const clampedY = Phaser.Math.Clamp(y, 82, this.layout.h - 70);
    const txt = this.add
      .text(clampedX, clampedY, msg, {
        fontFamily: 'LilitaOne, sans-serif',
        fontSize: this.layout.isCompact ? '16px' : '20px',
        color,
        stroke: '#240b14',
        strokeThickness: 5,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(26);
    this.banners.push({ text: txt, vy: -42, life: 0, maxLife: 1.05 });
  }

  private pollGamepad(): void {
    if (typeof navigator === 'undefined' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const gp = pads?.[0];
    if (!gp) return;

    const up = (gp.axes[1] ?? 0) < -0.5 || Boolean(gp.buttons[12]?.pressed);
    const down = (gp.axes[1] ?? 0) > 0.5 || Boolean(gp.buttons[13]?.pressed);
    const btnA = Boolean(gp.buttons[0]?.pressed);
    const btnB = Boolean(gp.buttons[1]?.pressed || gp.buttons[2]?.pressed);

    if (up && !this.prevGpUp && this.screen === 'playing') this.setGate('tolerance');
    if (down && !this.prevGpDown && this.screen === 'playing') this.setGate('quarantine');
    if (btnA && !this.prevGpA) {
      gameAudio.unlockAndPlayBgm();
      if (this.screen === 'playing') this.toggleGate();
      else if (this.screen === 'title' || this.screen === 'gameover') this.startNewRun();
      else if (this.screen === 'victory') this.continueEndless();
    }
    if (btnB && !this.prevGpB && this.screen === 'playing') {
      this.triggerCalmPulse();
    }

    this.prevGpUp = up;
    this.prevGpDown = down;
    this.prevGpA = btnA;
    this.prevGpB = btnB;
  }

  update(_time: number, delta: number): void {
    if (this.paused) return;
    const dt = Math.min(0.05, delta / 1000);
    this.pollGamepad();
    this.stepSimulation(dt);
  }

  public stepSimulation(dt: number): void {
    this.simTime += dt;

    // Ambient golden pollen motes
    for (const m of this.ambientMotes) {
      m.x += m.vx * dt;
      m.y += (m.vy + Math.sin(this.simTime * 1.4 + m.phase) * 10) * dt;
      if (m.x > this.layout.w + 20) m.x = -20;
      if (m.y < -20) m.y = this.layout.h + 20;
      if (m.y > this.layout.h + 20) m.y = -20;
      m.dot.setPosition(m.x, m.y);
      m.dot.setAlpha(m.baseAlpha + 0.14 * Math.sin(this.simTime * 2.5 + m.phase));
    }

    // Smooth calm bonus tint overlay
    const targetCalmAlpha = this.screen === 'playing' && this.isCalmBonusActive() ? 0.13 : 0;
    this.calmOverlay.setAlpha(
      Phaser.Math.Linear(this.calmOverlay.alpha, targetCalmAlpha, Math.min(1, dt * 4)),
    );

    // Decay timers
    if (this.calmWaveSlowTimer > 0) this.calmWaveSlowTimer = Math.max(0, this.calmWaveSlowTimer - dt);
    if (this.swellPulse > 0) this.swellPulse = Math.max(0, this.swellPulse - dt * 1.6);
    if (this.mastAlertFlashTimer > 0) {
      this.mastAlertFlashTimer = Math.max(0, this.mastAlertFlashTimer - dt);
    }
    if (this.mastCalmFlashTimer > 0) {
      this.mastCalmFlashTimer = Math.max(0, this.mastCalmFlashTimer - dt);
    }
    if (this.waveBannerTimer > 0) {
      this.waveBannerTimer = Math.max(0, this.waveBannerTimer - dt);
      if (this.waveBannerTimer < 0.5) {
        this.waveAnnounceContainer.setAlpha(this.waveBannerTimer / 0.5);
      }
    }

    // Reassuring heartbeat pulse during active calm gameplay
    if (this.screen === 'playing') {
      this.heartbeatTimer += dt;
      const beatInterval = this.isCalmBonusActive() ? 1.55 : 2.3;
      if (this.heartbeatTimer >= beatInterval) {
        this.heartbeatTimer = 0;
        gameAudio.playHeartbeat();
      }
    }

    // Mast Cell sensitivity & expression state
    if (this.screen === 'playing') {
      const waveCfg = getWaveConfig(this.wave);
      const calmFactor = this.isCalmBonusActive() ? 0.45 : 1.0;
      const tolMitigation = Math.max(0.55, 1 - (this.toleranceLevel - 1) * 0.08);
      this.mastSensitivity += waveCfg.sensitivityRisePerSec * calmFactor * tolMitigation * dt;

      // If overzealous Mast Cell hits 100% hair-trigger sensitivity, it misfires a Histamine Grenade!
      if (this.mastSensitivity >= 100) {
        this.mastSensitivity = 56;
        this.triggerHistamineGrenade(
          this.layout.mastX,
          this.layout.channelY,
          14,
          'OVERZEALOUS MAST CELL! -14%',
        );
      }

      // Gentle recovery when calm bonus is active
      if (this.isCalmBonusActive() && this.patience < this.maxPatience) {
        this.patience = Math.min(this.maxPatience, this.patience + 1.4 * dt);
      }

      // Spawn timer
      this.spawnTimerMs -= dt * 1000 * (this.isCalmBonusActive() ? 0.85 : 1.0);
      if (this.spawnTimerMs <= 0) {
        this.spawnParticle();
        this.spawnTimerMs = waveCfg.spawnIntervalMs * (0.88 + Math.random() * 0.24);
      }
    } else if (this.screen === 'title') {
      // Gentle attract-mode spawns
      this.spawnTimerMs -= dt * 1000;
      if (this.spawnTimerMs <= 0 && this.particles.length < 4) {
        this.spawnParticle();
        this.spawnTimerMs = 2100;
      }
    }

    // Update Mast Cell expression & gentle breathing/jitter
    const desiredMastTex =
      this.mastAlertFlashTimer > 0 || this.mastSensitivity >= 74
        ? 'mast_cell_alarm'
        : this.mastCalmFlashTimer > 0 || this.mastSensitivity <= 38 || this.isCalmBonusActive()
          ? 'mast_cell_calm'
          : 'mast_cell';
    if (desiredMastTex !== this.mastCurrentTexture) {
      this.applyMastCellVisual(desiredMastTex);
    }

    const jitter =
      this.mastSensitivity >= 70 && this.screen === 'playing'
        ? Math.sin(this.simTime * 36) * 3.2
        : 0;
    const breathe = Math.sin(this.simTime * 3.2) * 2.5;
    this.mastSprite.setPosition(this.layout.mastX + jitter, this.layout.channelY + breathe);

    // Update particles
    const speedFactor = this.isCalmBonusActive() ? 0.78 : 1.0;
    const widthScale = this.layout.w / 1280;
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      if (p.state === 'incoming') {
        p.x += p.speed * speedFactor * widthScale * dt;
        if (!p.dragActive) {
          p.y = p.baseY + Math.sin(this.simTime * 3.2 + p.phase) * 9;
        }
        p.sprite.setRotation(Math.sin(this.simTime * 2.2 + p.phase) * (p.isThreat ? 0.14 : 0.08));

        // Reached the Gate junction!
        if (p.x >= this.layout.gateX) {
          const lane =
            this.screen === 'title'
              ? p.isThreat
                ? 'quarantine'
                : 'tolerance'
              : this.gateLane;
          this.routeParticle(p, lane, false);
        }
      } else {
        const targetY = p.state === 'routing_top' ? this.layout.topLaneY : this.layout.botLaneY;
        p.routeProgress += dt * 1.45;
        const t = Math.min(1, p.routeProgress);
        const ease = 1 - Math.pow(1 - t, 2);
        p.x = Phaser.Math.Linear(p.routeStartX, this.layout.exitX, ease);
        p.y = Phaser.Math.Linear(p.routeStartY, targetY, Math.min(1, ease * 1.55));
        p.sprite.setRotation(p.sprite.rotation + dt * (p.state === 'routing_top' ? 1.2 : 3.2));

        if (p.routeProgress >= 1) {
          p.sprite.destroy();
          p.halo.destroy();
          p.labelBg.destroy();
          p.labelText.destroy();
          this.particles.splice(i, 1);
          continue;
        }
      }

      const def = PARTICLE_DEFS[p.kind];
      const labelOffsetY = Math.max(30, def.displaySize * this.layout.scale * 0.56);
      p.sprite.setPosition(p.x, p.y);
      p.halo.setPosition(p.x, p.y);
      p.labelBg.setPosition(p.x, p.y + labelOffsetY);
      p.labelText.setPosition(p.x, p.y + labelOffsetY);
    }

    // Update histamine clouds
    for (let i = this.clouds.length - 1; i >= 0; i--) {
      const c = this.clouds[i];
      c.life += dt;
      const t = Math.min(1, c.life / c.maxLife);
      c.circle.x += c.vx * dt * (1 - t * 0.6);
      c.circle.y += c.vy * dt * (1 - t * 0.6);
      c.circle.setScale(Phaser.Math.Linear(c.startScale, c.endScale, t));
      c.circle.setAlpha((1 - t) * 0.72);
      if (c.life >= c.maxLife) {
        c.circle.destroy();
        this.clouds.splice(i, 1);
      }
    }

    // Update calm wave rings
    for (let i = this.calmRings.length - 1; i >= 0; i--) {
      const r = this.calmRings[i];
      r.life += dt;
      const t = Math.min(1, r.life / r.maxLife);
      r.ring.setRadius(Phaser.Math.Linear(36, r.maxRadius, 1 - Math.pow(1 - t, 3)));
      r.ring.setAlpha(1 - t);
      if (r.life >= r.maxLife) {
        r.ring.destroy();
        this.calmRings.splice(i, 1);
      }
    }

    // Update floating banners
    for (let i = this.banners.length - 1; i >= 0; i--) {
      const b = this.banners[i];
      b.life += dt;
      b.text.y += b.vy * dt;
      const t = b.life / b.maxLife;
      b.text.setAlpha(t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1);
      if (b.life >= b.maxLife) {
        b.text.destroy();
        this.banners.splice(i, 1);
      }
    }

    // Redraw dynamic organic vector layers
    this.drawChannelAndLanes();
    this.drawGateDiverter();
    this.drawMastReceptorsAndRing();
    this.drawAirwaySwell();
    if (this.screen === 'playing') {
      this.drawHudPanels();
      this.drawCalmPulseButton();
    }
  }

  public setPaused(val: boolean): void {
    this.paused = val;
  }

  public getSnapshot(): GameStateSnapshot {
    const waveCfg = getWaveConfig(this.wave);
    return {
      screen: this.screen,
      score: this.score,
      bestScore: Math.max(this.record.bestScore, this.score),
      lives: Math.ceil(this.patience / 20),
      patience: Math.round(this.patience),
      maxPatience: this.maxPatience,
      wave: this.wave,
      waveTitle: waveCfg.title,
      waveProgress: this.waveProgress,
      waveTarget: waveCfg.targetSorts,
      streak: this.streak,
      calmBonusActive: this.isCalmBonusActive(),
      desensitization: Math.round(this.desensitization),
      toleranceLevel: this.toleranceLevel,
      mastSensitivity: Math.round(this.mastSensitivity),
      gateLane: this.gateLane,
      sortedCorrect: this.sortedCorrect,
      sortedWrong: this.sortedWrong,
      activeParticles: this.particles.length,
      player: {
        gateLane: this.gateLane,
        toleranceLevel: this.toleranceLevel,
        calmBonusActive: this.isCalmBonusActive(),
      },
    };
  }
}
