import Phaser from 'phaser';
import { COLORS, GRID_COLS, GRID_ROWS, getNeighbors, getShieldTier } from '../config';
import { BastionSimulation } from '../simulation';
import { ToolId } from '../types';

interface SectorVisual {
  id: number;
  cx: number;
  cy: number;
  vaultSprite: Phaser.GameObjects.Sprite;
  measlesSprite: Phaser.GameObjects.Image;
  clinicSprite: Phaser.GameObjects.Image;
  antiviralSprite: Phaser.GameObjects.Image;
  nameText: Phaser.GameObjects.Text;
  covText: Phaser.GameObjects.Text;
  hitZone: Phaser.GameObjects.Zone;
}

interface JumpArc {
  fromId: number;
  toId: number;
  blocked: boolean;
  progress: number;
}

export class BastionScene extends Phaser.Scene {
  private sim!: BastionSimulation;
  private bgImage!: Phaser.GameObjects.Image;
  private corridorGfx!: Phaser.GameObjects.Graphics;
  private shieldGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private sectorVisuals: SectorVisual[] = [];
  private jumpArcs: JumpArc[] = [];
  private hexRadius = 56;
  private elapsed = 0;
  private hoveredSectorId = -1;
  private gamepadCooldown = 0;

  constructor() {
    super('BastionScene');
  }

  setSimulation(sim: BastionSimulation): void {
    this.sim = sim;
  }

  preload(): void {
    this.load.image('tactical_grid', 'assets/backgrounds/tactical_grid.png');
    this.load.spritesheet('memory_vault_sheet', 'assets/sprites/memory_vault_sheet_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.image('mobile_clinic', 'assets/sprites/mobile_clinic.png');
    this.load.image('measles_cluster', 'assets/sprites/measles_cluster.png');
    this.load.image('antiviral_pod', 'assets/sprites/antiviral_pod.png');
  }

  create(): void {
    this.sectorVisuals = [];
    this.jumpArcs = [];
    this.hoveredSectorId = -1;
    this.elapsed = 0;

    this.bgImage = this.add.image(0, 0, 'tactical_grid').setOrigin(0.5, 0.5).setDepth(0);
    this.corridorGfx = this.add.graphics().setDepth(2);
    this.shieldGfx = this.add.graphics().setDepth(4);
    this.fxGfx = this.add.graphics().setDepth(14);

    // Create visual objects for all 12 sectors
    for (let i = 0; i < GRID_COLS * GRID_ROWS; i++) {
      const sector = this.sim.sectors[i];

      const vaultSprite = this.add
        .sprite(0, 0, 'memory_vault_sheet', 0)
        .setDepth(6)
        .setOrigin(0.5, 0.5);

      const measlesSprite = this.add
        .image(0, 0, 'measles_cluster')
        .setDepth(9)
        .setOrigin(0.5, 0.5)
        .setVisible(false);

      const clinicSprite = this.add
        .image(0, 0, 'mobile_clinic')
        .setDepth(10)
        .setOrigin(0.5, 0.5)
        .setVisible(false);

      const antiviralSprite = this.add
        .image(0, 0, 'antiviral_pod')
        .setDepth(11)
        .setOrigin(0.5, 0.5)
        .setVisible(false);

      const nameText = this.add
        .text(0, 0, sector.name.toUpperCase(), {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#e2f1ff',
          stroke: '#040a14',
          strokeThickness: 4,
        })
        .setOrigin(0.5, 0.5)
        .setDepth(16);

      const covText = this.add
        .text(0, 0, '70%', {
          fontFamily: 'SpaceMono, monospace',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#fde047',
          stroke: '#040a14',
          strokeThickness: 4,
        })
        .setOrigin(0.5, 0.5)
        .setDepth(16);

      const hitZone = this.add
        .zone(0, 0, 100, 100)
        .setDepth(17)
        .setInteractive({ useHandCursor: true });

      hitZone.on('pointerover', () => {
        this.hoveredSectorId = i;
        if (this.sim.screen === 'playing') {
          this.sim.selectSector(i);
        }
      });

      hitZone.on('pointerout', () => {
        if (this.hoveredSectorId === i) this.hoveredSectorId = -1;
      });

      hitZone.on('pointerdown', () => {
        if (this.sim.screen === 'playing') {
          this.sim.applyToolToSector(i);
        }
      });

      this.sectorVisuals.push({
        id: i,
        cx: 0,
        cy: 0,
        vaultSprite,
        measlesSprite,
        clinicSprite,
        antiviralSprite,
        nameText,
        covText,
        hitZone,
      });
    }

    this.resizeLayout(this.scale.width, this.scale.height);
    this.scale.on('resize', this.handleResize, this);

    this.bindKeyboard();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.handleResize, this);
      this.input.keyboard?.removeAllListeners();
    });
  }

  private bindKeyboard(): void {
    const kb = this.input.keyboard;
    if (!kb) return;
    kb.on('keydown', (ev: KeyboardEvent) => {
      if (this.sim.screen !== 'playing') return;
      const toolMap: Record<string, ToolId> = {
        Digit1: 'vaccinate',
        Digit2: 'clinic',
        Digit3: 'quarantine',
        Digit4: 'antiviral',
        Digit5: 'research',
      };
      if (toolMap[ev.code]) {
        this.sim.selectTool(toolMap[ev.code]);
        return;
      }
      if (ev.code === 'Space') {
        ev.preventDefault();
        this.sim.togglePause();
        return;
      }
      if (ev.code === 'KeyF') {
        this.sim.toggleSpeed();
        return;
      }
      // Keyboard grid navigation
      const id = this.sim.selectedSectorId;
      const col = id % GRID_COLS;
      const row = Math.floor(id / GRID_COLS);
      if (ev.code === 'ArrowRight' || ev.code === 'KeyD') {
        this.sim.selectSector(row * GRID_COLS + ((col + 1) % GRID_COLS));
      } else if (ev.code === 'ArrowLeft' || ev.code === 'KeyA') {
        this.sim.selectSector(row * GRID_COLS + ((col + GRID_COLS - 1) % GRID_COLS));
      } else if (ev.code === 'ArrowDown' || ev.code === 'KeyS') {
        this.sim.selectSector(((row + 1) % GRID_ROWS) * GRID_COLS + col);
      } else if (ev.code === 'ArrowUp' || ev.code === 'KeyW') {
        this.sim.selectSector(((row + GRID_ROWS - 1) % GRID_ROWS) * GRID_COLS + col);
      } else if (ev.code === 'Enter') {
        this.sim.applyToolToSector(this.sim.selectedSectorId);
      }
    });
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.resizeLayout(gameSize.width, gameSize.height);
  }

  resizeLayout(width: number, height: number): void {
    if (!this.bgImage || this.sectorVisuals.length === 0) return;

    // Cover viewport with tactical_grid background
    const bgScale = Math.max(width / 2048, height / 1024);
    this.bgImage.setPosition(width / 2, height / 2).setScale(bgScale);

    // Safe margins for Top HUD + Banner and Bottom Action Palette
    const isCompact = width < 920 || height < 520;
    const topSafe = isCompact ? 84 : 110;
    const bottomSafe = isCompact ? 64 : 98;
    const sideSafe = isCompact ? 26 : 64;

    const availW = Math.max(260, width - sideSafe * 2);
    const availH = Math.max(180, height - topSafe - bottomSafe);

    const cellW = Math.min(availW / GRID_COLS, 240);
    const cellH = Math.min(availH / GRID_ROWS, 172);
    this.hexRadius = Math.max(26, Math.min(cellW * 0.36, cellH * 0.37, 60));

    const gridW = cellW * GRID_COLS;
    const gridH = cellH * GRID_ROWS;
    const startX = (width - gridW) / 2 + cellW / 2;
    const startY = topSafe + (availH - gridH) / 2 + cellH / 2;

    // Scale sprites proportionally to hexRadius using opaque body sizes
    // memory_vault_sheet cell is 512px with opaque hex width 256px
    const vaultScale = (this.hexRadius * 1.42) / 256;
    const measlesScale = (this.hexRadius * 0.90) / 158;
    const clinicScale = (this.hexRadius * 0.62) / 218;
    const antiviralScale = (this.hexRadius * 1.06) / 248;

    const nameFontSize = this.hexRadius < 40 ? '10px' : '12px';
    const covFontSize = this.hexRadius < 40 ? '11px' : '13px';

    for (const vis of this.sectorVisuals) {
      const col = vis.id % GRID_COLS;
      const row = Math.floor(vis.id / GRID_COLS);
      vis.cx = startX + col * cellW;
      vis.cy = startY + row * cellH - (isCompact ? 2 : 3);

      vis.vaultSprite.setPosition(vis.cx, vis.cy).setScale(vaultScale);
      vis.measlesSprite.setPosition(vis.cx, vis.cy).setScale(measlesScale);
      vis.clinicSprite
        .setPosition(vis.cx + this.hexRadius * 0.64, vis.cy - this.hexRadius * 0.56)
        .setScale(clinicScale);
      vis.antiviralSprite.setPosition(vis.cx, vis.cy).setScale(antiviralScale);

      vis.nameText
        .setPosition(vis.cx, vis.cy + this.hexRadius * 1.08)
        .setFontSize(nameFontSize);

      vis.covText
        .setPosition(vis.cx, vis.cy - this.hexRadius * 1.06)
        .setFontSize(covFontSize);

      vis.hitZone.setPosition(vis.cx, vis.cy).setSize(cellW * 0.88, cellH * 0.88);
    }
  }

  spawnFloatingText(sectorId: number, text: string, color: string): void {
    const vis = this.sectorVisuals[sectorId];
    if (!vis) return;
    const label = this.add
      .text(vis.cx, vis.cy - this.hexRadius * 0.5, text, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color,
        stroke: '#030812',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(20);

    this.tweens.add({
      targets: label,
      y: label.y - 38,
      alpha: 0,
      duration: 1150,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  spawnJumpArc(fromId: number, toId: number, blocked: boolean): void {
    this.jumpArcs.push({ fromId, toId, blocked, progress: 0 });
  }

  update(_time: number, delta: number): void {
    const dtSec = Math.min(delta / 1000, 0.1);
    this.elapsed += dtSec;

    this.pollHardwareGamepad(dtSec);
    this.sim.step(dtSec);

    this.renderBoard(dtSec);
  }

  private pollHardwareGamepad(dtSec: number): void {
    if (this.sim.screen !== 'playing') return;
    if (this.gamepadCooldown > 0) {
      this.gamepadCooldown -= dtSec;
      return;
    }
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    const id = this.sim.selectedSectorId;
    const col = id % GRID_COLS;
    const row = Math.floor(id / GRID_COLS);
    const ax = pad.axes[0] ?? 0;
    const ay = pad.axes[1] ?? 0;

    if (ax > 0.55 || pad.buttons[15]?.pressed) {
      this.sim.selectSector(row * GRID_COLS + ((col + 1) % GRID_COLS));
      this.gamepadCooldown = 0.2;
    } else if (ax < -0.55 || pad.buttons[14]?.pressed) {
      this.sim.selectSector(row * GRID_COLS + ((col + GRID_COLS - 1) % GRID_COLS));
      this.gamepadCooldown = 0.2;
    } else if (ay > 0.55 || pad.buttons[13]?.pressed) {
      this.sim.selectSector(((row + 1) % GRID_ROWS) * GRID_COLS + col);
      this.gamepadCooldown = 0.2;
    } else if (ay < -0.55 || pad.buttons[12]?.pressed) {
      this.sim.selectSector(((row + GRID_ROWS - 1) % GRID_ROWS) * GRID_COLS + col);
      this.gamepadCooldown = 0.2;
    } else if (pad.buttons[0]?.pressed) {
      this.sim.applyToolToSector(this.sim.selectedSectorId);
      this.gamepadCooldown = 0.24;
    } else if (pad.buttons[5]?.pressed) {
      const order: ToolId[] = ['vaccinate', 'clinic', 'quarantine', 'antiviral'];
      const next = order[(order.indexOf(this.sim.selectedTool) + 1) % order.length];
      this.sim.selectTool(next);
      this.gamepadCooldown = 0.22;
    }
  }

  private renderBoard(dtSec: number): void {
    this.corridorGfx.clear();
    this.shieldGfx.clear();
    this.fxGfx.clear();

    const pulse = 0.5 + 0.5 * Math.sin(this.elapsed * 3.8);

    // 1. Inter-sector transit corridors
    for (let i = 0; i < this.sim.sectors.length; i++) {
      const a = this.sim.sectors[i];
      const visA = this.sectorVisuals[i];
      for (const nId of getNeighbors(i)) {
        if (nId <= i) continue; // draw each undirected edge once
        const b = this.sim.sectors[nId];
        const visB = this.sectorVisuals[nId];

        const quarantined = a.quarantineTimer > 0 || b.quarantineTimer > 0;
        const bastionBlocked = a.coverage >= 95 || b.coverage >= 95;
        const hotThreat =
          !quarantined &&
          !bastionBlocked &&
          ((a.measlesLoad > 18 && b.coverage < 95) || (b.measlesLoad > 18 && a.coverage < 95));

        if (quarantined) {
          this.corridorGfx.lineStyle(2.5, COLORS.quarantine, 0.55);
          this.drawDashedLine(this.corridorGfx, visA.cx, visA.cy, visB.cx, visB.cy, 8, 6);
        } else if (hotThreat) {
          this.corridorGfx.lineStyle(3.2, COLORS.corridorDanger, 0.45 + 0.4 * pulse);
          this.corridorGfx.beginPath();
          this.corridorGfx.moveTo(visA.cx, visA.cy);
          this.corridorGfx.lineTo(visB.cx, visB.cy);
          this.corridorGfx.strokePath();
        } else if (bastionBlocked) {
          this.corridorGfx.lineStyle(2.2, COLORS.corridorBastion, 0.42);
          this.corridorGfx.beginPath();
          this.corridorGfx.moveTo(visA.cx, visA.cy);
          this.corridorGfx.lineTo(visB.cx, visB.cy);
          this.corridorGfx.strokePath();
        } else {
          this.corridorGfx.lineStyle(1.8, COLORS.corridorSafe, 0.55);
          this.corridorGfx.beginPath();
          this.corridorGfx.moveTo(visA.cx, visA.cy);
          this.corridorGfx.lineTo(visB.cx, visB.cy);
          this.corridorGfx.strokePath();
        }
      }
    }

    // 2. Render each sector tile, shield ring, vault state, and status icons
    for (const vis of this.sectorVisuals) {
      const s = this.sim.sectors[vis.id];
      const tier = getShieldTier(s.coverage);
      const isSelected = vis.id === this.sim.selectedSectorId || vis.id === this.hoveredSectorId;

      // Vault frame index from integrity
      const frameIdx = s.integrity >= 65 ? 0 : s.integrity >= 25 ? 1 : 2;
      vis.vaultSprite.setFrame(frameIdx);

      // Amnesia red tint flash
      if (s.amnesiaFlash > 0) {
        vis.vaultSprite.setTint(0xff6b81);
      } else {
        vis.vaultSprite.clearTint();
      }

      // Dark backing hex pad
      this.shieldGfx.fillStyle(0x081326, 0.72);
      this.drawHexPoly(this.shieldGfx, vis.cx, vis.cy, this.hexRadius * 0.86, true);

      // Herd-Immunity Shield Ring (<70% vulnerable amber-red, 70-94% partial yellow-cyan, >=95% bright emerald-cyan)
      const ringR = this.hexRadius * 0.92;
      if (tier === 'bastion') {
        // Double luminous emerald-cyan geometric shield
        this.shieldGfx.lineStyle(4.5, COLORS.bastionGlow, 0.25 + 0.18 * pulse);
        this.drawHexPoly(this.shieldGfx, vis.cx, vis.cy, ringR + 4, false);
        this.shieldGfx.lineStyle(2.8, COLORS.bastion, 0.95);
        this.drawHexPoly(this.shieldGfx, vis.cx, vis.cy, ringR, false);
      } else if (tier === 'partial') {
        // Partial yellow-cyan ring (visually open/segmented to show jumps can still happen!)
        this.shieldGfx.lineStyle(2.4, COLORS.partial, 0.82);
        this.drawSegmentedHex(this.shieldGfx, vis.cx, vis.cy, ringR, 0.68);
        this.shieldGfx.lineStyle(1.4, COLORS.partialCyan, 0.45);
        this.drawHexPoly(this.shieldGfx, vis.cx, vis.cy, ringR - 4, false);
      } else {
        // Vulnerable amber-red warning ring
        this.shieldGfx.lineStyle(2.6, COLORS.vulnerable, 0.55 + 0.35 * pulse);
        this.drawSegmentedHex(this.shieldGfx, vis.cx, vis.cy, ringR, 0.44);
      }

      // 95% threshold lock expanding burst
      if (s.shieldLockFlash > 0) {
        const t = 1 - s.shieldLockFlash / 1.4;
        this.fxGfx.lineStyle(3, COLORS.bastionGlow, (1 - t) * 0.9);
        this.drawHexPoly(this.fxGfx, vis.cx, vis.cy, ringR + t * 24, false);
      }

      // Adaptive Quarantine outer orange hex barrier
      if (s.quarantineTimer > 0) {
        this.shieldGfx.lineStyle(3.2, COLORS.quarantine, 0.92);
        this.drawSegmentedHex(this.shieldGfx, vis.cx, vis.cy, ringR + 7, 0.78);
      }

      // Secondary-infection warning ring
      if (s.secondaryRisk >= 40) {
        this.fxGfx.lineStyle(2, 0xe879f9, 0.35 + 0.45 * pulse);
        this.drawSegmentedHex(this.fxGfx, vis.cx, vis.cy, ringR + 11, 0.5);
      }

      // Selection / Hover highlight
      if (isSelected && this.sim.screen === 'playing') {
        this.fxGfx.lineStyle(2, 0xe0f2fe, 0.85);
        this.drawHexPoly(this.fxGfx, vis.cx, vis.cy, ringR + 5, false);
      }

      // Active Measles Cluster
      if (s.measlesLoad > 4) {
        vis.measlesSprite.setVisible(true);
        const loadRatio = 0.55 + (s.measlesLoad / 100) * 0.65;
        const baseScale = (this.hexRadius * 0.84) / 158;
        vis.measlesSprite.setScale(baseScale * loadRatio * (0.94 + 0.08 * pulse));
        vis.measlesSprite.setRotation(this.elapsed * 0.55 + vis.id);
        vis.measlesSprite.setAlpha(0.75 + 0.25 * (s.measlesLoad / 100));
      } else {
        vis.measlesSprite.setVisible(false);
      }

      // Mobile Clinic badge
      if (s.clinicTimer > 0) {
        vis.clinicSprite.setVisible(true);
        vis.clinicSprite.setAlpha(0.88 + 0.12 * pulse);
      } else {
        vis.clinicSprite.setVisible(false);
      }

      // Antiviral booster shimmer
      if (s.boosterFlash > 0) {
        vis.antiviralSprite.setVisible(true);
        vis.antiviralSprite.setAlpha(Math.min(1, s.boosterFlash * 1.1));
        vis.antiviralSprite.setRotation(-this.elapsed * 1.2);
      } else {
        vis.antiviralSprite.setVisible(false);
      }

      // Sector Coverage % text (color-coded to 70% vs 95% threshold)
      const covPct = Math.round(s.coverage);
      vis.covText.setText(`${covPct}%`);
      vis.covText.setColor(
        tier === 'bastion' ? '#34d399' : tier === 'partial' ? '#fde047' : '#fb7185'
      );

      // Compact Memory Integrity bar underneath sector name
      const barW = this.hexRadius * 1.24;
      const barH = 5;
      const bx = vis.cx - barW / 2;
      const by = vis.cy + this.hexRadius * 1.25;
      this.fxGfx.fillStyle(0x0f172a, 0.9);
      this.fxGfx.fillRoundedRect(bx, by, barW, barH, 2);
      const memColor = s.integrity >= 65 ? 0x38bdf8 : s.integrity >= 35 ? 0xf59e0b : 0xf43f5e;
      this.fxGfx.fillStyle(memColor, 0.95);
      this.fxGfx.fillRoundedRect(bx, by, Math.max(0, barW * (s.integrity / 100)), barH, 2);
    }

    // 3. Animated transmission jump arcs
    for (let i = this.jumpArcs.length - 1; i >= 0; i--) {
      const arc = this.jumpArcs[i];
      arc.progress += dtSec * 1.75;
      if (arc.progress >= 1) {
        this.jumpArcs.splice(i, 1);
        continue;
      }
      const visA = this.sectorVisuals[arc.fromId];
      const visB = this.sectorVisuals[arc.toId];
      const t = arc.blocked ? Math.min(arc.progress, 0.55) : arc.progress;
      const px = Phaser.Math.Linear(visA.cx, visB.cx, t);
      const py = Phaser.Math.Linear(visA.cy, visB.cy, t);
      const col = arc.blocked ? COLORS.bastionGlow : COLORS.vulnerable;
      this.fxGfx.fillStyle(col, 1 - arc.progress * 0.7);
      this.fxGfx.fillCircle(px, py, arc.blocked ? 5 : 6.5);
    }
  }

  private drawHexPoly(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    radius: number,
    fill: boolean
  ): void {
    g.beginPath();
    for (let k = 0; k < 6; k++) {
      const angle = (Math.PI / 3) * k;
      const x = cx + Math.cos(angle) * radius;
      const y = cy + Math.sin(angle) * radius;
      if (k === 0) g.moveTo(x, y);
      else g.lineTo(x, y);
    }
    g.closePath();
    if (fill) g.fillPath();
    else g.strokePath();
  }

  private drawSegmentedHex(
    g: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    radius: number,
    segmentRatio: number
  ): void {
    const pad = (1 - segmentRatio) / 2;
    for (let k = 0; k < 6; k++) {
      const a0 = (Math.PI / 3) * k;
      const a1 = (Math.PI / 3) * ((k + 1) % 6);
      const x0 = cx + Math.cos(a0) * radius;
      const y0 = cy + Math.sin(a0) * radius;
      const x1 = cx + Math.cos(a1) * radius;
      const y1 = cy + Math.sin(a1) * radius;
      const sx = x0 + (x1 - x0) * pad;
      const sy = y0 + (y1 - y0) * pad;
      const ex = x0 + (x1 - x0) * (1 - pad);
      const ey = y0 + (y1 - y0) * (1 - pad);
      g.beginPath();
      g.moveTo(sx, sy);
      g.lineTo(ex, ey);
      g.strokePath();
    }
  }

  private drawDashedLine(
    g: Phaser.GameObjects.Graphics,
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    dash: number,
    gap: number
  ): void {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    if (dist < 1) return;
    const dx = (x1 - x0) / dist;
    const dy = (y1 - y0) / dist;
    let d = 0;
    while (d < dist) {
      const end = Math.min(dist, d + dash);
      g.beginPath();
      g.moveTo(x0 + dx * d, y0 + dy * d);
      g.lineTo(x0 + dx * end, y0 + dy * end);
      g.strokePath();
      d += dash + gap;
    }
  }
}
