import Phaser from 'phaser';
import { BOARD_SLOTS, NODE_DEFS, SIM_CONFIG } from '../config';
import { ReceptorSimulation } from '../simulation';
import { AudioController } from '../audio';
import { SimEventPayload } from '../types';

interface ActiveRipple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  alpha: number;
  lineWidth: number;
  waveAmp: number;
  waveFreq: number;
}

interface FloatingBadge {
  textObj: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface SlotVisual {
  id: number;
  x: number;
  y: number;
  hitZone: Phaser.GameObjects.Zone;
  sprite: Phaser.GameObjects.Image;
  lureSprite: Phaser.GameObjects.Image;
  hovered: boolean;
  popScale: number;
}

export class ParkScene extends Phaser.Scene {
  private sim!: ReceptorSimulation;
  private audio!: AudioController;
  private onReadyCallback?: () => void;

  private bgImage!: Phaser.GameObjects.Image;
  private networkGfx!: Phaser.GameObjects.Graphics;
  private slotGfx!: Phaser.GameObjects.Graphics;
  private rippleGfx!: Phaser.GameObjects.Graphics;
  private stormGfx!: Phaser.GameObjects.Graphics;
  private coreSprite!: Phaser.GameObjects.Image;

  private slotVisuals: SlotVisual[] = [];
  private ripples: ActiveRipple[] = [];
  private badges: FloatingBadge[] = [];

  private boardCx = 640;
  private boardCy = 360;
  private boardRadius = 210;
  private slotDisplaySize = 72;

  private resizeHandler?: (size: Phaser.Structs.Size) => void;
  private unbindSimListeners: Array<() => void> = [];

  constructor() {
    super({ key: 'ParkScene' });
  }

  public bindContext(
    sim: ReceptorSimulation,
    audio: AudioController,
    onReady?: () => void,
  ): void {
    this.sim = sim;
    this.audio = audio;
    this.onReadyCallback = onReady;
  }

  public preload(): void {
    this.load.image('park_bg', 'assets/backgrounds/park_bg.png');
    this.load.image('core_hub', 'assets/sprites/core_hub.png');
    this.load.image('node_social', 'assets/sprites/node_social.png');
    this.load.image('node_mastery', 'assets/sprites/node_mastery.png');
    this.load.image('node_ratpark', 'assets/sprites/node_ratpark.png');
    this.load.image('node_routine', 'assets/sprites/node_routine.png');
    this.load.image('node_spike', 'assets/sprites/node_spike.png');
  }

  public create(): void {
    this.ripples = [];
    this.badges = [];
    this.slotVisuals = [];

    // 1. Background image
    this.bgImage = this.add.image(0, 0, 'park_bg').setOrigin(0.5).setDepth(0);

    // 2. Layered Graphics
    this.networkGfx = this.add.graphics().setDepth(2);
    this.slotGfx = this.add.graphics().setDepth(4);
    this.rippleGfx = this.add.graphics().setDepth(15);
    this.stormGfx = this.add.graphics().setDepth(18);

    // 3. Central Receptor Core Hub
    this.coreSprite = this.add.image(0, 0, 'core_hub').setOrigin(0.5).setDepth(8);

    // 4. Create 12 interactive top-down Rat Park slots
    for (const def of BOARD_SLOTS) {
      const sprite = this.add
        .image(0, 0, 'node_social')
        .setOrigin(0.5)
        .setDepth(9)
        .setVisible(false);

      const lureSprite = this.add
        .image(0, 0, 'node_spike')
        .setOrigin(0.5)
        .setDepth(11)
        .setVisible(false);

      const hitZone = this.add
        .zone(0, 0, 84, 84)
        .setInteractive({ useHandCursor: true })
        .setDepth(12);

      const sv: SlotVisual = {
        id: def.id,
        x: 0,
        y: 0,
        hitZone,
        sprite,
        lureSprite,
        hovered: false,
        popScale: 1,
      };

      hitZone.on('pointerover', () => {
        sv.hovered = true;
      });
      hitZone.on('pointerout', () => {
        sv.hovered = false;
      });
      hitZone.on('pointerdown', () => {
        this.audio.unlockAndStartBgm();
        const ok = this.sim.interactSlot(sv.id);
        if (ok) {
          sv.popScale = 1.24;
        }
      });

      this.slotVisuals.push(sv);
    }

    // 5. Layout immediately and subscribe to resize
    this.layoutBoard(this.scale.width, this.scale.height);
    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.layoutBoard(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', this.resizeHandler);

    // 6. Bind simulation events for ripples, shockwaves, badges & audio
    this.attachSimEvents();

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
        this.resizeHandler = undefined;
      }
      for (const unsub of this.unbindSimListeners) unsub();
      this.unbindSimListeners = [];
    });

    if (this.onReadyCallback) {
      this.onReadyCallback();
    }
  }

  private attachSimEvents(): void {
    const on = (
      ev: Parameters<ReceptorSimulation['events']['on']>[0],
      fn: (payload?: SimEventPayload) => void,
    ) => {
      this.sim.events.on(ev, fn);
      this.unbindSimListeners.push(() => this.sim.events.off(ev, fn));
    };

    on('ripple', (p) => {
      const pos = this.resolveEventPos(p?.slotId);
      const strength = p?.strength ?? 1.0;
      const color = p?.color ?? 0x3b9b8e;
      this.spawnWaveformRipple(pos.x, pos.y, color, strength);
    });

    on('nodePlaced', (p) => {
      this.audio.play('place');
      if (p?.slotId !== undefined) {
        const sv = this.slotVisuals[p.slotId];
        if (sv) sv.popScale = 1.28;
        if (p.text) this.spawnFloatingBadge(sv.x, sv.y - 30, p.text, '#26303D');
      }
    });

    on('nodeHarvested', (p) => {
      this.audio.play('harvest');
      if (p?.slotId !== undefined) {
        const sv = this.slotVisuals[p.slotId];
        if (sv) sv.popScale = 1.2;
        if (p.text) this.spawnFloatingBadge(sv.x, sv.y - 28, p.text, '#2E7D5B');
      }
    });

    on('spikeTriggered', (p) => {
      this.audio.play('spike');
      const pos = this.resolveEventPos(p?.slotId);
      this.spawnWaveformRipple(pos.x, pos.y, NODE_DEFS.spike.hexColor, 1.85);
      if (p?.text) this.spawnFloatingBadge(pos.x, pos.y - 32, p.text, '#B02467');
      this.cameras.main.shake(180, 0.0045);
    });

    on('lureResisted', (p) => {
      this.audio.play('resist');
      const pos = this.resolveEventPos(p?.slotId);
      if (p?.text) this.spawnFloatingBadge(pos.x, pos.y - 28, p.text, '#2E7D5B');
    });

    on('lureDetonated', (p) => {
      this.audio.play('spike', { volume: 0.65 });
      const pos = this.resolveEventPos(p?.slotId);
      if (p?.text) this.spawnFloatingBadge(pos.x, pos.y - 28, p.text, '#B02467');
      this.cameras.main.shake(150, 0.004);
    });

    on('shieldDeflect', (p) => {
      this.audio.play('ripple', { volume: 0.55 });
      const pos = this.resolveEventPos(p?.slotId);
      if (p?.text) this.spawnFloatingBadge(pos.x, pos.y - 30, p.text, '#3A6EA8');
    });

    on('stormWarning', () => {
      this.audio.play('storm_warn');
    });

    on('milestone', () => {
      this.audio.play('ripple', { volume: 0.8 });
    });

    on('victory', () => {
      this.audio.play('victory', { volume: 0.85 });
      this.spawnWaveformRipple(this.boardCx, this.boardCy, 0x3b9b8e, 2.4);
    });

    on('burnout', () => {
      this.audio.play('burnout', { volume: 0.85 });
    });
  }

  private resolveEventPos(slotId?: number): { x: number; y: number } {
    if (slotId !== undefined && this.slotVisuals[slotId]) {
      return { x: this.slotVisuals[slotId].x, y: this.slotVisuals[slotId].y };
    }
    return { x: this.boardCx, y: this.boardCy };
  }

  private spawnWaveformRipple(x: number, y: number, color: number, strength = 1): void {
    const maxR = this.boardRadius * (0.75 + strength * 0.55);
    this.ripples.push({
      x,
      y,
      radius: 18,
      maxRadius: maxR,
      color,
      alpha: 0.78,
      lineWidth: 3.2,
      waveAmp: 4.5 * strength,
      waveFreq: 10,
    });
    // Secondary crisp geometric echo ring
    this.ripples.push({
      x,
      y,
      radius: 8,
      maxRadius: maxR * 0.72,
      color,
      alpha: 0.45,
      lineWidth: 1.8,
      waveAmp: 0,
      waveFreq: 0,
    });
  }

  private spawnFloatingBadge(x: number, y: number, label: string, color: string): void {
    const textObj = this.add
      .text(x, y, label, {
        fontFamily: 'SpaceMono, monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color,
        backgroundColor: 'rgba(254, 252, 248, 0.92)',
        padding: { x: 8, y: 4 },
      })
      .setOrigin(0.5)
      .setDepth(25);

    this.badges.push({
      textObj,
      vy: -34,
      life: 0,
      maxLife: 1.35,
    });
  }

  private layoutBoard(w: number, h: number): void {
    if (!this.bgImage) return;

    // Cover viewport cleanly with park_bg
    const bgScale = Math.max(w / 2048, h / 1024);
    this.bgImage.setPosition(w / 2, h / 2).setScale(bgScale);

    // Reserve top & bottom HUD safe zones dynamically
    const isShortLandscape = h < 460;
    const topSafe = isShortLandscape ? 92 : h < 620 ? 124 : 138;
    const bottomSafe = isShortLandscape ? 64 : 88;
    const availH = Math.max(160, h - topSafe - bottomSafe);
    const availW = Math.max(240, w - 40);

    this.boardCx = w / 2;
    this.boardCy = topSafe + availH / 2;
    this.boardRadius = Math.min(availW * 0.44, availH * 0.46, 265);
    this.slotDisplaySize = Phaser.Math.Clamp(this.boardRadius * 0.33, 44, 78);

    // Central Receptor Core
    const coreScale = (this.slotDisplaySize * 1.15) / 256;
    this.coreSprite.setPosition(this.boardCx, this.boardCy).setScale(coreScale);

    // Position the 12 slots
    for (const def of BOARD_SLOTS) {
      const sv = this.slotVisuals[def.id];
      sv.x = this.boardCx + def.nx * this.boardRadius;
      sv.y = this.boardCy + def.ny * this.boardRadius;
      sv.sprite.setPosition(sv.x, sv.y);
      sv.lureSprite.setPosition(sv.x, sv.y);
      sv.hitZone.setPosition(sv.x, sv.y);
      sv.hitZone.setSize(this.slotDisplaySize * 1.15, this.slotDisplaySize * 1.15);
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    const t = this.sim.elapsed;

    // Rotate & breathe central Receptor Core smoothly
    const coreBreath = 1 + Math.sin(t * 2.1) * 0.025;
    const baseCoreScale = (this.slotDisplaySize * 1.15) / 256;
    this.coreSprite.setScale(baseCoreScale * coreBreath);
    this.coreSprite.rotation = t * 0.14;

    this.drawNetworkAndAuras(t);
    this.drawSlotsAndEntities(dt, t);
    this.drawRipples(dt);
    this.drawStormOverlay(t);
    this.updateBadges(dt);
  }

  private drawNetworkAndAuras(t: number): void {
    const g = this.networkGfx;
    g.clear();

    // Subtle concentric infographic guide rings
    g.lineStyle(1.5, 0x303e4e, 0.09);
    g.strokeCircle(this.boardCx, this.boardCy, this.boardRadius * 0.46);
    g.strokeCircle(this.boardCx, this.boardCy, this.boardRadius * 0.88);

    // Radial spokes from core to inner ring
    for (let i = 0; i < 6; i++) {
      const sv = this.slotVisuals[i];
      const slot = this.sim.slots[i];
      g.lineStyle(slot.kind ? 2 : 1.2, slot.kind ? 0x3b9b8e : 0x303e4e, slot.kind ? 0.28 : 0.08);
      g.lineBetween(this.boardCx, this.boardCy, sv.x, sv.y);
    }

    // Neighbor connections & glowing synergy tethers
    for (const def of BOARD_SLOTS) {
      const a = this.slotVisuals[def.id];
      const sa = this.sim.slots[def.id];
      for (const nId of def.neighbors) {
        if (nId < def.id) continue;
        const b = this.slotVisuals[nId];
        const sb = this.sim.slots[nId];

        const hasSynergy =
          sa.kind !== null &&
          sb.kind !== null &&
          (sa.kind !== sb.kind || sa.kind === 'social');

        if (hasSynergy) {
          const pulse = 0.42 + 0.18 * Math.sin(t * 3.4 + def.id);
          g.lineStyle(3.5, 0x4fa881, pulse);
          g.lineBetween(a.x, a.y, b.x, b.y);
        } else {
          g.lineStyle(1.25, 0x303e4e, 0.09);
          g.lineBetween(a.x, a.y, b.x, b.y);
        }
      }
    }

    // Rat Park Sanctuary soft sky-blue protective aura rings
    for (const sv of this.slotVisuals) {
      const slot = this.sim.slots[sv.id];
      if (slot.kind === 'ratpark') {
        const auraR = this.boardRadius * 0.56 + Math.sin(t * 2 + sv.id) * 4;
        g.fillStyle(0x558cd1, 0.08);
        g.fillCircle(sv.x, sv.y, auraR);
        g.lineStyle(1.8, 0x558cd1, 0.28);
        g.strokeCircle(sv.x, sv.y, auraR);
      }
    }

    // Central Stability Lock radial progress arc around Core Hub
    const coreRingR = this.slotDisplaySize * 0.66;
    g.lineStyle(4, 0x303e4e, 0.12);
    g.strokeCircle(this.boardCx, this.boardCy, coreRingR);

    const baseAngle = (this.sim.baseline / 100) * Math.PI * 2;
    g.lineStyle(4.5, this.sim.baseline >= SIM_CONFIG.TARGET_BASELINE ? 0x2f8f83 : 0x558cd1, 0.85);
    g.beginPath();
    g.arc(
      this.boardCx,
      this.boardCy,
      coreRingR,
      -Math.PI / 2,
      -Math.PI / 2 + baseAngle,
      false,
    );
    g.strokePath();
  }

  private drawSlotsAndEntities(dt: number, t: number): void {
    const g = this.slotGfx;
    g.clear();

    const baseNodeScale = this.slotDisplaySize / 256;
    const padR = this.slotDisplaySize * 0.48;

    for (const sv of this.slotVisuals) {
      const slot = this.sim.slots[sv.id];
      sv.popScale += (1 - sv.popScale) * Math.min(1, dt * 10);

      // Base circular infographic pad
      if (!slot.kind && !slot.lure) {
        const hoverBoost = sv.hovered && this.sim.screen === 'playing' ? 1 : 0;
        g.fillStyle(0xfcf9f4, hoverBoost ? 0.96 : 0.78);
        g.fillCircle(sv.x, sv.y, padR);

        const selColor = NODE_DEFS[this.sim.selectedTool].hexColor;
        g.lineStyle(hoverBoost ? 2.8 : 1.6, hoverBoost ? selColor : 0x303e4e, hoverBoost ? 0.85 : 0.2);
        g.strokeCircle(sv.x, sv.y, padR);

        // Subtle '+' glyph in empty slot
        const plus = padR * 0.24;
        g.lineStyle(1.8, hoverBoost ? selColor : 0x5c6b7a, hoverBoost ? 0.85 : 0.35);
        g.lineBetween(sv.x - plus, sv.y, sv.x + plus, sv.y);
        g.lineBetween(sv.x, sv.y - plus, sv.x, sv.y + plus);

        sv.sprite.setVisible(false);
      } else if (slot.kind) {
        const def = NODE_DEFS[slot.kind];
        // Soft drop shadow
        g.fillStyle(0x26303d, 0.11);
        g.fillCircle(sv.x, sv.y + 4, padR * 1.02);

        // Shielded halo indicator
        if (slot.shielded && slot.kind !== 'ratpark') {
          g.lineStyle(2.2, 0x558cd1, 0.55);
          g.strokeCircle(sv.x, sv.y, padR * 1.12);
        }

        // Harvest Pulse Ready glowing ring!
        if (slot.pulseReady) {
          const pulseR = padR * (1.16 + Math.sin(t * 6 + sv.id) * 0.08);
          g.lineStyle(3.2, def.hexColor, 0.85);
          g.strokeCircle(sv.x, sv.y, pulseR);
        }

        sv.sprite.setTexture(def.spriteKey);
        sv.sprite.setVisible(true);
        const breath = 1 + Math.sin(t * 2.5 + sv.id) * 0.025;
        const hoverScale = sv.hovered && slot.pulseReady ? 1.08 : 1.0;
        sv.sprite.setScale(baseNodeScale * sv.popScale * breath * hoverScale);
      } else {
        sv.sprite.setVisible(false);
      }

      // Active Dopamine Storm Lure crystal
      if (slot.lure) {
        const frac = Math.max(0, slot.lure.timeLeft / slot.lure.maxTime);
        const jitter = 1 + Math.sin(t * 14 + sv.id) * 0.06;
        sv.lureSprite.setVisible(true);
        sv.lureSprite.setScale(baseNodeScale * 1.06 * jitter * (sv.hovered ? 1.1 : 1));
        sv.lureSprite.rotation = Math.sin(t * 6 + sv.id) * 0.16;

        // Countdown fuse ring around magenta lure
        g.lineStyle(4, 0xd93e87, 0.88);
        g.beginPath();
        g.arc(
          sv.x,
          sv.y,
          padR * 1.18,
          -Math.PI / 2,
          -Math.PI / 2 + frac * Math.PI * 2,
          false,
        );
        g.strokePath();
      } else {
        sv.lureSprite.setVisible(false);
      }
    }
  }

  private drawRipples(dt: number): void {
    const g = this.rippleGfx;
    g.clear();

    for (let i = this.ripples.length - 1; i >= 0; i--) {
      const r = this.ripples[i];
      r.radius += (r.maxRadius - r.radius) * Math.min(1, dt * 3.4) + 75 * dt;
      const progress = r.radius / r.maxRadius;
      const alpha = r.alpha * Math.max(0, 1 - progress);

      if (progress >= 1 || alpha <= 0.01) {
        this.ripples.splice(i, 1);
        continue;
      }

      g.lineStyle(r.lineWidth * (1 - progress * 0.5), r.color, alpha);

      if (r.waveAmp > 0.2) {
        // Sinusoidal waveform shockwave ring
        const segs = 48;
        g.beginPath();
        for (let s = 0; s <= segs; s++) {
          const ang = (s / segs) * Math.PI * 2;
          const mod = Math.sin(ang * r.waveFreq + r.radius * 0.06) * r.waveAmp * (1 - progress);
          const px = r.x + Math.cos(ang) * (r.radius + mod);
          const py = r.y + Math.sin(ang) * (r.radius + mod);
          if (s === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.closePath();
        g.strokePath();
      } else {
        g.strokeCircle(r.x, r.y, r.radius);
      }
    }
  }

  private drawStormOverlay(t: number): void {
    const g = this.stormGfx;
    g.clear();

    if (this.sim.storm.phase !== 'active' || this.sim.screen !== 'playing') return;

    // Sweeping translucent magenta-violet sinusoidal waves across the canvas
    const w = this.scale.width;
    const h = this.scale.height;
    g.lineStyle(2, 0xd93e87, 0.16);
    for (let k = 0; k < 3; k++) {
      const yBase = ((t * 95 + k * (h / 3)) % (h + 60)) - 30;
      g.beginPath();
      for (let x = 0; x <= w; x += 28) {
        const y = yBase + Math.sin(x * 0.025 + t * 5 + k) * 14;
        if (x === 0) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.strokePath();
    }
  }

  private updateBadges(dt: number): void {
    for (let i = this.badges.length - 1; i >= 0; i--) {
      const b = this.badges[i];
      b.life += dt;
      b.textObj.y += b.vy * dt;
      const frac = b.life / b.maxLife;
      b.textObj.setAlpha(Math.max(0, 1 - frac * frac));
      if (b.life >= b.maxLife) {
        b.textObj.destroy();
        this.badges.splice(i, 1);
      }
    }
  }
}
