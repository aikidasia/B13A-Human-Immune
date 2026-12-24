import Phaser from 'phaser';
import {
  GEAR_CONFIGS,
  GENE_STAGES,
  computePurityRank,
  dnaToRnaComplement,
  getDnaBaseColor,
  rnaMatchesDna,
} from '../data/genes';
import { sound } from '../audio';
import type {
  DnaBase,
  GamePhase,
  GearConfig,
  GearId,
  GeneStageConfig,
  HudSnapshot,
  RnaBase,
  RunStats,
  StrandSlot,
  ViralBlockerEntity,
} from '../types';

interface LockProjectile {
  startX: number;
  startY: number;
  targetSlotIndex: number;
  rnaBase: RnaBase;
  color: number;
  t: number;
  duration: number;
}

interface EnergyWave {
  /** World X center of the pulse wave */
  x: number;
  radius: number;
  speed: number;
  intensity: number;
  color: number;
}

interface FloatingParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: number;
  ring?: boolean;
}

interface FloatingCallout {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

export interface SceneCallbacks {
  onReady: () => void;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onGameOver: (stats: RunStats) => void;
  onPauseChanged: (paused: boolean) => void;
}

const FLANK_BASES: DnaBase[] = ['A', 'T', 'C', 'G'];

export class HelixScene extends Phaser.Scene {
  private callbacks: SceneCallbacks;

  // Layout metrics
  private viewW = 1280;
  private viewH = 720;
  private helixY = 360;
  private helixAmp = 68;
  private slotSpacing = 48;
  private reticleX = 420;
  private reticleHalfW = 78;

  // Display objects
  private bgTile!: Phaser.GameObjects.TileSprite;
  private helixGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private cas9Sprite!: Phaser.GameObjects.Image;
  private repairSprite!: Phaser.GameObjects.Image;
  private pamBracketLabel!: Phaser.GameObjects.Text;
  private reticleHintLabel!: Phaser.GameObjects.Text;
  private baseLabelPool: Phaser.GameObjects.Text[] = [];
  private blockerSprites = new Map<number, Phaser.GameObjects.Image>();
  private callouts: FloatingCallout[] = [];

  // Simulation state
  private phase: GamePhase = 'title';
  private gearId: GearId = 'booster';
  private gear: GearConfig = GEAR_CONFIGS.booster;
  private stageIndex = 0;
  private stage: GeneStageConfig = GENE_STAGES[0];

  private score = 0;
  private purity = 100;
  private combo = 0;
  private maxCombo = 0;
  private genesRepaired = 0;
  private offTargetCuts = 0;
  private blockersCleared = 0;
  private shields = 0;

  private simTime = 0;
  private strandOffsetX = 0;
  private strandPeriodPx = 2200;
  private slots: StrandSlot[] = [];
  private targetSlotStartIdx = 0;
  private pamStartIdx = 0;

  // Cut & splice animation state
  private cas9CutAnim = 0; // 0..1
  private spliceTimer = 0;
  private spliceDuration = 3.8;
  private stageClearTimer = 0;
  private cutGapWidth = 0;
  private pamWasAligned = false;
  private screenShake = 0;
  private damageFlash = 0;
  private magentaSurge = 0;
  private statusToast = '';
  private statusToastTone: 'normal' | 'pam-ready' | 'splice-ready' | 'alert' = 'normal';
  private statusToastTimer = 0;

  // Viral blockers
  private blockers: ViralBlockerEntity[] = [];
  private nextBlockerId = 1;
  private blockerSpawnTimer = 5.0;

  // VFX pools
  private projectiles: LockProjectile[] = [];
  private energyWaves: EnergyWave[] = [];
  private particles: FloatingParticle[] = [];

  // Input / Gamepad
  private prevGamepadButtons: boolean[] = [];
  private hudEmitAccum = 0;

  // Bound listeners for cleanup
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private keydownHandler?: (e: KeyboardEvent) => void;

  constructor(callbacks: SceneCallbacks) {
    super({ key: 'HelixScene' });
    this.callbacks = callbacks;
  }

  public preload(): void {
    this.load.image('cell_backdrop', 'assets/backgrounds/cell_backdrop.png');
    this.load.image('cas9_scalpel', 'assets/sprites/cas9_scalpel.png');
    this.load.image('viral_blocker', 'assets/sprites/viral_blocker.png');
    this.load.image('repair_template', 'assets/sprites/repair_template.png');
  }

  public create(): void {
    // Reset per-create state safely
    this.baseLabelPool = [];
    this.blockerSprites.clear();
    this.callouts = [];
    this.projectiles = [];
    this.energyWaves = [];
    this.particles = [];
    this.blockers = [];

    this.viewW = this.scale.width;
    this.viewH = this.scale.height;

    // Seamless horizontally tiled background
    this.bgTile = this.add.tileSprite(0, 0, this.viewW, this.viewH, 'cell_backdrop');
    this.bgTile.setOrigin(0, 0);
    this.bgTile.setDepth(0);

    // Main double-helix vector graphics layer
    this.helixGfx = this.add.graphics();
    this.helixGfx.setDepth(10);

    // Pooled nucleotide labels (up to 48 visible bases at once)
    for (let i = 0; i < 48; i++) {
      const txt = this.add.text(0, 0, 'A', {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#03121c',
        strokeThickness: 4,
      });
      txt.setOrigin(0.5, 0.5);
      txt.setDepth(14);
      txt.setVisible(false);
      this.baseLabelPool.push(txt);
    }

    // PAM floating bracket label
    this.pamBracketLabel = this.add.text(0, 0, 'PAM • NGG', {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '13px',
      fontStyle: 'bold',
      color: '#ffe39b',
      backgroundColor: '#3a2404cc',
      padding: { x: 6, y: 2 },
    });
    this.pamBracketLabel.setOrigin(0.5, 1);
    this.pamBracketLabel.setDepth(18);
    this.pamBracketLabel.setVisible(false);

    // Reticle guide label
    this.reticleHintLabel = this.add.text(0, 0, 'CAS9 PAM RETICLE', {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#00f0ff',
      stroke: '#03121c',
      strokeThickness: 3,
    });
    this.reticleHintLabel.setOrigin(0.5, 0);
    this.reticleHintLabel.setDepth(18);

    // Cas9 Molecular Scissors sprite
    this.cas9Sprite = this.add.image(this.reticleX, this.helixY - 110, 'cas9_scalpel');
    this.cas9Sprite.setDepth(22);
    this.cas9Sprite.setOrigin(0.5, 0.65);

    // Donor Repair Template sprite (visible during splice phase)
    this.repairSprite = this.add.image(this.reticleX, this.helixY - 120, 'repair_template');
    this.repairSprite.setDepth(21);
    this.repairSprite.setVisible(false);

    // Foreground VFX layer (reticle lasers, lock projectiles, particles, cellular applause)
    this.fxGfx = this.add.graphics();
    this.fxGfx.setDepth(25);

    // Pointer interaction on canvas: tap blockers directly or tap cut gap to splice
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.phase === 'title' || this.phase === 'paused' || this.phase === 'gameover') return;
      sound.unlockAndStartBgm();

      // Check direct click/tap on any active viral blocker
      for (const blk of this.blockers) {
        if (!blk.alive) continue;
        const dist = Phaser.Math.Distance.Between(pointer.x, pointer.y, blk.x, blk.y);
        if (dist <= 62) {
          this.damageBlocker(blk);
          return;
        }
      }

      // If splicing, tapping near the helix completes the repair splice!
      if (this.phase === 'splicing' && Math.abs(pointer.y - this.helixY) < 130) {
        this.completeSplice();
      }
    });

    // Keyboard controls
    this.keydownHandler = (e: KeyboardEvent) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();

      if (this.phase === 'title') {
        if (key === 'enter' || key === ' ') {
          e.preventDefault();
          this.startRun(this.gearId);
        }
        return;
      }

      if (key === 'p' || key === 'escape') {
        if (this.phase === 'playing' || this.phase === 'splicing') {
          this.setPaused(true);
        } else if (this.phase === 'paused') {
          this.setPaused(false);
        }
        return;
      }

      if (this.phase === 'paused' || this.phase === 'gameover') return;

      if (key === 'a' || key === '1') {
        this.inputBase('A');
      } else if (key === 'u' || key === 't' || key === '2') {
        this.inputBase('U');
      } else if (key === 'c' || key === '3') {
        this.inputBase('C');
      } else if (key === 'g' || key === '4') {
        this.inputBase('G');
      } else if (key === ' ' || key === 'enter') {
        e.preventDefault();
        this.triggerCutOrSplice();
      } else if (key === 'e' || key === 'shift') {
        e.preventDefault();
        this.triggerPulseClear();
      }
    };
    window.addEventListener('keydown', this.keydownHandler);

    // Responsive layout
    this.applyLayout(this.viewW, this.viewH);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.applyLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    // Clean up listeners on shutdown
    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      if (this.keydownHandler) {
        window.removeEventListener('keydown', this.keydownHandler);
      }
    });

    // Build an attractive live animated strand for the title backdrop
    this.loadStage(0, true);
    this.phase = 'title';
    this.emitHud();
    this.callbacks.onReady();
  }

  private applyLayout(width: number, height: number): void {
    this.viewW = Math.max(320, width);
    this.viewH = Math.max(240, height);

    if (this.bgTile) {
      this.bgTile.setSize(this.viewW, this.viewH);
      const texScale = Math.max(this.viewH / 1024, 0.5);
      this.bgTile.setTileScale(texScale, texScale);
    }

    const compact = this.viewH < 500 || this.viewW < 860;
    this.helixY = compact ? this.viewH * 0.53 : this.viewH * 0.5;
    this.helixAmp = Phaser.Math.Clamp(this.viewH * (compact ? 0.12 : 0.115), 36, 76);
    this.slotSpacing = Phaser.Math.Clamp(this.viewW * 0.042, 34, 52);
    this.reticleX = this.viewW * 0.34;
    this.reticleHalfW = (compact ? 58 : 74) + this.gear.pamWindowBonusPx;

    const cas9Scale = compact ? 0.38 : 0.56;
    if (this.cas9Sprite) {
      this.cas9Sprite.setScale(cas9Scale);
    }
    if (this.repairSprite) {
      this.repairSprite.setScale(compact ? 0.42 : 0.55);
    }
    if (this.reticleHintLabel) {
      this.reticleHintLabel.setPosition(this.reticleX, this.helixY + this.helixAmp + (compact ? 24 : 34));
    }
  }

  public setGear(gearId: GearId): void {
    this.gearId = gearId;
    this.gear = GEAR_CONFIGS[gearId];
    this.applyLayout(this.viewW, this.viewH);
  }

  public startRun(gearId?: GearId): void {
    if (gearId) {
      this.setGear(gearId);
    }
    sound.unlockAndStartBgm();
    sound.playUi();

    this.score = 0;
    this.purity = 100;
    this.combo = 0;
    this.maxCombo = 0;
    this.genesRepaired = 0;
    this.offTargetCuts = 0;
    this.blockersCleared = 0;
    this.shields = this.gear.startingShields;
    this.stageIndex = 0;
    this.phase = 'playing';
    this.damageFlash = 0;
    this.screenShake = 0;
    this.magentaSurge = 0.6;
    this.statusToast = '';
    this.statusToastTimer = 0;

    this.loadStage(0, false);
    this.callbacks.onPauseChanged(false);
    this.emitHud();
  }

  public returnToTitle(): void {
    this.phase = 'title';
    this.clearBlockers();
    this.repairSprite.setVisible(false);
    this.callbacks.onPauseChanged(false);
    this.emitHud();
  }

  public setPaused(paused: boolean): void {
    if (paused && (this.phase === 'playing' || this.phase === 'splicing')) {
      this.phase = 'paused';
      this.callbacks.onPauseChanged(true);
    } else if (!paused && this.phase === 'paused') {
      this.phase = this.cutGapWidth > 0 ? 'splicing' : 'playing';
      this.callbacks.onPauseChanged(false);
    }
    this.emitHud();
  }

  private loadStage(index: number, isTitlePreview: boolean): void {
    this.stageIndex = index;
    this.stage = GENE_STAGES[index % GENE_STAGES.length];
    this.clearBlockers();
    this.projectiles = [];
    this.cutGapWidth = 0;
    this.cas9CutAnim = 0;
    this.pamWasAligned = false;
    this.repairSprite.setVisible(false);

    // Build repeating strand layout:
    // [8 flank] + [20-nt guide-RNA target segment] + [3-nt PAM tag] + [11 flank] = 42 bases per loop
    const flankBefore = 8;
    const flankAfter = 11;
    const mutatedSet = new Set(this.stage.mutatedIndices);
    this.slots = [];

    let cursor = 0;
    for (let i = 0; i < flankBefore; i++) {
      this.slots.push({
        slotIndex: cursor,
        localX: cursor * this.slotSpacing,
        dnaBase: FLANK_BASES[(i * 7 + index * 3) % 4],
        kind: 'flank',
        grnaIndex: -1,
        matched: false,
        lockFlash: 0,
        repaired: false,
      });
      cursor++;
    }

    this.targetSlotStartIdx = cursor;
    for (let i = 0; i < 20; i++) {
      const isMut = mutatedSet.has(i);
      this.slots.push({
        slotIndex: cursor,
        localX: cursor * this.slotSpacing,
        dnaBase: this.stage.sequence20[i],
        kind: isMut ? 'mutated' : 'scaffold',
        grnaIndex: i,
        matched: !isMut, // Conserved scaffold bases are pre-primed; mutated loci need player lock!
        lockFlash: 0,
        repaired: false,
      });
      cursor++;
    }

    this.pamStartIdx = cursor;
    for (let i = 0; i < 3; i++) {
      this.slots.push({
        slotIndex: cursor,
        localX: cursor * this.slotSpacing,
        dnaBase: this.stage.pamTag[i],
        kind: 'pam',
        grnaIndex: -1,
        matched: false,
        lockFlash: 0,
        repaired: false,
      });
      cursor++;
    }

    for (let i = 0; i < flankAfter; i++) {
      this.slots.push({
        slotIndex: cursor,
        localX: cursor * this.slotSpacing,
        dnaBase: FLANK_BASES[(i * 5 + index * 2 + 1) % 4],
        kind: 'flank',
        grnaIndex: -1,
        matched: false,
        lockFlash: 0,
        repaired: false,
      });
      cursor++;
    }

    this.strandPeriodPx = cursor * this.slotSpacing;

    // Position the target segment so it enters smoothly from the right-center
    // giving the player immediate visibility of the first mutated bases
    const firstTargetLocalX = this.targetSlotStartIdx * this.slotSpacing;
    this.strandOffsetX = isTitlePreview
      ? this.viewW * 0.2 - firstTargetLocalX
      : this.reticleX + this.viewW * 0.14 - firstTargetLocalX;

    this.blockerSpawnTimer = this.stage.blockerInterval > 0 ? Math.max(3.5, this.stage.blockerInterval * 0.7) : 999;
    this.triggerEnergyWave(this.reticleX, 0xff2a9d, 1.0);
  }

  private getSlotWorldX(slot: StrandSlot): number {
    let x = slot.localX + this.strandOffsetX;
    // Wrap seamlessly around strandPeriodPx so the genome scrolls forever
    while (x < -this.slotSpacing * 6) x += this.strandPeriodPx;
    while (x > this.strandPeriodPx - this.slotSpacing * 6) x -= this.strandPeriodPx;
    return x;
  }

  private getNextUnmatchedSlot(): StrandSlot | null {
    for (let i = this.targetSlotStartIdx; i < this.targetSlotStartIdx + 20; i++) {
      const s = this.slots[i];
      if (s && s.kind === 'mutated' && !s.matched) {
        return s;
      }
    }
    return null;
  }

  private isAllMatched(): boolean {
    return this.getNextUnmatchedSlot() === null;
  }

  private getPamCenterWorldX(): number {
    const midPam = this.slots[this.pamStartIdx + 1];
    return midPam ? this.getSlotWorldX(midPam) : -999;
  }

  private isPamAligned(): boolean {
    const pamX = this.getPamCenterWorldX();
    return Math.abs(pamX - this.reticleX) <= this.reticleHalfW;
  }

  private getActiveBlockers(): ViralBlockerEntity[] {
    return this.blockers.filter((b) => b.alive);
  }

  public inputBase(rnaBase: RnaBase): void {
    if (this.phase !== 'playing') return;
    sound.unlockAndStartBgm();

    const nextSlot = this.getNextUnmatchedSlot();
    if (!nextSlot) {
      // All guide-RNA bases already locked; gently remind player to cut at PAM
      this.showToast('GUIDE-RNA LOCKED — FIRE CAS9 AT PAM TAG!', 'pam-ready', 1.4);
      sound.playUi();
      return;
    }

    if (rnaMatchesDna(rnaBase, nextSlot.dnaBase)) {
      nextSlot.matched = true;
      nextSlot.lockFlash = 1.0;
      this.combo++;
      this.maxCombo = Math.max(this.maxCombo, this.combo);
      this.score += 120 + this.combo * 25;
      this.magentaSurge = Math.min(1.4, this.magentaSurge + 0.45);

      sound.playLock(this.combo);

      // Launch magnetic base-pair lock projectile from bottom console to the DNA slot
      const targetX = this.getSlotWorldX(nextSlot);
      this.projectiles.push({
        startX: this.viewW * 0.32,
        startY: this.viewH - 72,
        targetSlotIndex: nextSlot.slotIndex,
        rnaBase,
        color: getDnaBaseColor(nextSlot.dnaBase),
        t: 0,
        duration: 0.22 / this.gear.lockAnimSpeed,
      });

      this.triggerEnergyWave(targetX, 0xff2a9d, 0.85);
      this.spawnBurst(targetX, this.helixY, 0x00f0ff, 10);

      if (this.isAllMatched()) {
        this.showToast('GUIDE-RNA COMPLETE! ALIGN PAM (NGG) & CUT!', 'pam-ready', 2.4);
        sound.playPamPing();
        this.triggerEnergyWave(targetX, 0x00ffa6, 1.15);
      }
    } else {
      // Wrong complementary base!
      this.combo = 0;
      sound.playOffTarget();
      this.screenShake = 0.22;

      if (this.shields > 0) {
        this.shields--;
        this.showToast('MISMATCH ABSORBED BY SHIELDED PROBE!', 'normal', 1.6);
        this.spawnBurst(this.reticleX, this.helixY, 0x00f0ff, 14);
      } else {
        this.purity = Math.max(0, this.purity - 5);
        this.damageFlash = 0.35;
        const expected = dnaToRnaComplement(nextSlot.dnaBase);
        this.showToast(`BASE MISMATCH! DNA ${nextSlot.dnaBase} PAIRS WITH ${expected}`, 'alert', 1.7);
        this.checkPurityFailure();
      }
    }

    this.emitHud();
  }

  public triggerCutOrSplice(): void {
    sound.unlockAndStartBgm();

    if (this.phase === 'splicing') {
      this.completeSplice();
      return;
    }

    if (this.phase !== 'playing') return;

    const activeBlockers = this.getActiveBlockers();
    if (activeBlockers.length > 0 && activeBlockers.some((b) => Math.abs(b.x - this.reticleX) < 170)) {
      // Viral blocker shielding the cut site!
      if (this.shields > 0) {
        this.shields--;
        for (const b of activeBlockers) {
          this.shatterBlocker(b);
        }
        this.showToast('SHIELDED PROBE DEFLECTED VIRAL BLOCKER!', 'normal', 1.6);
        this.emitHud();
        return;
      }
      sound.playBlockerLatch();
      this.screenShake = 0.28;
      this.showToast('SITE SHIELDED BY VIRAL BLOCKER! PULSE CLEAR (E)', 'alert', 1.8);
      this.emitHud();
      return;
    }

    this.cas9CutAnim = 1.0;

    if (this.isAllMatched() && this.isPamAligned()) {
      // CLEAN CAS9 CUT!
      sound.playCut();
      this.phase = 'splicing';
      this.spliceTimer = this.spliceDuration;
      this.cutGapWidth = 76;
      this.score += 500 + this.combo * 40;
      this.magentaSurge = 1.6;
      this.screenShake = 0.25;

      this.triggerEnergyWave(this.reticleX, 0xff2a9d, 1.5);
      this.spawnBurst(this.reticleX, this.helixY, 0xff2a9d, 22);
      this.spawnBurst(this.reticleX, this.helixY, 0x00f0ff, 18);
      this.spawnCallout(this.reticleX, this.helixY - 82, 'CLEAN CAS9 CUT!', '#00f0ff');
      this.showToast('DOUBLE-STRAND BREAK CLEAN! INSERT REPAIR TEMPLATE (SPACE)', 'splice-ready', 3.5);

      // Show donor repair template gliding in above the gap
      this.repairSprite.setVisible(true);
      this.repairSprite.setPosition(this.reticleX, this.helixY - 125);
      this.repairSprite.setAlpha(1);
    } else {
      // OFF-TARGET CUT PENALTY!
      sound.playOffTarget();
      this.combo = 0;
      this.screenShake = 0.42;

      if (this.shields > 0) {
        this.shields--;
        this.showToast('OFF-TARGET SLIP BLOCKED BY SHIELDED PROBE!', 'normal', 1.8);
        this.spawnCallout(this.reticleX, this.helixY - 76, 'SHIELDED!', '#00f0ff');
        this.spawnBurst(this.reticleX, this.helixY, 0x00f0ff, 16);
      } else {
        this.offTargetCuts++;
        this.purity = Math.max(0, this.purity - 18);
        this.damageFlash = 0.65;
        const reason = !this.isAllMatched() ? 'GUIDE-RNA INCOMPLETE' : 'PAM TAG NOT ALIGNED';
        this.showToast(`OFF-TARGET CUT! (${reason}) -18% PURITY`, 'alert', 2.0);
        this.spawnCallout(this.reticleX, this.helixY - 76, 'OFF-TARGET CUT!', '#ff3b5c');
        this.spawnBurst(this.reticleX, this.helixY, 0xff3b5c, 22);
        this.checkPurityFailure();
      }
    }

    this.emitHud();
  }

  private completeSplice(): void {
    if (this.phase !== 'splicing') return;

    sound.playRepair();
    sound.playApplause();

    this.phase = 'stage_clear';
    this.stageClearTimer = 2.0;
    this.genesRepaired++;
    this.cutGapWidth = 0;

    // Mark all target slots repaired
    for (let i = this.targetSlotStartIdx; i < this.targetSlotStartIdx + 20; i++) {
      if (this.slots[i]) {
        this.slots[i].repaired = true;
        this.slots[i].lockFlash = 1.0;
      }
    }

    // Repair bonus + slight purity restoration for clean repair
    const timingBonus = Math.round(Math.max(100, (this.spliceTimer / this.spliceDuration) * 350));
    this.score += 800 + timingBonus + this.combo * 50;
    this.purity = Math.min(100, this.purity + 4);
    this.magentaSurge = 2.0;

    // Snap repair template into strand then fade out
    this.repairSprite.setPosition(this.reticleX, this.helixY);

    // Cellular Applause VFX!
    this.triggerEnergyWave(this.reticleX, 0x00ffa6, 1.8);
    this.triggerEnergyWave(this.reticleX, 0xff2a9d, 1.6);
    this.spawnBurst(this.reticleX, this.helixY, 0x00ffa6, 30);
    this.spawnBurst(this.reticleX, this.helixY, 0xff2a9d, 24);
    this.spawnBurst(this.reticleX, this.helixY, 0x00f0ff, 22);
    // Celebratory expanding cellular applause rings
    for (let i = 0; i < 4; i++) {
      this.particles.push({
        x: this.reticleX + Phaser.Math.Between(-90, 90),
        y: this.helixY + Phaser.Math.Between(-60, 60),
        vx: 0,
        vy: -12,
        life: 0.9 + i * 0.15,
        maxLife: 0.9 + i * 0.15,
        size: 16 + i * 10,
        color: i % 2 === 0 ? 0x00ffa6 : 0xff2a9d,
        ring: true,
      });
    }

    this.spawnCallout(this.reticleX, this.helixY - 96, 'CLEAN SPLICE!', '#00ffa6');
    this.spawnCallout(this.reticleX + 40, this.helixY - 56, 'CELLULAR APPLAUSE!', '#ff6ec0');
    this.showToast(`GENE ${this.stage.code} REPAIRED! CELLULAR APPLAUSE!`, 'splice-ready', 2.0);
    this.clearBlockers();
    this.emitHud();
  }

  public triggerPulseClear(): void {
    if (this.phase !== 'playing') return;
    sound.unlockAndStartBgm();

    const active = this.getActiveBlockers();
    if (active.length === 0) {
      sound.playUi();
      return;
    }

    // Hit the closest blocker to the reticle
    active.sort((a, b) => Math.abs(a.x - this.reticleX) - Math.abs(b.x - this.reticleX));
    this.damageBlocker(active[0]);
  }

  private damageBlocker(blk: ViralBlockerEntity): void {
    if (!blk.alive) return;
    blk.hp -= 1;
    blk.hitFlash = 1.0;
    this.spawnBurst(blk.x, blk.y, 0x00f0ff, 12);

    if (blk.hp <= 0) {
      this.shatterBlocker(blk);
    } else {
      sound.playBlockerLatch();
      this.showToast('VIRAL BLOCKER CRACKED — PULSE AGAIN!', 'normal', 1.2);
    }
    this.emitHud();
  }

  private shatterBlocker(blk: ViralBlockerEntity): void {
    if (!blk.alive) return;
    blk.alive = false;
    this.blockersCleared++;
    this.score += 220;
    sound.playBlockerClear();
    this.spawnBurst(blk.x, blk.y, 0xffb020, 20);
    this.spawnBurst(blk.x, blk.y, 0xff2a9d, 14);
    this.spawnCallout(blk.x, blk.y - 36, 'BLOCKER CLEARED +220', '#ffb020');

    const spr = this.blockerSprites.get(blk.id);
    if (spr) {
      spr.destroy();
      this.blockerSprites.delete(blk.id);
    }
  }

  private clearBlockers(): void {
    for (const spr of this.blockerSprites.values()) {
      spr.destroy();
    }
    this.blockerSprites.clear();
    this.blockers = [];
  }

  private spawnViralBlocker(): void {
    if (this.getActiveBlockers().length >= this.stage.maxBlockers) return;

    // Attach near the PAM or target segment
    const attachSlot = this.slots[this.pamStartIdx] ?? this.slots[this.targetSlotStartIdx + 10];
    if (!attachSlot) return;

    // If Shielded Probe has charges and blocker tries to latch near reticle, auto-deflect!
    const worldX = this.getSlotWorldX(attachSlot);
    if (this.shields > 0 && Math.abs(worldX - this.reticleX) < 340) {
      this.shields--;
      this.blockersCleared++;
      this.score += 180;
      sound.playBlockerClear();
      this.spawnBurst(worldX, this.helixY, 0x00f0ff, 18);
      this.spawnCallout(worldX, this.helixY - 60, 'PROBE DEFLECTED BLOCKER!', '#00f0ff');
      this.emitHud();
      return;
    }

    const id = this.nextBlockerId++;
    const hp = this.gear.blockerHitsToClear;
    const blk: ViralBlockerEntity = {
      id,
      localX: attachSlot.localX + Phaser.Math.Between(-24, 24),
      x: worldX,
      y: this.helixY - 190,
      latchProgress: 0,
      hp,
      maxHp: hp,
      hitFlash: 0,
      alive: true,
    };

    this.blockers.push(blk);

    const spr = this.add.image(blk.x, blk.y, 'viral_blocker');
    spr.setDepth(20);
    spr.setScale(this.viewH < 500 ? 0.34 : 0.42);
    this.blockerSprites.set(id, spr);

    sound.playBlockerLatch();
    this.showToast('VIRAL DEFENSE BLOCKER DETECTED! PRESS E OR TAP TO CLEAR', 'alert', 2.2);
    this.emitHud();
  }

  private checkPurityFailure(): void {
    if (this.purity <= 0 && this.phase !== 'gameover') {
      this.purity = 0;
      this.finishRun(false);
    }
  }

  private finishRun(victory: boolean): void {
    this.phase = 'gameover';
    this.clearBlockers();
    this.repairSprite.setVisible(false);

    const { rank } = computePurityRank(this.purity, this.offTargetCuts, victory);
    const stats: RunStats = {
      score: Math.round(this.score),
      purity: Math.round(this.purity),
      combo: this.combo,
      maxCombo: this.maxCombo,
      stageIndex: this.stageIndex,
      totalStages: GENE_STAGES.length,
      genesRepaired: this.genesRepaired,
      offTargetCuts: this.offTargetCuts,
      blockersCleared: this.blockersCleared,
      shieldsRemaining: this.shields,
      gear: this.gearId,
      victory,
      rank,
    };

    if (victory) {
      sound.playApplause();
    }
    this.emitHud();
    this.callbacks.onGameOver(stats);
  }

  private showToast(
    text: string,
    tone: 'normal' | 'pam-ready' | 'splice-ready' | 'alert',
    duration: number,
  ): void {
    this.statusToast = text;
    this.statusToastTone = tone;
    this.statusToastTimer = duration;
  }

  private triggerEnergyWave(x: number, color: number, intensity: number): void {
    this.energyWaves.push({
      x,
      radius: 12,
      speed: 520,
      intensity,
      color,
    });
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Phaser.Math.FloatBetween(-0.25, 0.25);
      const spd = Phaser.Math.FloatBetween(65, 240);
      const life = Phaser.Math.FloatBetween(0.35, 0.75);
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life,
        maxLife: life,
        size: Phaser.Math.FloatBetween(3, 7),
        color,
      });
    }
  }

  private spawnCallout(x: number, y: number, msg: string, color: string): void {
    const txt = this.add.text(x, y, msg, {
      fontFamily: 'ChakraPetch, sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color,
      stroke: '#03121c',
      strokeThickness: 5,
    });
    txt.setOrigin(0.5, 0.5);
    txt.setDepth(30);
    this.callouts.push({
      text: txt,
      vy: -42,
      life: 1.25,
      maxLife: 1.25,
    });
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.pollGamepad();
    this.stepSimulation(dt);
    this.renderScene();
  }

  /** Deterministic simulation step usable by both Phaser update() and window.game.sim() */
  public stepSimulation(dt: number): void {
    if (this.phase === 'paused') return;

    this.simTime += dt;
    this.magentaSurge = Math.max(0, this.magentaSurge - dt * 1.15);
    this.screenShake = Math.max(0, this.screenShake - dt * 1.8);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 1.4);
    this.cas9CutAnim = Math.max(0, this.cas9CutAnim - dt * 3.4);

    if (this.statusToastTimer > 0) {
      this.statusToastTimer = Math.max(0, this.statusToastTimer - dt);
    }

    // Parallax cellular backdrop drift
    if (this.bgTile) {
      const bgSpeed = this.phase === 'title' ? 18 : this.stage.scrollSpeed * 0.22;
      this.bgTile.tilePositionX += bgSpeed * dt;
    }

    // Scroll the double-helix DNA strand
    if (this.phase === 'title') {
      this.strandOffsetX -= 46 * dt;
    } else if (this.phase === 'playing') {
      this.strandOffsetX -= this.stage.scrollSpeed * dt;

      // Check PAM entry ping when all bases are matched
      const aligned = this.isPamAligned();
      if (aligned && !this.pamWasAligned && this.isAllMatched()) {
        sound.playPamPing();
        this.triggerEnergyWave(this.reticleX, 0xffb020, 1.0);
      }
      this.pamWasAligned = aligned;

      // Viral defense blocker spawner
      this.blockerSpawnTimer -= dt;
      if (this.blockerSpawnTimer <= 0 && this.stage.blockerInterval > 0) {
        this.blockerSpawnTimer = this.stage.blockerInterval;
        this.spawnViralBlocker();
      }
    } else if (this.phase === 'splicing') {
      // Gently glide repair template toward the cut gap
      const targetY = this.helixY - 58;
      this.repairSprite.y = Phaser.Math.Linear(this.repairSprite.y, targetY, Math.min(1, dt * 7));
      this.repairSprite.x = this.reticleX;

      this.spliceTimer -= dt;
      if (this.spliceTimer <= 0) {
        // Auto-complete splice gently if player waited, with reduced bonus
        this.completeSplice();
      }
    } else if (this.phase === 'stage_clear') {
      this.strandOffsetX -= this.stage.scrollSpeed * 1.45 * dt;
      this.repairSprite.setAlpha(Math.max(0, this.repairSprite.alpha - dt * 1.8));
      this.stageClearTimer -= dt;
      if (this.stageClearTimer <= 0) {
        if (this.stageIndex + 1 < GENE_STAGES.length) {
          this.phase = 'playing';
          this.loadStage(this.stageIndex + 1, false);
          this.showToast(`NEXT TARGET: ${this.stage.name}`, 'normal', 2.0);
          this.emitHud();
        } else {
          this.finishRun(true);
        }
      }
    }

    // Keep strandOffsetX bounded to avoid float drift
    if (this.strandOffsetX < -this.strandPeriodPx) {
      this.strandOffsetX += this.strandPeriodPx;
    }

    // Decay slot lock flashes
    for (const s of this.slots) {
      if (s.lockFlash > 0) {
        s.lockFlash = Math.max(0, s.lockFlash - dt * 2.4);
      }
    }

    // Update viral blockers
    for (const blk of this.blockers) {
      if (!blk.alive) continue;
      blk.latchProgress = Math.min(1, blk.latchProgress + dt * 2.2);
      blk.hitFlash = Math.max(0, blk.hitFlash - dt * 4);

      let bx = blk.localX + this.strandOffsetX;
      while (bx < -this.slotSpacing * 6) bx += this.strandPeriodPx;
      while (bx > this.strandPeriodPx - this.slotSpacing * 6) bx -= this.strandPeriodPx;
      blk.x = bx;
      const bob = Math.sin(this.simTime * 5 + blk.id) * 6;
      blk.y = Phaser.Math.Linear(this.helixY - 190, this.helixY + bob, blk.latchProgress);

      const spr = this.blockerSprites.get(blk.id);
      if (spr) {
        spr.setPosition(blk.x, blk.y);
        spr.setRotation(Math.sin(this.simTime * 3 + blk.id) * 0.14);
        if (blk.hitFlash > 0.1) {
          spr.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        } else {
          spr.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        }
      }
    }

    // Update lock projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.t += dt / p.duration;
      if (p.t >= 1) {
        this.projectiles.splice(i, 1);
      }
    }

    // Update energy waves
    for (let i = this.energyWaves.length - 1; i >= 0; i--) {
      const w = this.energyWaves[i];
      w.radius += w.speed * dt;
      w.intensity -= dt * 1.25;
      if (w.intensity <= 0) {
        this.energyWaves.splice(i, 1);
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
      }
    }

    // Update floating callouts
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life -= dt;
      c.text.y += c.vy * dt;
      c.text.setAlpha(Phaser.Math.Clamp(c.life / (c.maxLife * 0.5), 0, 1));
      if (c.life <= 0) {
        c.text.destroy();
        this.callouts.splice(i, 1);
      }
    }

    // Periodic HUD sync (~12 Hz during active play)
    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      if (this.phase === 'playing' || this.phase === 'splicing' || this.phase === 'stage_clear') {
        this.emitHud();
      }
    }
  }

  private renderScene(): void {
    this.helixGfx.clear();
    this.fxGfx.clear();

    const shakeX = this.screenShake > 0 ? Phaser.Math.FloatBetween(-6, 6) * this.screenShake : 0;
    const shakeY = this.screenShake > 0 ? Phaser.Math.FloatBetween(-6, 6) * this.screenShake : 0;
    const baseY = this.helixY + shakeY;

    // 1. Subtle Cas9 Reticle Zone (behind DNA strand)
    const allMatched = this.isAllMatched();
    const pamAligned = this.isPamAligned();
    const readyToCut = this.phase === 'playing' && allMatched && pamAligned;
    const reticleColor =
      this.phase === 'splicing'
        ? 0x00ffa6
        : readyToCut
          ? 0xffb020
          : allMatched
            ? 0xff2a9d
            : 0x00f0ff;

    if (this.phase !== 'title') {
      const rx = this.reticleX - this.reticleHalfW + shakeX;
      const rw = this.reticleHalfW * 2;
      const rh = this.helixAmp * 2 + 54;
      const ry = baseY - rh * 0.5;

      this.helixGfx.fillStyle(reticleColor, readyToCut ? 0.16 : 0.07);
      this.helixGfx.fillRoundedRect(rx, ry, rw, rh, 14);
      this.helixGfx.lineStyle(readyToCut ? 3 : 2, reticleColor, readyToCut ? 0.95 : 0.5);
      this.helixGfx.strokeRoundedRect(rx, ry, rw, rh, 14);

      // Center precision shear guide line
      this.helixGfx.lineStyle(1.5, reticleColor, 0.45);
      this.helixGfx.beginPath();
      this.helixGfx.moveTo(this.reticleX + shakeX, ry - 12);
      this.helixGfx.lineTo(this.reticleX + shakeX, ry + rh + 12);
      this.helixGfx.strokePath();
    }

    // 2. Continuous Vibrant Magenta + Turquoise Double-Helix Backbones
    const waveFreq = 0.0115;
    const twistPhase = this.simTime * 2.1;
    const stepX = 12;
    const pulseWavePos = ((this.simTime * 320) % (this.viewW + 260)) - 130;

    // Helper to draw one continuous glowing backbone strand
    const drawBackbone = (phaseOffset: number, coreColor: number, glowColor: number) => {
      // Outer vibrant magenta energy aura pulsing along the entire strand
      const magentaPulse = 0.38 + 0.25 * Math.sin(this.simTime * 4.5) + this.magentaSurge * 0.35;
      this.helixGfx.lineStyle(13 + this.magentaSurge * 6, 0xff2a9d, Math.min(0.65, magentaPulse * 0.42));
      this.helixGfx.beginPath();
      let started = false;
      for (let x = -20; x <= this.viewW + 20; x += stepX) {
        if (this.cutGapWidth > 0 && Math.abs(x - this.reticleX) < this.cutGapWidth * 0.5) {
          started = false;
          continue;
        }
        const y = baseY + Math.sin(x * waveFreq + twistPhase + phaseOffset) * this.helixAmp;
        if (!started) {
          this.helixGfx.moveTo(x + shakeX, y);
          started = true;
        } else {
          this.helixGfx.lineTo(x + shakeX, y);
        }
      }
      this.helixGfx.strokePath();

      // Inner crisp backbone ribbon
      this.helixGfx.lineStyle(5, glowColor, 0.9);
      this.helixGfx.beginPath();
      started = false;
      for (let x = -20; x <= this.viewW + 20; x += stepX) {
        if (this.cutGapWidth > 0 && Math.abs(x - this.reticleX) < this.cutGapWidth * 0.5) {
          started = false;
          continue;
        }
        const y = baseY + Math.sin(x * waveFreq + twistPhase + phaseOffset) * this.helixAmp;
        if (!started) {
          this.helixGfx.moveTo(x + shakeX, y);
          started = true;
        } else {
          this.helixGfx.lineTo(x + shakeX, y);
        }
      }
      this.helixGfx.strokePath();

      // Bright traveling magenta-white energy core pulse along the strand
      this.helixGfx.lineStyle(2.2, coreColor, 0.95);
      this.helixGfx.beginPath();
      started = false;
      for (let x = -20; x <= this.viewW + 20; x += stepX) {
        if (this.cutGapWidth > 0 && Math.abs(x - this.reticleX) < this.cutGapWidth * 0.5) {
          started = false;
          continue;
        }
        const y = baseY + Math.sin(x * waveFreq + twistPhase + phaseOffset) * this.helixAmp;
        if (!started) {
          this.helixGfx.moveTo(x + shakeX, y);
          started = true;
        } else {
          this.helixGfx.lineTo(x + shakeX, y);
        }
      }
      this.helixGfx.strokePath();
    };

    // Draw base-pair rungs & nucleotide nodes
    const nextUnmatched = this.getNextUnmatchedSlot();
    let poolIdx = 0;

    for (const slot of this.slots) {
      const wx = this.getSlotWorldX(slot);
      if (wx < -40 || wx > this.viewW + 40) continue;
      if (this.cutGapWidth > 0 && Math.abs(wx - this.reticleX) < this.cutGapWidth * 0.55) continue;

      const s1 = Math.sin(wx * waveFreq + twistPhase);
      const s2 = Math.sin(wx * waveFreq + twistPhase + Math.PI);
      const yTop = baseY + s1 * this.helixAmp;
      const yBot = baseY + s2 * this.helixAmp;

      const isActiveTarget = nextUnmatched && slot.slotIndex === nextUnmatched.slotIndex && this.phase === 'playing';
      const isMutatedPending = slot.kind === 'mutated' && !slot.matched;
      const isPam = slot.kind === 'pam';
      const isLockedTarget = slot.kind === 'mutated' && slot.matched;

      // Distance from traveling magenta energy pulse
      const pulseDist = Math.abs(wx - pulseWavePos);
      const localPulse = Math.max(0, 1 - pulseDist / 160);

      // Rung color
      let rungColor = 0x1e6f88;
      let rungAlpha = 0.55 + localPulse * 0.35;
      let rungWidth = 2.5;

      if (slot.repaired) {
        rungColor = 0x00ffa6;
        rungAlpha = 0.95;
        rungWidth = 4;
      } else if (isPam) {
        rungColor = 0xffb020;
        rungAlpha = 0.95;
        rungWidth = 4;
      } else if (isActiveTarget) {
        rungColor = 0xff2a9d;
        rungAlpha = 1.0;
        rungWidth = 5;
      } else if (isMutatedPending) {
        rungColor = 0xff2a9d;
        rungAlpha = 0.85;
        rungWidth = 3.5;
      } else if (isLockedTarget) {
        rungColor = 0x00f0ff;
        rungAlpha = 0.95;
        rungWidth = 4;
      } else if (slot.kind === 'scaffold') {
        rungColor = 0x00c8d8;
        rungAlpha = 0.65;
        rungWidth = 3;
      }

      // Draw connecting base-pair rung
      this.helixGfx.lineStyle(rungWidth, rungColor, rungAlpha);
      this.helixGfx.beginPath();
      this.helixGfx.moveTo(wx + shakeX, yTop);
      this.helixGfx.lineTo(wx + shakeX, yBot);
      this.helixGfx.strokePath();

      // Draw nucleotide badge at center of rung for target/PAM/scaffold bases
      const showBadge =
        slot.kind === 'mutated' ||
        slot.kind === 'pam' ||
        (slot.kind === 'scaffold' && this.phase !== 'title');

      if (showBadge && poolIdx < this.baseLabelPool.length) {
        const badgeR = isActiveTarget ? 18 : isMutatedPending || isPam ? 15 : 11;
        const fillCol = slot.repaired
          ? 0x064234
          : isPam
            ? 0x472d04
            : isMutatedPending
              ? 0x4f0a32
              : isLockedTarget
                ? 0x063d4a
                : 0x072433;
        const strokeCol = slot.repaired
          ? 0x00ffa6
          : isPam
            ? 0xffb020
            : isActiveTarget
              ? 0xffffff
              : isMutatedPending
                ? 0xff2a9d
                : isLockedTarget
                  ? 0x00f0ff
                  : 0x1c6980;

        if (isActiveTarget || slot.lockFlash > 0.05) {
          const haloR = badgeR + 6 + Math.sin(this.simTime * 10) * 2.5 + slot.lockFlash * 10;
          this.helixGfx.lineStyle(2.5, isActiveTarget ? 0xff2a9d : 0x00ffa6, 0.85);
          this.helixGfx.strokeCircle(wx + shakeX, baseY, haloR);
        }

        this.helixGfx.fillStyle(fillCol, 0.94);
        this.helixGfx.fillCircle(wx + shakeX, baseY, badgeR);
        this.helixGfx.lineStyle(isActiveTarget ? 2.5 : 1.8, strokeCol, 1);
        this.helixGfx.strokeCircle(wx + shakeX, baseY, badgeR);

        const lbl = this.baseLabelPool[poolIdx++];
        lbl.setVisible(true);
        lbl.setPosition(wx + shakeX, baseY);
        lbl.setText(slot.dnaBase);
        lbl.setFontSize(isActiveTarget ? '19px' : isMutatedPending || isPam ? '16px' : '12px');
        lbl.setColor(
          slot.repaired
            ? '#a8ffe0'
            : isPam
              ? '#ffe39b'
              : isActiveTarget
                ? '#ffffff'
                : isMutatedPending
                  ? '#ff9dd5'
                  : isLockedTarget
                    ? '#7ef7ff'
                    : '#6ea8bc',
        );

        // Draw active target cursor arrow above the next base to match
        if (isActiveTarget) {
          const arrowY = baseY - this.helixAmp - 26 + Math.sin(this.simTime * 9) * 4;
          this.fxGfx.fillStyle(0xff2a9d, 1);
          this.fxGfx.fillTriangle(
            wx + shakeX,
            arrowY + 11,
            wx + shakeX - 8,
            arrowY - 3,
            wx + shakeX + 8,
            arrowY - 3,
          );
        }
      }
    }

    // Hide unused pooled base labels
    for (let i = poolIdx; i < this.baseLabelPool.length; i++) {
      this.baseLabelPool[i].setVisible(false);
    }

    // Draw twin backbones on top of rungs for sleek double-helix look
    drawBackbone(0, 0xb8fbff, 0x00f0ff);
    drawBackbone(Math.PI, 0xffa6d8, 0xff2a9d);

    // 3. Position PAM floating bracket label
    const pamCenterX = this.getPamCenterWorldX();
    if (this.phase !== 'title' && pamCenterX > 40 && pamCenterX < this.viewW - 40) {
      this.pamBracketLabel.setVisible(true);
      this.pamBracketLabel.setText(`PAM • ${this.stage.pamTag.join('')}`);
      this.pamBracketLabel.setPosition(pamCenterX + shakeX, baseY - this.helixAmp - 18);
    } else {
      this.pamBracketLabel.setVisible(false);
    }

    // 4. Position Cas9 Molecular Scissors sprite
    const cas9IdleY = baseY - this.helixAmp - (this.viewH < 500 ? 38 : 66) + Math.sin(this.simTime * 3.2) * 5;
    const swoopOffset = this.cas9CutAnim > 0 ? Math.sin(this.cas9CutAnim * Math.PI) * (this.helixAmp + 32) : 0;
    this.cas9Sprite.setPosition(this.reticleX + shakeX, cas9IdleY + swoopOffset);
    this.cas9Sprite.setRotation(this.cas9CutAnim > 0 ? Math.sin(this.cas9CutAnim * Math.PI) * -0.18 : 0);
    this.cas9Sprite.setVisible(this.phase !== 'title');
    this.reticleHintLabel.setVisible(this.phase !== 'title');

    // Laser shear flash during Cas9 cut
    if (this.cas9CutAnim > 0.25) {
      this.fxGfx.lineStyle(6 * this.cas9CutAnim, 0xff2a9d, this.cas9CutAnim);
      this.fxGfx.beginPath();
      this.fxGfx.moveTo(this.reticleX + shakeX, baseY - this.helixAmp - 30);
      this.fxGfx.lineTo(this.reticleX + shakeX, baseY + this.helixAmp + 30);
      this.fxGfx.strokePath();
      this.fxGfx.lineStyle(2.5 * this.cas9CutAnim, 0xffffff, this.cas9CutAnim);
      this.fxGfx.beginPath();
      this.fxGfx.moveTo(this.reticleX + shakeX, baseY - this.helixAmp - 30);
      this.fxGfx.lineTo(this.reticleX + shakeX, baseY + this.helixAmp + 30);
      this.fxGfx.strokePath();
    }

    // 5. Render magnetic base-pair lock projectiles
    for (const p of this.projectiles) {
      const slot = this.slots[p.targetSlotIndex];
      const tx = slot ? this.getSlotWorldX(slot) : this.reticleX;
      const ease = 1 - Math.pow(1 - p.t, 3);
      const cx = Phaser.Math.Linear(p.startX, tx, ease);
      const cy = Phaser.Math.Linear(p.startY, baseY, ease);

      this.fxGfx.lineStyle(3, p.color, 0.7);
      this.fxGfx.beginPath();
      this.fxGfx.moveTo(p.startX, p.startY);
      this.fxGfx.lineTo(cx, cy);
      this.fxGfx.strokePath();

      this.fxGfx.fillStyle(0xffffff, 1);
      this.fxGfx.fillCircle(cx, cy, 7);
      this.fxGfx.lineStyle(3, p.color, 1);
      this.fxGfx.strokeCircle(cx, cy, 11);
    }

    // 6. Render expanding energy waves
    for (const w of this.energyWaves) {
      this.fxGfx.lineStyle(3, w.color, Phaser.Math.Clamp(w.intensity * 0.7, 0, 0.9));
      this.fxGfx.strokeCircle(w.x + shakeX, baseY, w.radius);
    }

    // 7. Render particles & cellular applause rings
    for (const pt of this.particles) {
      const alpha = Phaser.Math.Clamp(pt.life / pt.maxLife, 0, 1);
      if (pt.ring) {
        const expand = (1 - alpha) * 44;
        this.fxGfx.lineStyle(2.5, pt.color, alpha * 0.85);
        this.fxGfx.strokeCircle(pt.x, pt.y, pt.size + expand);
      } else {
        this.fxGfx.fillStyle(pt.color, alpha);
        this.fxGfx.fillCircle(pt.x, pt.y, pt.size * alpha);
      }
    }

    // 8. Viral blocker sticky warning ring
    for (const blk of this.blockers) {
      if (!blk.alive) continue;
      const pulseR = 38 + Math.sin(this.simTime * 8) * 5;
      this.fxGfx.lineStyle(2.5, 0xffb020, 0.75);
      this.fxGfx.strokeCircle(blk.x, blk.y, pulseR);
    }

    // 9. Brief off-target crimson edge vignette
    if (this.damageFlash > 0) {
      this.fxGfx.fillStyle(0xff2244, this.damageFlash * 0.22);
      this.fxGfx.fillRect(0, 0, this.viewW, this.viewH);
    }
  }

  private pollGamepad(): void {
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    const pressedNow = pad.buttons.map((b) => b.pressed);
    const justPressed = (idx: number) => Boolean(pressedNow[idx] && !this.prevGamepadButtons[idx]);

    if (this.phase === 'title') {
      if (justPressed(0) || justPressed(9)) {
        this.startRun(this.gearId);
      }
    } else if (this.phase === 'playing' || this.phase === 'splicing') {
      if (justPressed(0)) this.inputBase('A'); // A / Cross
      if (justPressed(1)) this.inputBase('U'); // B / Circle
      if (justPressed(2)) this.inputBase('C'); // X / Square
      if (justPressed(3)) this.inputBase('G'); // Y / Triangle
      if (justPressed(5) || justPressed(7)) this.triggerCutOrSplice(); // RB / RT
      if (justPressed(4) || justPressed(6)) this.triggerPulseClear(); // LB / LT
      if (justPressed(9)) this.setPaused(true);
    } else if (this.phase === 'paused' && justPressed(9)) {
      this.setPaused(false);
    }

    this.prevGamepadButtons = pressedNow;
  }

  public getHudSnapshot(): HudSnapshot {
    const nextSlot = this.getNextUnmatchedSlot();
    const allMatched = nextSlot === null;
    const pamAligned = this.isPamAligned();
    const hasBlocker = this.getActiveBlockers().length > 0;

    let matchedCount = 0;
    const requiredCount = this.stage.mutatedIndices.length;
    const grnaCells: HudSnapshot['grnaCells'] = [];

    for (let i = this.targetSlotStartIdx; i < this.targetSlotStartIdx + 20; i++) {
      const s = this.slots[i];
      if (!s) continue;
      if (s.kind === 'mutated' && s.matched) matchedCount++;
      grnaCells.push({
        base: s.dnaBase,
        kind: s.kind === 'mutated' ? 'mutated' : 'scaffold',
        matched: s.matched,
        active: Boolean(nextSlot && nextSlot.slotIndex === s.slotIndex),
      });
    }

    let statusText = 'MATCH COMPLEMENTARY GUIDE-RNA BASES (A↔U, C↔G)';
    let statusTone: HudSnapshot['statusTone'] = 'normal';

    if (this.statusToastTimer > 0 && this.statusToast) {
      statusText = this.statusToast;
      statusTone = this.statusToastTone;
    } else if (this.phase === 'splicing') {
      statusText = 'CLEAN BREAK! PRESS SPACE OR TAP TO SPLICE REPAIR TEMPLATE!';
      statusTone = 'splice-ready';
    } else if (hasBlocker) {
      statusText = 'VIRAL BLOCKER SHIELDING STRAND — PRESS E OR TAP TO CLEAR!';
      statusTone = 'alert';
    } else if (allMatched && pamAligned) {
      statusText = 'PAM TAG (NGG) LOCKED IN RETICLE — FIRE CAS9 CUT NOW!';
      statusTone = 'pam-ready';
    } else if (allMatched) {
      statusText = 'GUIDE-RNA LOCKED — WAIT FOR GOLDEN PAM (NGG) IN RETICLE';
      statusTone = 'pam-ready';
    } else if (nextSlot) {
      statusText = `NEXT MUTATED BASE: DNA ${nextSlot.dnaBase} → MATCH WITH ${dnaToRnaComplement(nextSlot.dnaBase)}`;
      statusTone = 'normal';
    }

    return {
      phase: this.phase,
      stageIndex: this.stageIndex,
      totalStages: GENE_STAGES.length,
      geneCode: this.stage.code,
      geneName: this.stage.name,
      purity: Math.round(this.purity),
      score: Math.round(this.score),
      combo: this.combo,
      shields: this.shields,
      gear: this.gearId,
      grnaCells,
      pamTag: this.stage.pamTag.join(''),
      matchedCount,
      requiredCount,
      nextExpectedRna: nextSlot ? dnaToRnaComplement(nextSlot.dnaBase) : null,
      pamAligned,
      allMatched,
      hasActiveBlocker: hasBlocker,
      statusText,
      statusTone,
    };
  }

  private emitHud(): void {
    this.callbacks.onHudUpdate(this.getHudSnapshot());
  }

  public getDebugState() {
    const nextSlot = this.getNextUnmatchedSlot();
    const screen: 'title' | 'playing' | 'gameover' =
      this.phase === 'title' ? 'title' : this.phase === 'gameover' ? 'gameover' : 'playing';
    return {
      screen,
      phase: this.phase,
      score: Math.round(this.score),
      lives: Math.max(0, Math.ceil(this.purity / 20)),
      purity: Math.round(this.purity),
      combo: this.combo,
      stage: this.stageIndex + 1,
      pamAligned: this.isPamAligned(),
      allMatched: this.isAllMatched(),
      nextExpectedRna: nextSlot ? dnaToRnaComplement(nextSlot.dnaBase) : null,
      activeBlockers: this.getActiveBlockers().length,
      gear: this.gearId,
      player: {
        x: Math.round(this.reticleX),
        y: Math.round(this.helixY),
      },
    };
  }
}
