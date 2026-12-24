import Phaser from 'phaser';
import { CHALLENGES, computeFiberStats } from '../config';
import { gameAudio } from '../audio';
import type { ChallengeConfig, ChallengeId, FiberStats, GameScreen, HudSnapshot, RunSummary, UpgradeLevels } from '../types';

interface ActinTrack {
  x: number;        // world left X
  y: number;        // world Y
  width: number;
  baseX: number;
  slideAmp: number;
  slideSpeed: number;
  slidePhase: number;
  isPrecisionNode?: boolean;
  calibrated?: boolean;
}

interface AtpOrbEntity {
  sprite: Phaser.GameObjects.Image;
  worldX: number;
  worldY: number;
  baseY: number;
  phase: number;
  collected: boolean;
}

interface LactatePocketEntity {
  sprite: Phaser.GameObjects.Image;
  worldX: number;
  worldY: number;
  vx: number;
  phase: number;
  cleared: boolean;
}

interface FloatingTextItem {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface PulseRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  alpha: number;
}

export interface SceneCallbacks {
  onHudUpdate: (snap: HudSnapshot) => void;
  onAlert: (text: string, kind: 'normal' | 'lactate' | 'atp' | 'good', durationMs?: number) => void;
  onTrialComplete: (summary: RunSummary) => void;
  onReady: () => void;
}

export class SarcomereScene extends Phaser.Scene {
  private cb!: SceneCallbacks;
  private bgTile!: Phaser.GameObjects.TileSprite;
  private gfxWorld!: Phaser.GameObjects.Graphics;
  private gfxMyosin!: Phaser.GameObjects.Graphics;
  private gfxOverlay!: Phaser.GameObjects.Graphics;
  private walker!: Phaser.GameObjects.Image;

  // Viewport
  private vw = 1280;
  private vh = 720;

  // Game state
  public screen: GameScreen = 'title';
  public challengeId: ChallengeId = 'marathon';
  private challenge: ChallengeConfig = CHALLENGES.marathon;
  private upgrades: UpgradeLevels = { atpBooster: 0, capillaryNetwork: 0, calciumChannel: 0 };
  private stats: FiberStats = computeFiberStats(35, this.upgrades);

  // World & Player physics
  private cameraX = 0;
  public playerX = 180;
  public playerY = 360;
  public playerVx = 160;
  public playerVy = 0;
  public grounded = true;

  // Biomechanics meters
  public atp = 100;
  public lactate = 0;
  public score = 0;
  public lives = 3;
  private combo = 0;
  private perfectSyncs = 0;
  private peakLactate = 0;
  private precisionCleared = 0;
  private precisionNeedle = 0; // 0..1 oscillating needle for watchmaking

  // Rhythm & Events
  private elapsed = 0;
  private rhythmPhase = 0;       // 0..1 repeating calcium pulse cycle
  private rowPhase = 0;          // 0..1 myosin head power-stroke animation
  private rowKick = 0;           // bursts to 1 on calcium pull, decays smoothly
  private flushCooldown = 0;
  private lactateSurgeTimer = 0;
  private lactateSurgeActive = false;
  private atpDropTimer = 0;
  private atpDropActive = false;
  private atpDropTapsNeeded = 0;
  private hurtInvuln = 0;
  private demoTimer = 0;

  // Entities
  private tracks: ActinTrack[] = [];
  private lastTrackEndX = 0;
  private orbs: AtpOrbEntity[] = [];
  private pockets: LactatePocketEntity[] = [];
  private rings: PulseRing[] = [];
  private floaters: FloatingTextItem[] = [];

  // Input & gamepad state
  private prevPadA = false;
  private prevPadX = false;
  private prevPadY = false;
  private hudThrottle = 0;

  constructor() {
    super({ key: 'SarcomereScene' });
  }

  setCallbacks(cb: SceneCallbacks): void {
    this.cb = cb;
  }

  preload(): void {
    this.load.image('muscle_bg', 'assets/backgrounds/muscle_fiber_bg.png');
    this.load.image('myosin_walker', 'assets/sprites/myosin_walker.png');
    this.load.image('atp_orb', 'assets/sprites/atp_orb.png');
    this.load.image('lactic_cloud', 'assets/sprites/lactic_cloud.png');
  }

  create(): void {
    this.vw = this.scale.width;
    this.vh = this.scale.height;

    // Seamless horizontally tiled microscopic backdrop
    this.bgTile = this.add.tileSprite(0, 0, this.vw, this.vh, 'muscle_bg').setOrigin(0, 0);
    this.bgTile.setDepth(0);

    // Procedural sarcomere filaments, sliding actin tracks, animated rowing myosin heads, and pulse rings
    this.gfxWorld = this.add.graphics().setDepth(2);
    this.gfxMyosin = this.add.graphics().setDepth(3);

    // Player myosin motor unit
    this.walker = this.add.image(this.vw * 0.25, this.vh * 0.56, 'myosin_walker');
    this.walker.setOrigin(0.5, 0.72);
    this.walker.setDepth(6);
    this.walker.setScale(0.34);

    this.gfxOverlay = this.add.graphics().setDepth(8);

    // Keyboard controls
    this.input.keyboard?.on('keydown-SPACE', (e: KeyboardEvent) => {
      e.preventDefault();
      if (this.screen === 'playing') this.triggerCalciumPull();
    });
    this.input.keyboard?.on('keydown-W', () => {
      if (this.screen === 'playing') this.triggerCalciumPull();
    });
    this.input.keyboard?.on('keydown-UP', () => {
      if (this.screen === 'playing') this.triggerCalciumPull();
    });
    this.input.keyboard?.on('keydown-E', () => {
      if (this.screen === 'playing') this.triggerCapillaryFlush();
    });
    this.input.keyboard?.on('keydown-D', () => {
      if (this.screen === 'playing') this.triggerCapillaryFlush();
    });
    this.input.keyboard?.on('keydown-RIGHT', () => {
      if (this.screen === 'playing') this.triggerCapillaryFlush();
    });
    this.input.keyboard?.on('keydown-Q', () => {
      if (this.screen === 'playing') this.triggerAtpStabilize();
    });
    this.input.keyboard?.on('keydown-A', () => {
      if (this.screen === 'playing') this.triggerAtpStabilize();
    });
    this.input.keyboard?.on('keydown-LEFT', () => {
      if (this.screen === 'playing') this.triggerAtpStabilize();
    });

    // Click / tap anywhere on canvas to trigger Calcium Pull during gameplay
    this.input.on('pointerdown', () => {
      if (this.screen === 'playing') {
        gameAudio.unlockAndStartBgm();
        this.triggerCalciumPull();
      }
    });

    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.handleLayout(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize);
    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize);
      this.clearEntities();
    });

    this.handleLayout(this.vw, this.vh);
    this.setupDemoTrack();
    this.cb?.onReady();
  }

  private handleLayout(w: number, h: number): void {
    this.vw = Math.max(320, w);
    this.vh = Math.max(240, h);
    if (this.bgTile) {
      this.bgTile.setSize(this.vw, this.vh);
      const scaleY = this.vh / 1024;
      this.bgTile.setTileScale(scaleY, scaleY);
    }
    const walkerScale = Phaser.Math.Clamp(this.vh / 720, 0.68, 1.1) * 0.34;
    if (this.walker) {
      this.walker.setScale(walkerScale);
    }
  }

  private clearEntities(): void {
    for (const o of this.orbs) o.sprite.destroy();
    for (const p of this.pockets) p.sprite.destroy();
    for (const f of this.floaters) f.text.destroy();
    this.orbs = [];
    this.pockets = [];
    this.floaters = [];
    this.rings = [];
    this.tracks = [];
  }

  private setupDemoTrack(): void {
    this.clearEntities();
    this.cameraX = 0;
    this.playerX = 180;
    this.playerY = this.vh * 0.56;
    this.playerVx = 140;
    this.playerVy = 0;
    this.grounded = true;
    this.lastTrackEndX = 0;
    this.generateTracksUpTo(2600);
  }

  public startTrial(challengeId: ChallengeId, fastTwitchPct: number, upgrades: UpgradeLevels): void {
    this.clearEntities();
    this.challengeId = challengeId;
    this.challenge = CHALLENGES[challengeId];
    this.upgrades = { ...upgrades };
    this.stats = computeFiberStats(fastTwitchPct, this.upgrades);
    this.screen = 'playing';

    this.elapsed = 0;
    this.rhythmPhase = 0.25;
    this.rowPhase = 0;
    this.rowKick = 0;
    this.cameraX = 0;
    this.playerX = 160;
    this.playerY = this.vh * 0.56;
    this.playerVx = challengeId === 'precision' ? 95 : 155 + (fastTwitchPct / 100) * 65;
    this.playerVy = 0;
    this.grounded = true;

    this.atp = 100;
    this.lactate = 0;
    this.score = 0;
    this.lives = this.challenge.maxLives;
    this.combo = 0;
    this.perfectSyncs = 0;
    this.peakLactate = 0;
    this.precisionCleared = 0;
    this.precisionNeedle = 0.5;

    this.flushCooldown = 0;
    this.lactateSurgeTimer = this.challenge.lactateSurgeInterval * 0.85;
    this.lactateSurgeActive = false;
    this.atpDropTimer = this.challenge.atpDropInterval;
    this.atpDropActive = false;
    this.atpDropTapsNeeded = 0;
    this.hurtInvuln = 0;

    // Starting safe actin track
    const baseY = this.vh * 0.58;
    this.tracks.push({
      x: 40,
      y: baseY,
      width: 520,
      baseX: 40,
      slideAmp: 0,
      slideSpeed: 0,
      slidePhase: 0,
    });
    this.lastTrackEndX = 560;
    this.generateTracksUpTo(2800);

    this.cb?.onAlert(
      challengeId === 'precision'
        ? 'PRECISION MODE: PULL IN GREEN ZONE!'
        : `${this.challenge.shortLabel.toUpperCase()} — SYNC CA²⁺ PULLS!`,
      'good',
      2200,
    );
    this.emitHud();
  }

  public stopToTitle(): void {
    this.screen = 'title';
    this.setupDemoTrack();
  }

  private generateTracksUpTo(targetWorldX: number): void {
    const midY = this.vh * 0.58;
    const minY = this.vh * 0.42;
    const maxY = this.vh * 0.67;

    while (this.lastTrackEndX < targetWorldX) {
      const gap = this.challengeId === 'precision'
        ? 55 + Math.random() * 35
        : this.challenge.baseTrackGap * (0.78 + Math.random() * 0.45);
      const width = this.challengeId === 'precision'
        ? 250 + Math.random() * 70
        : this.challengeId === 'sprint'
          ? 240 + Math.random() * 140
          : 280 + Math.random() * 160;

      const x = this.lastTrackEndX + gap;
      const y = Phaser.Math.Clamp(
        midY + (Math.random() - 0.5) * (this.vh * 0.22),
        minY,
        maxY,
      );

      const sliding = this.screen === 'playing' && Math.random() < 0.42;
      const track: ActinTrack = {
        x,
        y,
        width,
        baseX: x,
        slideAmp: sliding ? 24 + Math.random() * 24 : 0,
        slideSpeed: sliding ? 1.4 + Math.random() * 1.1 : 0,
        slidePhase: Math.random() * Math.PI * 2,
        isPrecisionNode: this.challengeId === 'precision',
        calibrated: false,
      };
      this.tracks.push(track);

      // Spawn golden ATP orb above gap or track
      if (this.screen === 'playing' && Math.random() < 0.7) {
        const orbX = x - gap * 0.45 + Math.random() * (width * 0.5);
        const orbY = y - 62 - Math.random() * 36;
        const sp = this.add.image(orbX - this.cameraX, orbY, 'atp_orb').setDepth(5).setScale(0.19);
        this.orbs.push({
          sprite: sp,
          worldX: orbX,
          worldY: orbY,
          baseY: orbY,
          phase: Math.random() * Math.PI * 2,
          collected: false,
        });
      }

      this.lastTrackEndX = x + width;
    }
  }

  private spawnLactateSurge(): void {
    this.lactateSurgeActive = true;
    gameAudio.playLactateWarn();
    this.cb?.onAlert('LACTIC ACID SURGE! FLUSH LACTATE [E]', 'lactate', 2600);

    const count = this.challengeId === 'marathon' ? 3 : 2;
    for (let i = 0; i < count; i++) {
      const wx = this.playerX + 440 + i * 210 + Math.random() * 60;
      const wy = this.vh * (0.44 + Math.random() * 0.2);
      const sp = this.add.image(wx - this.cameraX, wy, 'lactic_cloud').setDepth(5).setScale(0.24);
      this.pockets.push({
        sprite: sp,
        worldX: wx,
        worldY: wy,
        vx: -28 - Math.random() * 24,
        phase: Math.random() * Math.PI * 2,
        cleared: false,
      });
    }
  }

  private triggerAtpDropEvent(): void {
    this.atpDropActive = true;
    this.atpDropTapsNeeded = 2;
    gameAudio.playAtpDrop();
    this.cb?.onAlert('SUDDEN ATP DROP! TAP ATP BOOST [Q]!', 'atp', 2800);
  }

  public triggerCalciumPull(): void {
    if (this.screen !== 'playing') return;
    gameAudio.unlockAndStartBgm();

    if (this.atp < 4) {
      this.spawnFloater('LOW ATP!', this.walker.x, this.walker.y - 48, '#ff6b4a');
      gameAudio.playAtpDrop();
      return;
    }

    // Trigger myosin rowing kick & calcium pulse ring
    this.rowKick = 1.0;
    this.rings.push({
      x: this.walker.x,
      y: this.walker.y - 14,
      radius: 14,
      maxRadius: 115,
      color: 0x38e0ff,
      alpha: 0.95,
    });

    // Precision Watchmaking Mode
    if (this.challengeId === 'precision') {
      const halfZone = Math.min(0.26, 0.095 + (this.stats.slowTwitchPct / 100) * 0.095 + this.upgrades.calciumChannel * 0.018);
      const distFromCenter = Math.abs(this.precisionNeedle - 0.5);
      const overPullPenalty = this.stats.fastTwitchPct > 70 ? 0.035 : 0;

      if (distFromCenter <= halfZone - overPullPenalty) {
        // Calibrated micro-contraction!
        this.precisionCleared += 1;
        this.perfectSyncs += 1;
        this.combo += 1;
        const pts = 110 + this.combo * 15;
        this.score += pts;
        this.atp = Math.max(0, this.atp - this.stats.atpCostPerPull * 0.65);
        this.lactate = Math.min(100, this.lactate + this.stats.lactatePerPull * 0.55);

        // Smooth calibrated hop forward
        this.playerVx = 235;
        this.playerVy = -345;
        this.grounded = false;

        gameAudio.playPerfectRatchet();
        this.spawnFloater(`CALIBRATED! ${this.precisionCleared}/${this.challenge.targetValue}`, this.walker.x, this.walker.y - 54, '#2ee6b8');

        if (this.precisionCleared >= this.challenge.targetValue) {
          this.finishTrial(true, 'All 10 precision escapement gears calibrated with microscopic accuracy!');
        }
      } else {
        // Over-pull / miss-calibrated!
        this.combo = 0;
        this.lives -= 1;
        this.atp = Math.max(0, this.atp - this.stats.atpCostPerPull * 1.15);
        this.lactate = Math.min(100, this.lactate + this.stats.lactatePerPull * 1.5);
        this.cameras.main.shake(140, 0.006);
        gameAudio.playFail();
        this.spawnFloater('OVER-PULL!', this.walker.x, this.walker.y - 54, '#ff6b4a');

        if (this.lives <= 0) {
          this.finishTrial(false, 'Watch escapement rattled! Try a higher Slow-Twitch mix for steadier precision.');
        }
      }
      this.emitHud();
      return;
    }

    // Marathon & 100m Sprint Mode: Check rhythm sync window
    const phaseDist = Math.min(this.rhythmPhase, 1 - this.rhythmPhase);
    const isPerfect = phaseDist <= this.stats.syncWindowHalf;
    const fatigueFactor = 1 - (this.lactate / 100) * 0.32;

    if (isPerfect) {
      this.combo += 1;
      this.perfectSyncs += 1;
      this.atp = Math.max(0, this.atp - this.stats.atpCostPerPull * 0.68);
      this.lactate = Math.min(100, this.lactate + this.stats.lactatePerPull * 0.72);

      const boostX = this.stats.launchForceX * 1.24 * fatigueFactor;
      const boostY = this.stats.launchForceY * 1.06 * fatigueFactor;
      this.playerVx = Math.max(this.playerVx * 0.55 + boostX * 0.75, boostX);
      this.playerVy = -boostY;
      this.grounded = false;

      const pts = 75 + this.combo * 12;
      this.score += pts;
      gameAudio.playPerfectRatchet();
      this.spawnFloater(`PERFECT RATCHET +${pts}`, this.walker.x, this.walker.y - 56, '#ffbe3d');
      this.rings.push({
        x: this.walker.x,
        y: this.walker.y - 14,
        radius: 18,
        maxRadius: 155,
        color: 0xffbe3d,
        alpha: 0.9,
      });
    } else {
      this.combo = 0;
      this.atp = Math.max(0, this.atp - this.stats.atpCostPerPull);
      this.lactate = Math.min(100, this.lactate + this.stats.lactatePerPull * 1.15);

      const boostX = this.stats.launchForceX * 0.88 * fatigueFactor;
      const boostY = this.stats.launchForceY * 0.92 * fatigueFactor;
      this.playerVx = Math.max(this.playerVx * 0.5 + boostX * 0.65, boostX * 0.85);
      this.playerVy = -boostY;
      this.grounded = false;

      this.score += 20;
      gameAudio.playCalcium();
      this.spawnFloater('CA²⁺ PULL', this.walker.x, this.walker.y - 50, '#38e0ff');
    }

    // Squash & stretch impulse juice
    this.tweens.killTweensOf(this.walker);
    const baseScale = Phaser.Math.Clamp(this.vh / 720, 0.68, 1.1) * 0.34;
    this.walker.setScale(baseScale * 1.22, baseScale * 0.84);
    this.tweens.add({
      targets: this.walker,
      scaleX: baseScale,
      scaleY: baseScale,
      duration: 180,
      ease: 'Back.easeOut',
    });

    this.emitHud();
  }

  public triggerCapillaryFlush(): void {
    if (this.screen !== 'playing') return;
    gameAudio.unlockAndStartBgm();
    if (this.flushCooldown > 0.05) {
      this.spawnFloater('FLUSH COOLING...', this.walker.x, this.walker.y - 46, '#9fb4d4');
      return;
    }

    this.flushCooldown = this.stats.flushCooldownSec;
    const drop = 32 + this.upgrades.capillaryNetwork * 5;
    this.lactate = Math.max(0, this.lactate - drop);

    let clearedCount = 0;
    for (const p of this.pockets) {
      if (!p.cleared && Math.abs(p.worldX - this.playerX) < 520) {
        p.cleared = true;
        p.sprite.setVisible(false);
        clearedCount += 1;
        this.rings.push({
          x: p.worldX - this.cameraX,
          y: p.worldY,
          radius: 10,
          maxRadius: 95,
          color: 0x2ee6b8,
          alpha: 0.9,
        });
      }
    }

    if (clearedCount > 0 || this.pockets.every((p) => p.cleared)) {
      this.lactateSurgeActive = false;
    }

    this.score += 40 + clearedCount * 35;
    gameAudio.playLactateClear();
    this.rings.push({
      x: this.walker.x,
      y: this.walker.y - 12,
      radius: 20,
      maxRadius: 260,
      color: 0x2ee6b8,
      alpha: 0.85,
    });
    this.spawnFloater(
      clearedCount > 0 ? `CAPILLARY FLUSH! -${clearedCount} POCKETS` : 'CAPILLARY FLUSH!',
      this.walker.x,
      this.walker.y - 60,
      '#2ee6b8',
    );
    this.emitHud();
  }

  public triggerAtpStabilize(): void {
    if (this.screen !== 'playing') return;
    gameAudio.unlockAndStartBgm();

    if (this.atpDropActive) {
      const gain = 18 + this.upgrades.atpBooster * 4;
      this.atp = Math.min(100, this.atp + gain);
      this.atpDropTapsNeeded -= 1;
      gameAudio.playAtp();
      this.rings.push({
        x: this.walker.x,
        y: this.walker.y - 12,
        radius: 14,
        maxRadius: 120,
        color: 0xffbe3d,
        alpha: 0.9,
      });

      if (this.atpDropTapsNeeded <= 0) {
        this.atpDropActive = false;
        this.score += 90;
        this.cb?.onAlert('ATP PHOSPHORYLATION STABILIZED!', 'good', 1600);
        this.spawnFloater('ATP STABILIZED +90', this.walker.x, this.walker.y - 60, '#ffbe3d');
      } else {
        this.spawnFloater('ATP BOOST! TAP AGAIN!', this.walker.x, this.walker.y - 54, '#ffbe3d');
      }
    } else {
      // Manual small emergency ADP->ATP burst at slight lactate cost
      this.atp = Math.min(100, this.atp + 10 + this.upgrades.atpBooster * 2);
      this.lactate = Math.min(100, this.lactate + 5);
      gameAudio.playAtp();
      this.spawnFloater('+ATP SURGE', this.walker.x, this.walker.y - 50, '#ffbe3d');
    }
    this.emitHud();
  }

  private spawnFloater(msg: string, x: number, y: number, color: string): void {
    const txt = this.add.text(x, y - 22, msg, {
      fontFamily: '"Chakra Petch", sans-serif',
      fontSize: '18px',
      fontStyle: 'bold',
      color,
      stroke: '#080b18',
      strokeThickness: 4,
    }).setOrigin(0.5).setDepth(12);

    this.floaters.push({ text: txt, vy: -52, life: 0.85, maxLife: 0.85 });
  }

  private finishTrial(victory: boolean, reason: string): void {
    if (this.screen !== 'playing') return;
    this.screen = 'gameover';

    if (victory) {
      gameAudio.playWin();
      this.score += 350 + Math.round(this.atp * 2);
    } else {
      gameAudio.playFail();
    }

    const progressPct = this.getProgressPct();
    const earnedBioPoints = Math.max(
      15,
      Math.round(this.score * 0.08 + this.perfectSyncs * 4 + (victory ? 45 : 0)),
    );

    const summary: RunSummary = {
      challengeId: this.challengeId,
      victory,
      reason,
      progressText: this.getProgressText(),
      progressPct,
      perfectSyncs: this.perfectSyncs,
      peakLactate: this.peakLactate,
      earnedBioPoints,
      score: Math.round(this.score),
    };

    this.cb?.onTrialComplete(summary);
  }

  public getProgressPct(): number {
    if (this.challengeId === 'precision') {
      return Math.min(100, (this.precisionCleared / this.challenge.targetValue) * 100);
    }
    return Math.min(100, (Math.max(0, this.playerX - 160) / this.challenge.worldDistanceGoal) * 100);
  }

  private getProgressText(): string {
    if (this.challengeId === 'precision') {
      return `${this.precisionCleared} / ${this.challenge.targetValue} gears`;
    }
    const ratio = this.getProgressPct() / 100;
    const val = ratio * this.challenge.targetValue;
    if (this.challengeId === 'marathon') {
      return `${val.toFixed(1)} / 42.0 km`;
    }
    return `${Math.round(val)} / 100 m`;
  }

  private emitHud(): void {
    if (!this.cb) return;
    this.cb.onHudUpdate({
      atp: this.atp,
      lactate: this.lactate,
      progressPct: this.getProgressPct(),
      progressText: this.getProgressText(),
      progressLabel: this.challenge.shortLabel,
      fastTwitchPct: this.stats.fastTwitchPct,
      combo: this.combo,
      score: this.score,
      flushCooldownPct: this.flushCooldown > 0 ? this.flushCooldown / this.stats.flushCooldownSec : 0,
      atpDropActive: this.atpDropActive,
      lactateSurgeActive: this.lactateSurgeActive,
      lives: this.lives,
    });
  }

  private pollGamepad(): void {
    if (this.screen !== 'playing' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const pad = pads?.[0];
    if (!pad) return;

    const btnA = Boolean(pad.buttons[0]?.pressed);
    const btnX = Boolean(pad.buttons[2]?.pressed || pad.buttons[5]?.pressed);
    const btnY = Boolean(pad.buttons[3]?.pressed || pad.buttons[4]?.pressed);

    if (btnA && !this.prevPadA) this.triggerCalciumPull();
    if (btnX && !this.prevPadX) this.triggerCapillaryFlush();
    if (btnY && !this.prevPadY) this.triggerAtpStabilize();

    this.prevPadA = btnA;
    this.prevPadX = btnX;
    this.prevPadY = btnY;
  }

  public stepSim(dt: number): void {
    this.elapsed += dt;
    this.rowPhase = (this.rowPhase + dt * (1.8 + this.rowKick * 3.2)) % 1;
    this.rowKick = Math.max(0, this.rowKick - dt * 2.6);

    // Update sliding actin tracks
    for (const tr of this.tracks) {
      if (tr.slideAmp > 0) {
        tr.x = tr.baseX + Math.sin(this.elapsed * tr.slideSpeed + tr.slidePhase) * tr.slideAmp;
      }
    }

    if (this.screen !== 'playing') {
      // Ambient live animated sarcomere world behind Title / Upgrade Lab
      this.cameraX += 72 * dt;
      this.playerX = this.cameraX + this.vw * 0.28;
      this.playerY = this.vh * 0.56 + Math.sin(this.elapsed * 2.4) * 14;
      this.demoTimer += dt;
      if (this.demoTimer >= 1.35) {
        this.demoTimer = 0;
        this.rowKick = 0.85;
        this.rings.push({
          x: this.vw * 0.28,
          y: this.playerY - 12,
          radius: 12,
          maxRadius: 96,
          color: 0x38e0ff,
          alpha: 0.65,
        });
      }
      this.generateTracksUpTo(this.cameraX + this.vw + 900);
      this.updateVisuals(dt);
      return;
    }

    // Active Gameplay Simulation
    this.rhythmPhase = (this.rhythmPhase + dt / this.challenge.rhythmPeriodSec) % 1;
    this.precisionNeedle = 0.5 + 0.46 * Math.sin(this.elapsed * (2.6 + (this.stats.fastTwitchPct / 100) * 1.4));

    if (this.flushCooldown > 0) this.flushCooldown = Math.max(0, this.flushCooldown - dt);
    if (this.hurtInvuln > 0) this.hurtInvuln = Math.max(0, this.hurtInvuln - dt);

    // Biomechanics metabolism: ATP regen vs ATP drop & Lactic Acid decay
    const fatigueSlowdown = 1 - (this.lactate / 100) * 0.52;
    if (this.atpDropActive) {
      this.atp = Math.max(0, this.atp - 16.5 * dt);
    } else {
      this.atp = Math.min(100, this.atp + this.stats.atpRegenPerSec * fatigueSlowdown * dt);
    }

    const activePocketsNearby = this.pockets.some((p) => !p.cleared && Math.abs(p.worldX - this.playerX) < 340);
    if (activePocketsNearby) {
      this.lactate = Math.min(100, this.lactate + 3.5 * dt);
    } else {
      this.lactate = Math.max(0, this.lactate - this.stats.lactateDecayPerSec * dt);
    }
    this.peakLactate = Math.max(this.peakLactate, this.lactate);

    // Check Lactic Acid Cramp threshold
    if (this.lactate >= 99.5) {
      this.lives -= 1;
      this.lactate = 68;
      this.combo = 0;
      this.cameras.main.shake(180, 0.009);
      gameAudio.playLactateWarn();
      this.cb?.onAlert('LACTIC CRAMP! FLUSH LACTATE [E]!', 'lactate', 2200);
      if (this.lives <= 0) {
        this.finishTrial(false, 'Severe lactic acid fatigue stalled the muscle fiber! Upgrade Capillary Networks or flush earlier.');
        return;
      }
    }

    // Scheduled Lactic Acid Surges & Sudden ATP Drops
    this.lactateSurgeTimer -= dt;
    if (this.lactateSurgeTimer <= 0) {
      this.lactateSurgeTimer = this.challenge.lactateSurgeInterval * (0.9 + Math.random() * 0.25);
      this.spawnLactateSurge();
    }

    this.atpDropTimer -= dt;
    if (this.atpDropTimer <= 0) {
      this.atpDropTimer = this.challenge.atpDropInterval * (0.9 + Math.random() * 0.25);
      this.triggerAtpDropEvent();
    }

    // Player horizontal & vertical physics
    const minCruise = this.challengeId === 'precision' ? 70 : (110 + (this.stats.fastTwitchPct / 100) * 55) * fatigueSlowdown;
    this.playerVx = Math.max(minCruise, this.playerVx - 125 * dt);
    const prevY = this.playerY;
    this.playerX += this.playerVx * dt;
    this.playerVy += 980 * dt; // Gravity
    this.playerY += this.playerVy * dt;
    this.grounded = false;

    // Collide downward with sliding actin tracks
    if (this.playerVy >= 0) {
      for (const tr of this.tracks) {
        if (this.playerX >= tr.x - 24 && this.playerX <= tr.x + tr.width + 24) {
          if (prevY <= tr.y + 16 && this.playerY >= tr.y - 6) {
            this.playerY = tr.y - 6;
            this.playerVy = 0;
            this.grounded = true;
            break;
          }
        }
      }
    }

    // Lower sarcomere rail safety bounce (keeps momentum flowing if player misses a track gap)
    const floorY = this.vh * 0.78;
    if (this.playerY > floorY) {
      this.playerY = floorY;
      this.playerVy = -410;
      this.playerVx = Math.max(100, this.playerVx * 0.72);
      this.atp = Math.max(0, this.atp - 12);
      this.lactate = Math.min(100, this.lactate + 9);
      this.combo = 0;
      this.spawnFloater('GAP SLIP! -ATP', this.walker.x, this.walker.y - 45, '#ff6b4a');
      gameAudio.playLactateWarn();
    }

    // Smooth camera lead
    this.cameraX = this.playerX - this.vw * 0.26;
    this.generateTracksUpTo(this.cameraX + this.vw + 950);

    // Collect ATP orbs
    for (const o of this.orbs) {
      if (o.collected) continue;
      o.worldY = o.baseY + Math.sin(this.elapsed * 3.4 + o.phase) * 9;
      const dx = o.worldX - this.playerX;
      const dy = o.worldY - (this.playerY - 22);
      if (dx * dx + dy * dy < 52 * 52) {
        o.collected = true;
        o.sprite.setVisible(false);
        const restore = 18 + this.upgrades.atpBooster * 5;
        this.atp = Math.min(100, this.atp + restore);
        this.score += 35;
        gameAudio.playAtp();
        this.spawnFloater(`+${restore} ATP`, o.worldX - this.cameraX, o.worldY - 12, '#ffbe3d');
      }
    }

    // Update Lactic Acid pockets
    for (const p of this.pockets) {
      if (p.cleared) continue;
      p.worldX += p.vx * dt;
      const py = p.worldY + Math.sin(this.elapsed * 2.5 + p.phase) * 14;
      const dx = p.worldX - this.playerX;
      const dy = py - (this.playerY - 20);
      if (this.hurtInvuln <= 0 && dx * dx + dy * dy < 56 * 56) {
        p.cleared = true;
        p.sprite.setVisible(false);
        this.hurtInvuln = 0.75;
        this.lactate = Math.min(100, this.lactate + 18);
        this.playerVx *= 0.72;
        this.combo = 0;
        this.cameras.main.shake(120, 0.005);
        gameAudio.playLactateWarn();
        this.spawnFloater('+18% LACTATE!', this.walker.x, this.walker.y - 54, '#d46bff');
      }
    }

    // Prune far-behind entities
    const cullX = this.cameraX - 420;
    this.tracks = this.tracks.filter((t) => t.x + t.width > cullX);
    this.orbs = this.orbs.filter((o) => {
      if (o.worldX < cullX || o.collected) {
        o.sprite.destroy();
        return false;
      }
      return true;
    });
    this.pockets = this.pockets.filter((p) => {
      if (p.worldX < cullX || p.cleared) {
        p.sprite.destroy();
        return false;
      }
      return true;
    });

    // Check distance victory (Marathon & Sprint)
    if (this.challengeId !== 'precision' && this.playerX - 160 >= this.challenge.worldDistanceGoal) {
      this.finishTrial(
        true,
        this.challengeId === 'marathon'
          ? '42.0 km Endurance Trek conquered! Your slow-twitch myosin ratchets held strong.'
          : '100m Explosive Sprint complete! Blistering fast-twitch power strokes!',
      );
      return;
    }

    this.updateVisuals(dt);

    this.hudThrottle += dt;
    if (this.hudThrottle >= 0.06) {
      this.hudThrottle = 0;
      this.emitHud();
    }
  }

  private updateVisuals(dt: number): void {
    // Scroll background parallax
    this.bgTile.tilePositionX = this.cameraX * 0.28;

    // Position walker
    const screenPlayerX = this.playerX - this.cameraX;
    this.walker.setPosition(screenPlayerX, this.playerY);
    this.walker.setRotation(Phaser.Math.Clamp(this.playerVy * 0.00055, -0.28, 0.24));

    // Position orbs & pockets
    for (const o of this.orbs) {
      if (!o.collected) {
        o.sprite.setPosition(o.worldX - this.cameraX, o.worldY);
        o.sprite.setRotation(this.elapsed * 1.1 + o.phase);
      }
    }
    for (const p of this.pockets) {
      if (!p.cleared) {
        const py = p.worldY + Math.sin(this.elapsed * 2.5 + p.phase) * 14;
        p.sprite.setPosition(p.worldX - this.cameraX, py);
        p.sprite.setRotation(Math.sin(this.elapsed * 1.4 + p.phase) * 0.22);
      }
    }

    // Update floaters
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.life -= dt;
      f.text.y += f.vy * dt;
      f.text.setAlpha(Math.max(0, f.life / f.maxLife));
      if (f.life <= 0) {
        f.text.destroy();
        this.floaters.splice(i, 1);
      }
    }

    // Update pulse rings
    for (let i = this.rings.length - 1; i >= 0; i--) {
      const r = this.rings[i];
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 8.5) + 40 * dt;
      r.alpha -= dt * 1.75;
      if (r.alpha <= 0.02 || r.radius >= r.maxRadius) {
        this.rings.splice(i, 1);
      }
    }

    this.drawSarcomereWorld(screenPlayerX);
  }

  private drawSarcomereWorld(screenPlayerX: number): void {
    this.gfxWorld.clear();
    this.gfxMyosin.clear();
    this.gfxOverlay.clear();

    const w = this.vw;
    const h = this.vh;

    // 1. Vertical Z-Discs (sarcomere structural boundaries scrolling in background)
    const zSpacing = 540;
    const zOffset = -(this.cameraX * 0.55) % zSpacing;
    this.gfxWorld.lineStyle(3, 0x38e0ff, 0.16);
    for (let zx = zOffset; zx < w + zSpacing; zx += zSpacing) {
      this.gfxWorld.beginPath();
      for (let zy = h * 0.16; zy <= h * 0.84; zy += 26) {
        const zig = ((Math.floor(zy / 26) % 2) === 0 ? -7 : 7);
        if (zy === h * 0.16) this.gfxWorld.moveTo(zx + zig, zy);
        else this.gfxWorld.lineTo(zx + zig, zy);
      }
      this.gfxWorld.strokePath();
    }

    // 2. Thick Myosin Filament Spine & Animated Rowing Myosin Cross-Bridge Heads
    const myosinRailY = h * 0.80;
    this.gfxMyosin.fillStyle(0xff6b4a, 0.24);
    this.gfxMyosin.fillRoundedRect(0, myosinRailY - 8, w, 16, 8);
    this.gfxMyosin.lineStyle(2, 0xffbe3d, 0.55);
    this.gfxMyosin.lineBetween(0, myosinRailY, w, myosinRailY);

    // Draw 22 articulated rowing myosin heads along the thick filament
    const headSpacing = 62;
    const headStart = -((this.cameraX * 0.85) % headSpacing) - headSpacing;
    for (let hx = headStart, idx = 0; hx < w + headSpacing; hx += headSpacing, idx++) {
      // Synchronized wave + dramatic power-stroke kick on calcium pull
      const wave = Math.sin(this.rowPhase * Math.PI * 2 - idx * 0.42);
      const strokeAngle = -Math.PI * 0.52 + wave * 0.48 - this.rowKick * 0.55;
      const neckLen = 24 + this.rowKick * 12;
      const tipX = hx + Math.cos(strokeAngle) * neckLen;
      const tipY = myosinRailY - 4 + Math.sin(strokeAngle) * neckLen;

      // Myosin hinged neck
      this.gfxMyosin.lineStyle(3.5, 0xff7e54, 0.82);
      this.gfxMyosin.lineBetween(hx, myosinRailY - 4, tipX, tipY);

      // Articulated rowing myosin head bulb
      this.gfxMyosin.fillStyle(this.rowKick > 0.25 ? 0x38e0ff : 0xffbe3d, 0.92);
      this.gfxMyosin.fillCircle(tipX, tipY, 5.5 + this.rowKick * 2);

      // Lower opposing myosin head
      const lowerAngle = Math.PI * 0.52 - wave * 0.42 + this.rowKick * 0.45;
      const lTipX = hx + Math.cos(lowerAngle) * 20;
      const lTipY = myosinRailY + 4 + Math.sin(lowerAngle) * 20;
      this.gfxMyosin.lineStyle(2.5, 0xff7e54, 0.55);
      this.gfxMyosin.lineBetween(hx, myosinRailY + 4, lTipX, lTipY);
      this.gfxMyosin.fillStyle(0xffbe3d, 0.65);
      this.gfxMyosin.fillCircle(lTipX, lTipY, 4);
    }

    // 3. Sliding Actin Filament Tracks (double-helix cyan/teal platforms with binding notches)
    for (const tr of this.tracks) {
      const sx = tr.x - this.cameraX;
      if (sx + tr.width < -60 || sx > w + 60) continue;

      // Outer luminous glow
      this.gfxWorld.fillStyle(0x2ee6b8, 0.16);
      this.gfxWorld.fillRoundedRect(sx - 4, tr.y - 6, tr.width + 8, 22, 10);

      // Main actin bar
      this.gfxWorld.fillStyle(0x123952, 0.92);
      this.gfxWorld.fillRoundedRect(sx, tr.y, tr.width, 12, 6);
      this.gfxWorld.lineStyle(2, tr.slideAmp > 0 ? 0xffbe3d : 0x38e0ff, 0.95);
      this.gfxWorld.strokeRoundedRect(sx, tr.y, tr.width, 12, 6);

      // Actin binding site notches along the filament
      const notchStep = 28;
      this.gfxWorld.fillStyle(0x7ef4ff, 0.85);
      for (let nx = sx + 14; nx < sx + tr.width - 10; nx += notchStep) {
        this.gfxWorld.fillCircle(nx, tr.y + 6, 3);
      }
    }

    // 4. Gameplay Overlays: Trajectory Arc, Calcium Sync Ring, or Precision Gauge
    if (this.screen === 'playing') {
      // Subtle trajectory preview arc when near ground
      if (this.challengeId !== 'precision') {
        const vxPreview = this.stats.launchForceX * 0.95;
        const vyPreview = -this.stats.launchForceY * 0.95;
        this.gfxOverlay.fillStyle(0x38e0ff, 0.42);
        for (let step = 1; step <= 7; step++) {
          const t = step * 0.085;
          const px = screenPlayerX + vxPreview * t;
          const py = this.playerY - 12 + vyPreview * t + 0.5 * 980 * t * t;
          this.gfxOverlay.fillCircle(px, py, Math.max(2, 4.8 - step * 0.4));
        }

        // Rhythmic Calcium Sync Ring converging onto the Myosin Walker
        const phaseDist = Math.min(this.rhythmPhase, 1 - this.rhythmPhase);
        const inWindow = phaseDist <= this.stats.syncWindowHalf;
        const targetRadius = 38;
        const pulseRadius = targetRadius + (1 - this.rhythmPhase) * 44;

        // Target band ring
        this.gfxOverlay.lineStyle(3, inWindow ? 0xffbe3d : 0x2ee6b8, inWindow ? 0.95 : 0.5);
        this.gfxOverlay.strokeCircle(screenPlayerX, this.playerY - 14, targetRadius);

        // Converging calcium wave ring
        this.gfxOverlay.lineStyle(2.5, inWindow ? 0xffbe3d : 0x38e0ff, 0.88);
        this.gfxOverlay.strokeCircle(screenPlayerX, this.playerY - 14, pulseRadius);
      } else {
        // Precision Watchmaking Micro-Tension Gauge above the walker
        const gw = 160;
        const gh = 14;
        const gx = screenPlayerX - gw / 2;
        const gy = this.playerY - 78;

        this.gfxOverlay.fillStyle(0x0c1026, 0.92);
        this.gfxOverlay.fillRoundedRect(gx, gy, gw, gh, 7);

        // Emerald target calibration zone
        const halfZone = Math.min(0.26, 0.095 + (this.stats.slowTwitchPct / 100) * 0.095 + this.upgrades.calciumChannel * 0.018);
        const zw = gw * halfZone * 2;
        this.gfxOverlay.fillStyle(0x2ee6b8, 0.72);
        this.gfxOverlay.fillRoundedRect(gx + (gw - zw) / 2, gy + 2, zw, gh - 4, 4);

        this.gfxOverlay.lineStyle(1.5, 0x38e0ff, 0.8);
        this.gfxOverlay.strokeRoundedRect(gx, gy, gw, gh, 7);

        // Moving tension needle
        const needleX = gx + this.precisionNeedle * gw;
        this.gfxOverlay.fillStyle(0xffbe3d, 1);
        this.gfxOverlay.fillRoundedRect(needleX - 3, gy - 4, 6, gh + 8, 3);
      }
    }

    // 5. Expanding Ca²⁺ & Capillary Flush Pulse Rings
    for (const r of this.rings) {
      this.gfxOverlay.lineStyle(3.5, r.color, Math.max(0, r.alpha));
      this.gfxOverlay.strokeCircle(r.x, r.y, r.radius);
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.pollGamepad();
    this.stepSim(dt);
  }
}
