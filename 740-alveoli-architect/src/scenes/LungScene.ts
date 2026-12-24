import Phaser from 'phaser';
import type { AudioManager } from '@pillowfort/web-kit/audio';
import { GRID_COLS, GRID_ROWS, ROOT_GX, ROOT_GY } from '../levels';
import type { LungSim } from '../sim/LungSim';
import type { GridCell } from '../types';

interface ParticleDot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  radius: number;
  color: number;
}

interface FloatingLabel {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

export class LungScene extends Phaser.Scene {
  private sim!: LungSim;
  private audio!: AudioManager;
  private onHudSync!: () => void;

  private bgImage!: Phaser.GameObjects.Image;
  private gridGfx!: Phaser.GameObjects.Graphics;
  private tubeGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;
  private hoverText!: Phaser.GameObjects.Text;

  private cellSprites = new Map<string, Phaser.GameObjects.Image>();
  private bubbleSprites = new Map<number, Phaser.GameObjects.Image>();
  private particles: ParticleDot[] = [];
  private floatingLabels: FloatingLabel[] = [];

  private cellSize = 56;
  private boardX = 0;
  private boardY = 0;
  private boardW = 0;
  private boardH = 0;

  private hoverCell: { gx: number; gy: number } | null = null;
  private breathTime = 0;
  private particleAccum = 0;
  private hudSyncAccum = 0;
  private resizeHandler?: (gameSize: Phaser.Structs.Size) => void;
  private simCleanupFns: Array<() => void> = [];
  private padCooldown = 0;

  constructor() {
    super({ key: 'LungScene' });
  }

  public bindRuntime(sim: LungSim, audio: AudioManager, onHudSync: () => void): void {
    this.sim = sim;
    this.audio = audio;
    this.onHudSync = onHudSync;
  }

  public preload(): void {
    this.load.image('chest_bg', 'assets/backgrounds/chest_cavity_bg.png');
    this.load.image('trachea_root', 'assets/sprites/trachea_root.png');
    this.load.image('alveoli_sac', 'assets/sprites/alveoli_sac.png');
    this.load.image('strut_scaffold', 'assets/sprites/strut_scaffold.png');
    this.load.image('nitrogen_bubble', 'assets/sprites/nitrogen_bubble.png');
  }

  public create(): void {
    this.cellSprites.clear();
    this.bubbleSprites.clear();
    this.particles = [];
    this.floatingLabels = [];
    this.hoverCell = null;
    this.padCooldown = 0;
    this.cleanupSimEvents();

    // Background
    this.bgImage = this.add.image(0, 0, 'chest_bg').setOrigin(0.5, 0.5).setDepth(0);

    // Layered graphics
    this.gridGfx = this.add.graphics().setDepth(2);
    this.tubeGfx = this.add.graphics().setDepth(4);
    this.fxGfx = this.add.graphics().setDepth(14);
    this.overlayGfx = this.add.graphics().setDepth(16);

    this.hoverText = this.add
      .text(0, 0, '', {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#fff0e6',
        backgroundColor: 'rgba(14, 8, 25, 0.88)',
        padding: { left: 7, right: 7, top: 3, bottom: 3 },
      })
      .setOrigin(0.5, 1)
      .setDepth(20)
      .setVisible(false);

    // Disable browser context menu on canvas for right-click prune
    this.input.mouse?.disableContextMenu();

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.hoverCell = this.screenToGrid(pointer.x, pointer.y);
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.audio.unlock();
      if (this.sim.screen !== 'playing') return;
      const cell = this.screenToGrid(pointer.x, pointer.y);
      if (!cell) return;
      this.hoverCell = cell;
      if (pointer.rightButtonDown()) {
        this.sim.applyToolAt(cell.gx, cell.gy, 'prune');
      } else {
        this.sim.applyToolAt(cell.gx, cell.gy, this.sim.selectedTool);
      }
    });

    this.input.on('gameout', () => {
      this.hoverCell = null;
    });

    this.bindSimEvents();

    this.computeLayout(this.scale.width, this.scale.height);
    this.rebuildSpritesFromGrid();

    this.resizeHandler = (gameSize: Phaser.Structs.Size) => {
      this.computeLayout(gameSize.width, gameSize.height);
      this.repositionAllSprites();
    };
    this.scale.on('resize', this.resizeHandler);

    this.events.once('shutdown', () => {
      if (this.resizeHandler) {
        this.scale.off('resize', this.resizeHandler);
      }
      this.cleanupSimEvents();
    });
  }

  private cleanupSimEvents(): void {
    for (const fn of this.simCleanupFns) {
      fn();
    }
    this.simCleanupFns = [];
  }

  private onSim<K extends keyof import('../sim/LungSim').SimEvents>(
    event: K,
    handler: import('../sim/LungSim').SimEvents[K],
  ): void {
    this.sim.on(event, handler as never);
    this.simCleanupFns.push(() => {
      this.sim.off(event, handler as never);
    });
  }

  private bindSimEvents(): void {
    this.onSim('placed', (cell, kind) => {
      this.rebuildSpritesFromGrid();
      const pos = this.gridToScreen(cell.gx, cell.gy);
      const color = kind === 'alveoli' ? 0xff3355 : kind === 'strut' ? 0x2dd4bf : 0xff7b89;
      this.spawnBurst(pos.x, pos.y, color, 12);
      if (kind === 'alveoli') {
        this.audio.playSfx('place_alveoli', { jitter: 0.06 });
        this.spawnFloatLabel(pos.x, pos.y - 12, `+${Math.round(cell.surfaceArea)} m²`, '#ff9aa6');
      } else if (kind === 'strut') {
        this.audio.playSfx('place_strut', { jitter: 0.05 });
        this.spawnFloatLabel(pos.x, pos.y - 12, 'SHIELD 3×3', '#2dd4bf');
      } else {
        this.audio.playSfx('place_branch', { jitter: 0.08 });
      }
      navigator.vibrate?.(12);
    });

    this.onSim('pruned', (cell, refund) => {
      this.rebuildSpritesFromGrid();
      const pos = this.gridToScreen(cell.gx, cell.gy);
      this.spawnBurst(pos.x, pos.y, 0x38bdf8, 8);
      this.audio.playSfx('prune', { jitter: 0.06 });
      if (refund > 0) {
        this.spawnFloatLabel(pos.x, pos.y - 10, `+${refund} ATP`, '#fbbf24');
      }
    });

    this.onSim('repaired', (cell) => {
      this.rebuildSpritesFromGrid();
      const pos = this.gridToScreen(cell.gx, cell.gy);
      this.spawnBurst(pos.x, pos.y, 0x2dd4bf, 10);
      this.audio.playSfx('place_strut', { rate: 1.15 });
      this.spawnFloatLabel(pos.x, pos.y - 10, 'REPAIRED', '#2dd4bf');
    });

    this.onSim('bubbleSpawn', () => {
      this.audio.playSfx('bubble_warn', { volume: 0.65 });
    });

    this.onSim('bubblePop', (gxFloat, gyFloat, fractured, deflected) => {
      const px = this.boardX + gxFloat * this.cellSize;
      const py = this.boardY + gyFloat * this.cellSize;
      this.spawnBurst(px, py, fractured.length > 0 ? 0xff3355 : 0xfbbf24, 18);
      this.audio.playSfx('bubble_pop', { volume: 0.85 });
      if (fractured.length > 0) {
        this.cameras.main.shake(180, 0.004);
        navigator.vibrate?.(25);
      } else if (deflected) {
        this.spawnFloatLabel(px, py - 12, 'DEFLECTED', '#2dd4bf');
      }
    });

    this.onSim('pressureShift', (compressed) => {
      this.rebuildSpritesFromGrid();
      this.cameras.main.shake(140, compressed ? 0.003 : 0.0015);
    });

    this.onSim('upgradeBought', () => {
      this.audio.playSfx('upgrade');
    });

    this.onSim('levelWon', () => {
      this.audio.playSfx('win');
    });

    this.onSim('stateChanged', () => {
      this.rebuildSpritesFromGrid();
    });
  }

  private computeLayout(width: number, height: number): void {
    const shortLandscape = height < 460;
    const compact = height < 560 || width < 860;
    const topMargin = shortLandscape ? 54 : compact ? 76 : 96;
    const bottomMargin = shortLandscape ? 58 : compact ? 70 : 86;
    const sideMargin = shortLandscape ? 14 : compact ? 16 : 36;

    const availW = Math.max(200, width - sideMargin * 2);
    const availH = Math.max(160, height - topMargin - bottomMargin);

    this.cellSize = Math.floor(Math.min(availW / GRID_COLS, availH / GRID_ROWS));
    this.cellSize = Math.max(24, Math.min(76, this.cellSize));

    this.boardW = this.cellSize * GRID_COLS;
    this.boardH = this.cellSize * GRID_ROWS;
    this.boardX = Math.floor((width - this.boardW) * 0.5);
    this.boardY = Math.floor(topMargin + (availH - this.boardH) * 0.5);

    if (this.bgImage) {
      this.bgImage.setPosition(width * 0.5, height * 0.5);
      const scaleX = width / this.bgImage.width;
      const scaleY = height / this.bgImage.height;
      this.bgImage.setScale(Math.max(scaleX, scaleY));
    }
  }

  private gridToScreen(gx: number, gy: number): { x: number; y: number } {
    return {
      x: this.boardX + (gx + 0.5) * this.cellSize,
      y: this.boardY + (gy + 0.5) * this.cellSize,
    };
  }

  private screenToGrid(px: number, py: number): { gx: number; gy: number } | null {
    const gx = Math.floor((px - this.boardX) / this.cellSize);
    const gy = Math.floor((py - this.boardY) / this.cellSize);
    if (gx < 0 || gx >= GRID_COLS || gy < 0 || gy >= GRID_ROWS) return null;
    return { gx, gy };
  }

  public rebuildSpritesFromGrid(): void {
    if (!this.scene || !this.scene.isActive()) return;
    const neededKeys = new Set<string>();

    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const cell = this.sim.grid[y][x];
        let texKey: string | null = null;
        if (cell.type === 'root') texKey = 'trachea_root';
        else if (cell.type === 'alveoli') texKey = 'alveoli_sac';
        else if (cell.type === 'strut') texKey = 'strut_scaffold';

        const key = `${x},${y}`;
        if (!texKey) continue;
        neededKeys.add(key);

        let img = this.cellSprites.get(key);
        if (img && img.texture.key !== texKey) {
          img.destroy();
          img = undefined;
        }
        if (!img) {
          const pos = this.gridToScreen(x, y);
          img = this.add.image(pos.x, pos.y, texKey).setDepth(cell.type === 'root' ? 10 : 8);
          this.cellSprites.set(key, img);
        }
      }
    }

    for (const [k, img] of this.cellSprites.entries()) {
      if (!neededKeys.has(k)) {
        img.destroy();
        this.cellSprites.delete(k);
      }
    }

    this.repositionAllSprites();
  }

  private repositionAllSprites(): void {
    for (const [k, img] of this.cellSprites.entries()) {
      const [gxStr, gyStr] = k.split(',');
      const gx = Number(gxStr);
      const gy = Number(gyStr);
      const pos = this.gridToScreen(gx, gy);
      img.setPosition(pos.x, pos.y);
      const cell = this.sim.getCell(gx, gy);
      const factor = cell?.type === 'root' ? 1.06 : cell?.type === 'alveoli' ? 0.96 : 0.92;
      const scale = (this.cellSize * factor) / 256;
      img.setScale(scale);
    }
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 28 + Math.random() * 68;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.35,
        radius: 2 + Math.random() * 2.5,
        color,
      });
    }
  }

  private spawnFloatLabel(x: number, y: number, label: string, color: string): void {
    const txt = this.add
      .text(x, y, label, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color,
        stroke: '#0e0819',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(22);

    this.floatingLabels.push({
      text: txt,
      vy: -26,
      life: 0,
      maxLife: 1.05,
    });
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.08);
    this.breathTime += dt;

    this.pollGamepad(dt);
    this.sim.step(dt);

    // Periodic gas-exchange micro-particles from ventilated alveoli
    this.particleAccum += dt;
    const rate = 0.24 / (1 + this.sim.upgrades.enzyme * 0.3);
    if (this.particleAccum >= rate) {
      this.particleAccum = 0;
      this.emitGasExchangeParticles();
    }

    this.updateParticlesAndLabels(dt);
    this.syncBubbleSprites();
    this.animateCellSprites();
    this.drawBoardAndTubes();
    this.drawHoverPreview();

    this.hudSyncAccum += dt;
    if (this.hudSyncAccum >= 0.08) {
      this.hudSyncAccum = 0;
      this.onHudSync();
    }
  }

  private pollGamepad(dt: number): void {
    if (this.sim.screen !== 'playing') return;
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = Array.from(pads).find((p) => p && p.connected);
    if (!pad) return;

    this.padCooldown = Math.max(0, this.padCooldown - dt);
    if (this.padCooldown > 0) return;

    const ax = pad.axes[0] ?? 0;
    const ay = pad.axes[1] ?? 0;
    let dx = 0;
    let dy = 0;
    if (ax < -0.5 || pad.buttons[14]?.pressed) dx = -1;
    else if (ax > 0.5 || pad.buttons[15]?.pressed) dx = 1;
    if (ay < -0.5 || pad.buttons[12]?.pressed) dy = -1;
    else if (ay > 0.5 || pad.buttons[13]?.pressed) dy = 1;

    if (dx !== 0 || dy !== 0) {
      const cur = this.hoverCell ?? { gx: ROOT_GX, gy: ROOT_GY };
      this.hoverCell = {
        gx: Math.max(0, Math.min(GRID_COLS - 1, cur.gx + dx)),
        gy: Math.max(0, Math.min(GRID_ROWS - 1, cur.gy + dy)),
      };
      this.padCooldown = 0.16;
      return;
    }

    const tools: Array<import('../types').ToolId> = ['bronchiole', 'alveoli', 'strut', 'prune'];
    if (pad.buttons[4]?.pressed) {
      const idx = (tools.indexOf(this.sim.selectedTool) + tools.length - 1) % tools.length;
      this.sim.selectedTool = tools[idx];
      this.onHudSync();
      this.padCooldown = 0.22;
    } else if (pad.buttons[5]?.pressed) {
      const idx = (tools.indexOf(this.sim.selectedTool) + 1) % tools.length;
      this.sim.selectedTool = tools[idx];
      this.onHudSync();
      this.padCooldown = 0.22;
    } else if (pad.buttons[0]?.pressed && this.hoverCell) {
      this.audio.unlock();
      this.sim.applyToolAt(this.hoverCell.gx, this.hoverCell.gy, this.sim.selectedTool);
      this.padCooldown = 0.22;
    } else if (pad.buttons[1]?.pressed && this.hoverCell) {
      this.audio.unlock();
      this.sim.applyToolAt(this.hoverCell.gx, this.hoverCell.gy, 'prune');
      this.padCooldown = 0.22;
    }
  }

  private emitGasExchangeParticles(): void {
    if (this.particles.length > 90) return;
    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const c = this.sim.grid[y][x];
        if (c.type !== 'alveoli' || !c.ventilated || c.fractured) continue;
        if (Math.random() > 0.32) continue;
        const pos = this.gridToScreen(x, y);
        const isO2 = Math.random() < 0.62;
        this.particles.push({
          x: pos.x + (Math.random() - 0.5) * this.cellSize * 0.55,
          y: pos.y + (Math.random() - 0.5) * this.cellSize * 0.55,
          vx: (Math.random() - 0.5) * 14,
          vy: -14 - Math.random() * 18,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.6,
          radius: isO2 ? 2.6 : 2.1,
          color: isO2 ? 0xff4769 : 0x38bdf8,
        });
      }
    }
  }

  private updateParticlesAndLabels(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.96;
      p.vy *= 0.96;
    }

    for (let i = this.floatingLabels.length - 1; i >= 0; i--) {
      const fl = this.floatingLabels[i];
      fl.life += dt;
      if (fl.life >= fl.maxLife) {
        fl.text.destroy();
        this.floatingLabels.splice(i, 1);
        continue;
      }
      fl.text.y += fl.vy * dt;
      fl.text.setAlpha(1 - fl.life / fl.maxLife);
    }
  }

  private syncBubbleSprites(): void {
    const activeIds = new Set<number>();
    for (const b of this.sim.bubbles) {
      activeIds.add(b.id);
      let img = this.bubbleSprites.get(b.id);
      if (!img) {
        img = this.add.image(0, 0, 'nitrogen_bubble').setDepth(15);
        this.bubbleSprites.set(b.id, img);
      }
      const px = this.boardX + b.x * this.cellSize;
      const py = this.boardY + b.y * this.cellSize;
      const urgency = b.life / b.maxLife;
      const wobble = 1 + Math.sin(this.breathTime * (6 + urgency * 14)) * (0.05 + urgency * 0.08);
      img.setPosition(px, py);
      img.setScale(((this.cellSize * 0.85) / 256) * wobble);
      img.setRotation(this.breathTime * 0.8 + b.id);
      if (urgency > 0.72) {
        img.setTint(0xff6b6b);
      } else {
        img.clearTint();
      }
    }

    for (const [id, img] of this.bubbleSprites.entries()) {
      if (!activeIds.has(id)) {
        img.destroy();
        this.bubbleSprites.delete(id);
      }
    }
  }

  private animateCellSprites(): void {
    const elasticAmp = 0.045 + this.sim.upgrades.elastic * 0.018;
    for (const [k, img] of this.cellSprites.entries()) {
      const [gxStr, gyStr] = k.split(',');
      const cell = this.sim.getCell(Number(gxStr), Number(gyStr));
      if (!cell) continue;

      const baseFactor = cell.type === 'root' ? 1.06 : cell.type === 'alveoli' ? 0.96 : 0.92;
      const baseScale = (this.cellSize * baseFactor) / 256;

      if (cell.fractured) {
        img.setTint(0x7f1d1d);
        img.setScale(baseScale * 0.9);
      } else if (!cell.ventilated) {
        img.setTint(0x64748b);
        img.setScale(baseScale * 0.92);
      } else if (cell.type === 'alveoli') {
        const wave = Math.sin(this.breathTime * 2.8 + cell.pulsePhase);
        img.setScale(baseScale * (1 + wave * elasticAmp));
        // Subtle crimson <-> cool blue gas exchange pulse
        if (wave > 0.2) {
          img.clearTint();
        } else {
          img.setTint(0xdbeafe);
        }
      } else if (cell.type === 'root') {
        const wave = Math.sin(this.breathTime * 2.2);
        img.setScale(baseScale * (1 + wave * 0.04));
        img.clearTint();
      } else {
        img.clearTint();
        img.setScale(baseScale);
      }
    }
  }

  private drawBoardAndTubes(): void {
    this.gridGfx.clear();
    this.tubeGfx.clear();
    this.fxGfx.clear();

    const cs = this.cellSize;
    const pad = 8;

    // Outer thoracic cavity border frame
    this.gridGfx.fillStyle(0x0b0615, 0.56);
    this.gridGfx.fillRoundedRect(
      this.boardX - pad,
      this.boardY - pad,
      this.boardW + pad * 2,
      this.boardH + pad * 2,
      18,
    );
    this.gridGfx.lineStyle(2, 0xff7b89, 0.32);
    this.gridGfx.strokeRoundedRect(
      this.boardX - pad,
      this.boardY - pad,
      this.boardW + pad * 2,
      this.boardH + pad * 2,
      18,
    );

    const pulse = 0.5 + 0.5 * Math.sin(this.breathTime * 3.0);

    // Draw grid cells, pressure zones, shielded aura, and valid placement hints
    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const c = this.sim.grid[y][x];
        const rx = this.boardX + x * cs;
        const ry = this.boardY + y * cs;

        if (c.type === 'compressed') {
          this.gridGfx.fillStyle(0x1e293b, 0.58 + pulse * 0.14);
          this.gridGfx.fillRoundedRect(rx + 2, ry + 2, cs - 4, cs - 4, 6);
          this.gridGfx.lineStyle(1.5, 0x38bdf8, 0.35 + pulse * 0.25);
          this.gridGfx.strokeRoundedRect(rx + 3, ry + 3, cs - 6, cs - 6, 6);
          // Diagonal pressure hatch
          this.gridGfx.lineStyle(1, 0x38bdf8, 0.22);
          this.gridGfx.lineBetween(rx + 6, ry + cs - 6, rx + cs - 6, ry + 6);
          continue;
        }

        // Standard grid cell
        this.gridGfx.lineStyle(1, 0xff7b89, 0.11);
        this.gridGfx.strokeRoundedRect(rx + 2, ry + 2, cs - 4, cs - 4, 6);

        // Shielded 3x3 aura
        if (c.shielded) {
          this.gridGfx.fillStyle(0x2dd4bf, 0.08);
          this.gridGfx.fillRoundedRect(rx + 3, ry + 3, cs - 6, cs - 6, 6);
          this.gridGfx.lineStyle(1, 0x2dd4bf, 0.26);
          this.gridGfx.strokeRoundedRect(rx + 3, ry + 3, cs - 6, cs - 6, 6);
        }

        // Valid adjacent placement subtle glow when playing
        if (
          this.sim.screen === 'playing' &&
          this.sim.selectedTool !== 'prune' &&
          c.type === 'empty'
        ) {
          const check = this.sim.canPlaceAt(x, y, this.sim.selectedTool);
          if (check.ok) {
            this.gridGfx.fillStyle(0xff7b89, 0.06 + pulse * 0.05);
            this.gridGfx.fillRoundedRect(rx + 4, ry + 4, cs - 8, cs - 8, 6);
          }
        }
      }
    }

    // Draw organic fractal coral bronchiole connections between adjacent airways
    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const c = this.sim.grid[y][x];
        if (c.type === 'empty' || c.type === 'compressed') continue;

        const p1 = this.gridToScreen(x, y);
        const distFromRoot = Math.hypot(x - ROOT_GX, y - ROOT_GY);
        const taper = Math.max(0.55, 1.05 - distFromRoot * 0.08);

        // Draw links to right and bottom neighbors (avoids double-drawing)
        const neighbors: [number, number][] = [
          [x + 1, y],
          [x, y + 1],
        ];
        for (const [nx, ny] of neighbors) {
          const nb = this.sim.getCell(nx, ny);
          if (!nb || nb.type === 'empty' || nb.type === 'compressed') continue;
          const p2 = this.gridToScreen(nx, ny);
          const bothVent = c.ventilated && nb.ventilated && !c.fractured && !nb.fractured;
          const outerColor = bothVent ? 0xff7b89 : 0x475569;
          const innerColor = bothVent ? 0xffe4e6 : 0x94a3b8;
          const coreColor = bothVent ? 0xff3355 : 0x38bdf8;

          const baseW = Math.max(6, cs * 0.24 * taper);
          // Outer soft coral glow
          this.tubeGfx.lineStyle(baseW + 6, outerColor, bothVent ? 0.24 : 0.14);
          this.tubeGfx.lineBetween(p1.x, p1.y, p2.x, p2.y);
          // Main organic wall
          this.tubeGfx.lineStyle(baseW, outerColor, 0.92);
          this.tubeGfx.lineBetween(p1.x, p1.y, p2.x, p2.y);
          // Inner lumen highlight
          this.tubeGfx.lineStyle(baseW * 0.48, innerColor, 0.85);
          this.tubeGfx.lineBetween(p1.x, p1.y, p2.x, p2.y);
          // Pulsing oxygenated core
          this.tubeGfx.lineStyle(baseW * 0.22, coreColor, 0.55 + pulse * 0.35);
          this.tubeGfx.lineBetween(p1.x, p1.y, p2.x, p2.y);
        }

        // Draw bronchiole node cap (for pure bronchiole cells)
        if (c.type === 'bronchiole') {
          const nodeR = Math.max(6, cs * 0.22 * taper);
          const nodeCol = c.fractured ? 0x991b1b : c.ventilated ? 0xff8fa3 : 0x475569;
          const innerCol = c.fractured ? 0xfca5a5 : c.ventilated ? 0xfff0e6 : 0x94a3b8;

          this.tubeGfx.fillStyle(nodeCol, 0.28);
          this.tubeGfx.fillCircle(p1.x, p1.y, nodeR + 4);
          this.tubeGfx.fillStyle(nodeCol, 0.95);
          this.tubeGfx.fillCircle(p1.x, p1.y, nodeR);
          this.tubeGfx.fillStyle(innerCol, 0.85);
          this.tubeGfx.fillCircle(p1.x, p1.y, nodeR * 0.45);
        }

        // Draw fracture cracks if fractured
        if (c.fractured) {
          this.fxGfx.lineStyle(2.5, 0xff3355, 0.95);
          const r = cs * 0.32;
          this.fxGfx.lineBetween(p1.x - r, p1.y - r * 0.6, p1.x + r * 0.2, p1.y + r * 0.1);
          this.fxGfx.lineBetween(p1.x + r * 0.2, p1.y + r * 0.1, p1.x - r * 0.3, p1.y + r * 0.8);
          this.fxGfx.lineBetween(p1.x + r * 0.8, p1.y - r * 0.5, p1.x - r * 0.1, p1.y + r * 0.2);

          // Pulsing repair ring
          this.fxGfx.lineStyle(2, 0xfbbf24, 0.45 + pulse * 0.5);
          this.fxGfx.strokeCircle(p1.x, p1.y, cs * 0.38);
        }
      }
    }

    // Draw Nitrogen Bubble warning blast rings
    for (const b of this.sim.bubbles) {
      const px = this.boardX + b.x * cs;
      const py = this.boardY + b.y * cs;
      const pct = Math.min(1, b.life / b.maxLife);
      const blastR = b.radius * cs;

      this.fxGfx.lineStyle(1.5, pct > 0.7 ? 0xff3355 : 0xfbbf24, 0.25 + pct * 0.5);
      this.fxGfx.strokeCircle(px, py, blastR * (0.4 + pct * 0.6));
    }

    // Draw floating O2/CO2 & burst particles
    for (const p of this.particles) {
      const alpha = Math.max(0, 1 - p.life / p.maxLife);
      this.fxGfx.fillStyle(p.color, alpha * 0.9);
      this.fxGfx.fillCircle(p.x, p.y, p.radius);
    }
  }

  private drawHoverPreview(): void {
    this.overlayGfx.clear();
    if (this.sim.screen !== 'playing' || !this.hoverCell) {
      this.hoverText.setVisible(false);
      return;
    }

    const { gx, gy } = this.hoverCell;
    const cell: GridCell | null = this.sim.getCell(gx, gy);
    if (!cell) {
      this.hoverText.setVisible(false);
      return;
    }

    const cs = this.cellSize;
    const rx = this.boardX + gx * cs;
    const ry = this.boardY + gy * cs;
    const check = this.sim.canPlaceAt(gx, gy, this.sim.selectedTool);

    const strokeColor =
      this.sim.selectedTool === 'prune'
        ? check.ok
          ? 0x38bdf8
          : 0x64748b
        : check.ok
          ? 0x2dd4bf
          : 0xff3355;

    this.overlayGfx.lineStyle(2.5, strokeColor, 0.92);
    this.overlayGfx.strokeRoundedRect(rx + 2, ry + 2, cs - 4, cs - 4, 8);
    this.overlayGfx.fillStyle(strokeColor, 0.14);
    this.overlayGfx.fillRoundedRect(rx + 2, ry + 2, cs - 4, cs - 4, 8);

    // Show 3x3 shield preview when placing a Strut
    if (this.sim.selectedTool === 'strut' && check.ok) {
      this.overlayGfx.lineStyle(1.5, 0x2dd4bf, 0.55);
      const sx = Math.max(0, gx - 1);
      const sy = Math.max(0, gy - 1);
      const ex = Math.min(GRID_COLS - 1, gx + 1);
      const ey = Math.min(GRID_ROWS - 1, gy + 1);
      this.overlayGfx.strokeRoundedRect(
        this.boardX + sx * cs + 2,
        this.boardY + sy * cs + 2,
        (ex - sx + 1) * cs - 4,
        (ey - sy + 1) * cs - 4,
        10,
      );
    }

    // Floating preview badge
    let label = '';
    if (cell.fractured && this.sim.selectedTool !== 'prune') {
      label = 'Click to Repair (10 ATP)';
    } else if (check.ok && this.sim.selectedTool !== 'prune') {
      const delta = this.sim.previewSurfaceDelta(gx, gy, this.sim.selectedTool);
      label = delta > 0 ? `+${delta} m²` : 'Place';
    } else if (this.sim.selectedTool === 'prune' && check.ok) {
      label = 'Prune (+50% ATP)';
    }

    if (label) {
      this.hoverText.setText(label);
      this.hoverText.setPosition(rx + cs * 0.5, Math.max(24, ry - 4));
      this.hoverText.setVisible(true);
    } else {
      this.hoverText.setVisible(false);
    }
  }
}
