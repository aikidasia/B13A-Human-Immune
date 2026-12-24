import Phaser from 'phaser';
import {
  ALL_DIRS,
  ConduitKind,
  ConduitShape,
  DIR_DELTA,
  Direction,
  GridCell,
  LevelDef,
  OPPOSITE_DIR,
  PulsePacket,
  SimEvent,
  ToolMode,
} from '../types';
import { CircuitSimulation, getCellPorts, getConduitPorts } from '../simulation';
import { LEVELS } from '../levels';
import { gameAudio } from '../audio';

interface RingEffect {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  alpha: number;
  lineWidth: number;
  speed: number;
}

interface FloatingCallout {
  textObj: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

export interface CircuitSceneCallbacks {
  onHudUpdate: () => void;
  onSimComplete: (victory: boolean, failReason: string) => void;
}

export class CircuitScene extends Phaser.Scene {
  public sim!: CircuitSimulation;
  public currentLevelIndex = 0;
  public activeTool: ToolMode = 'myelin';
  public isTitleMode = true;
  public isPaused = false;

  private callbacks?: CircuitSceneCallbacks;

  // Layout metrics
  private boardX = 0;
  private boardY = 0;
  private cellSize = 72;

  // Visual layers
  private bgImage!: Phaser.GameObjects.Image;
  private boardGraphics!: Phaser.GameObjects.Graphics;
  private wireGraphics!: Phaser.GameObjects.Graphics;
  private pulseGraphics!: Phaser.GameObjects.Graphics;
  private ringGraphics!: Phaser.GameObjects.Graphics;
  private hoverGraphics!: Phaser.GameObjects.Graphics;

  private nodeSprites: Map<string, Phaser.GameObjects.Image> = new Map();
  private nodeLabels: Map<string, Phaser.GameObjects.Text> = new Map();
  private rings: RingEffect[] = [];
  private callouts: FloatingCallout[] = [];

  // Input state
  private hoverCell: { col: number; row: number } | null = null;
  private isDragging = false;
  private lastDragCell: { col: number; row: number } | null = null;
  private draggedAcrossMultiple = false;
  private pendingRotateCell: { col: number; row: number } | null = null;

  // Ambient animation timer
  private animTime = 0;
  private victoryRingTimer = 0;

  constructor() {
    super({ key: 'CircuitScene' });
  }

  setCallbacks(cb: CircuitSceneCallbacks): void {
    this.callbacks = cb;
  }

  preload(): void {
    if (!this.textures.exists('bg_neural')) {
      this.load.image('bg_neural', 'assets/backgrounds/neural_board_bg.png');
      this.load.image('node_hazard', 'assets/sprites/node_hazard.png');
      this.load.image('node_telemetry', 'assets/sprites/node_telemetry.png');
      this.load.image('node_motor', 'assets/sprites/node_motor.png');
      this.load.image('node_cortex', 'assets/sprites/node_cortex.png');
      this.load.image('node_interference', 'assets/sprites/node_interference.png');
    }
  }

  create(): void {
    // Reset per-run collections safely
    this.nodeSprites.clear();
    this.nodeLabels.clear();
    this.rings = [];
    this.callouts = [];
    this.isDragging = false;
    this.lastDragCell = null;
    this.hoverCell = null;

    this.bgImage = this.add.image(0, 0, 'bg_neural').setOrigin(0.5, 0.5).setDepth(0);
    this.boardGraphics = this.add.graphics().setDepth(1);
    this.wireGraphics = this.add.graphics().setDepth(2);
    this.hoverGraphics = this.add.graphics().setDepth(4);
    this.pulseGraphics = this.add.graphics().setDepth(6);
    this.ringGraphics = this.add.graphics().setDepth(7);

    if (!this.sim) {
      this.sim = new CircuitSimulation(LEVELS[this.currentLevelIndex]);
    }
    this.rebuildNodeVisuals();
    this.handleResize(this.scale.width, this.scale.height);

    // Prevent browser context menu on right-click erase
    this.input.mouse?.disableContextMenu();

    this.input.on('pointerdown', this.onPointerDown, this);
    this.input.on('pointermove', this.onPointerMove, this);
    this.input.on('pointerup', this.onPointerUp, this);

    const onResize = (gameSize: Phaser.Structs.Size) => {
      this.handleResize(gameSize.width, gameSize.height);
    };
    this.scale.on('resize', onResize, this);

    this.events.once('shutdown', () => {
      this.scale.off('resize', onResize, this);
      this.input.off('pointerdown', this.onPointerDown, this);
      this.input.off('pointermove', this.onPointerMove, this);
      this.input.off('pointerup', this.onPointerUp, this);
    });

    this.callbacks?.onHudUpdate();
  }

  loadLevel(index: number): void {
    const safeIdx = Math.max(0, Math.min(LEVELS.length - 1, index));
    this.currentLevelIndex = safeIdx;
    const level: LevelDef = LEVELS[safeIdx];
    if (!this.sim) {
      this.sim = new CircuitSimulation(level);
    } else {
      this.sim.loadLevel(level);
    }
    this.rings = [];
    this.clearCallouts();
    this.victoryRingTimer = 0;
    this.rebuildNodeVisuals();
    this.handleResize(this.scale.width, this.scale.height);
    this.callbacks?.onHudUpdate();
  }

  setTool(tool: ToolMode): void {
    this.activeTool = tool;
    this.callbacks?.onHudUpdate();
  }

  startSimulation(): void {
    if (!this.sim) return;
    this.clearCallouts();
    this.rings = [];
    this.victoryRingTimer = 0;
    this.sim.startSimulation();
    gameAudio.play('pulse', { rate: 1.1 });
    this.callbacks?.onHudUpdate();
  }

  stopSimulation(): void {
    if (!this.sim) return;
    this.sim.stopSimulation();
    this.clearCallouts();
    this.victoryRingTimer = 0;
    this.callbacks?.onHudUpdate();
  }

  resetBoard(): void {
    if (!this.sim) return;
    this.sim.clearAllConduits();
    this.clearCallouts();
    this.rings = [];
    this.victoryRingTimer = 0;
    gameAudio.play('erase');
    this.callbacks?.onHudUpdate();
  }

  /** Step simulation deterministically (also used by window.game.sim) */
  stepSimulation(dt: number): void {
    if (!this.sim || this.isPaused) return;
    this.animTime += dt;

    if (this.sim.running) {
      const events = this.sim.step(dt);
      if (events.length > 0) {
        this.handleSimEvents(events);
        this.callbacks?.onHudUpdate();
      }
    } else if (this.sim.victory) {
      // Continuously emit radiant electrical rings across surrounding pathways upon completion!
      this.victoryRingTimer -= dt;
      if (this.victoryRingTimer <= 0) {
        this.victoryRingTimer = 0.65;
        this.spawnCompletionWave();
      }
    }

    // Update expanding ring effects
    for (const ring of this.rings) {
      ring.radius += ring.speed * dt;
      ring.alpha = Math.max(0, 1 - ring.radius / ring.maxRadius);
    }
    this.rings = this.rings.filter((r) => r.alpha > 0.02);

    // Update floating text callouts
    for (const c of this.callouts) {
      c.life += dt;
      c.textObj.y += c.vy * dt;
      const t = c.life / c.maxLife;
      c.textObj.setAlpha(t < 0.7 ? 1 : Math.max(0, 1 - (t - 0.7) / 0.3));
    }
    const alive: FloatingCallout[] = [];
    for (const c of this.callouts) {
      if (c.life >= c.maxLife) {
        c.textObj.destroy();
      } else {
        alive.push(c);
      }
    }
    this.callouts = alive;
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
    this.renderFrame();
  }

  private handleSimEvents(events: SimEvent[]): void {
    for (const ev of events) {
      const pos = this.cellCenter(ev.col, ev.row);
      switch (ev.type) {
        case 'emit':
          gameAudio.play('pulse', { volume: 0.45, jitter: 0.06 });
          this.spawnRing(pos.x, pos.y, this.cellSize * 0.85, 0x00f0ff, 2.5, 160);
          break;
        case 'reflex_snap':
          gameAudio.play('reflex', { volume: 0.85 });
          this.spawnRing(pos.x, pos.y, this.cellSize * 1.9, 0xff5a5f, 4, 240);
          this.spawnRing(pos.x, pos.y, this.cellSize * 1.2, 0xffd166, 2.5, 180);
          this.spawnCallout(pos.x, pos.y - this.cellSize * 0.35, ev.text ?? 'SNAP!', '#ff8b8e');
          break;
        case 'reflex_late':
          gameAudio.play('damage', { volume: 0.8 });
          this.spawnRing(pos.x, pos.y, this.cellSize * 1.5, 0xff3b30, 3.5, 190);
          this.spawnCallout(pos.x, pos.y - this.cellSize * 0.35, ev.text ?? 'LATE!', '#ff5a5f');
          break;
        case 'tissue_burn':
          gameAudio.play('damage', { volume: 0.85 });
          this.cameras.main.shake(140, 0.004);
          this.spawnRing(pos.x, pos.y, this.cellSize * 1.6, 0xff3b30, 4, 210);
          this.spawnCallout(pos.x, pos.y - this.cellSize * 0.4, ev.text ?? 'TISSUE BURN!', '#ff5a5f');
          break;
        case 'cortex_lock':
          gameAudio.play('cortex', { volume: 0.85 });
          this.spawnRing(pos.x, pos.y, this.cellSize * 2.4, 0x00f0ff, 4, 260);
          this.spawnCallout(pos.x, pos.y - this.cellSize * 0.4, ev.text ?? 'CORTEX SYNC!', '#00f0ff');
          break;
        case 'cortex_delayed':
          gameAudio.play('bottleneck', { volume: 0.75 });
          this.spawnRing(pos.x, pos.y, this.cellSize * 1.4, 0xffb84d, 3, 180);
          this.spawnCallout(pos.x, pos.y - this.cellSize * 0.35, ev.text ?? 'DELAYED!', '#ffb84d');
          break;
        case 'interference_cleared':
          this.spawnRing(pos.x, pos.y, this.cellSize * 2.0, 0x3ef3b8, 3.5, 220);
          this.spawnCallout(pos.x, pos.y - this.cellSize * 0.3, 'NOISE CLEARED!', '#3ef3b8');
          break;
        case 'bottleneck':
          gameAudio.play('bottleneck', { volume: 0.75 });
          this.spawnRing(pos.x, pos.y, this.cellSize * 1.25, 0xffb84d, 3, 170);
          this.spawnCallout(pos.x, pos.y - this.cellSize * 0.3, ev.text ?? 'BOTTLENECK!', '#ffb84d');
          break;
        case 'complete':
          gameAudio.play('victory', { volume: 0.9 });
          this.spawnCompletionWave();
          this.callbacks?.onSimComplete(true, '');
          break;
        case 'fail':
          gameAudio.play('damage', { volume: 0.75 });
          this.callbacks?.onSimComplete(false, ev.reason ?? 'Circuit failed verification.');
          break;
      }
    }
  }

  private spawnCompletionWave(): void {
    const cx = this.boardX + (this.sim.level.cols * this.cellSize) / 2;
    const cy = this.boardY + (this.sim.level.rows * this.cellSize) / 2;
    this.spawnRing(cx, cy, Math.max(this.scale.width, this.scale.height) * 0.55, 0x00f0ff, 4.5, 340);
    this.spawnRing(cx, cy, Math.max(this.scale.width, this.scale.height) * 0.42, 0xff5a5f, 3.2, 260);
    for (const node of this.sim.level.nodes) {
      if (node.kind === 'interference') continue;
      const p = this.cellCenter(node.col, node.row);
      const col = node.kind === 'hazard' || node.kind === 'motor' ? 0xff5a5f : 0x00f0ff;
      this.spawnRing(p.x, p.y, this.cellSize * 1.8, col, 3, 190);
    }
  }

  private spawnRing(
    x: number,
    y: number,
    maxRadius: number,
    color: number,
    lineWidth: number,
    speed: number
  ): void {
    this.rings.push({ x, y, radius: this.cellSize * 0.18, maxRadius, color, alpha: 1, lineWidth, speed });
  }

  private spawnCallout(x: number, y: number, text: string, color: string): void {
    const obj = this.add
      .text(x, y, text, {
        fontFamily: '"Chakra Petch", sans-serif',
        fontSize: `${Math.max(12, Math.round(this.cellSize * 0.21))}px`,
        fontStyle: 'bold',
        color,
        stroke: '#060c18',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(9);
    this.callouts.push({ textObj: obj, vy: -32, life: 0, maxLife: 1.15 });
  }

  private clearCallouts(): void {
    for (const c of this.callouts) c.textObj.destroy();
    this.callouts = [];
  }

  private rebuildNodeVisuals(): void {
    for (const spr of this.nodeSprites.values()) spr.destroy();
    for (const lbl of this.nodeLabels.values()) lbl.destroy();
    this.nodeSprites.clear();
    this.nodeLabels.clear();

    if (!this.sim) return;
    for (const node of this.sim.level.nodes) {
      const texKey =
        node.kind === 'hazard'
          ? 'node_hazard'
          : node.kind === 'telemetry'
            ? 'node_telemetry'
            : node.kind === 'motor'
              ? 'node_motor'
              : node.kind === 'cortex'
                ? 'node_cortex'
                : 'node_interference';

      const spr = this.add.image(0, 0, texKey).setOrigin(0.5, 0.5).setDepth(3);
      this.nodeSprites.set(node.id, spr);

      const labelColor =
        node.kind === 'hazard' || node.kind === 'motor'
          ? '#ff9b9e'
          : node.kind === 'interference'
            ? '#d98bff'
            : '#8cf8ff';

      const lbl = this.add
        .text(0, 0, node.label, {
          fontFamily: '"Chakra Petch", sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: labelColor,
          backgroundColor: 'rgba(6, 12, 24, 0.82)',
          padding: { x: 4, y: 1 },
        })
        .setOrigin(0.5, 0.5)
        .setDepth(5);
      this.nodeLabels.set(node.id, lbl);
    }
  }

  private handleResize(width: number, height: number): void {
    if (!this.bgImage || !this.sim) return;

    // Cover viewport with neural background
    const bgScale = Math.max(width / this.bgImage.width, height / this.bgImage.height);
    this.bgImage.setPosition(width / 2, height / 2).setScale(bgScale);

    // Reserve safe HUD zones top & bottom
    const topSafe = height < 460 ? 58 : 94;
    const bottomSafe = height < 460 ? 64 : 84;
    const sideSafe = width < 700 ? 18 : 36;

    const availW = Math.max(200, width - sideSafe * 2);
    const availH = Math.max(160, height - topSafe - bottomSafe);

    const cols = this.sim.level.cols;
    const rows = this.sim.level.rows;
    this.cellSize = Math.floor(Math.min(availW / cols, availH / rows, 92));
    this.cellSize = Math.max(38, this.cellSize);

    const boardW = cols * this.cellSize;
    const boardH = rows * this.cellSize;
    this.boardX = Math.floor((width - boardW) / 2);
    this.boardY = Math.floor(topSafe + (availH - boardH) / 2);

    // Position node sprites & labels
    const spriteSize = this.cellSize * 0.88;
    const fontSize = Math.max(9, Math.min(12, Math.round(this.cellSize * 0.145)));

    for (const node of this.sim.level.nodes) {
      const pos = this.cellCenter(node.col, node.row);
      const spr = this.nodeSprites.get(node.id);
      if (spr) {
        spr.setPosition(pos.x, pos.y);
        spr.setScale(spriteSize / 256);
      }
      const lbl = this.nodeLabels.get(node.id);
      if (lbl) {
        lbl.setFontSize(fontSize);
        lbl.setPosition(pos.x, pos.y + this.cellSize * 0.43);
      }
    }
  }

  private cellCenter(col: number, row: number): { x: number; y: number } {
    return {
      x: this.boardX + (col + 0.5) * this.cellSize,
      y: this.boardY + (row + 0.5) * this.cellSize,
    };
  }

  private pointerToCell(x: number, y: number): { col: number; row: number } | null {
    if (!this.sim) return null;
    const col = Math.floor((x - this.boardX) / this.cellSize);
    const row = Math.floor((y - this.boardY) / this.cellSize);
    if (!this.sim.inBounds(col, row)) return null;
    return { col, row };
  }

  private onPointerDown(pointer: Phaser.Input.Pointer): void {
    if (this.isTitleMode || !this.sim || this.sim.running) return;
    gameAudio.unlockAndStartBgm();

    const hit = this.pointerToCell(pointer.x, pointer.y);
    if (!hit) return;

    // Right-click always erases
    if (pointer.rightButtonDown() || this.activeTool === 'erase') {
      if (this.sim.eraseConduit(hit.col, hit.row)) {
        gameAudio.play('erase');
        this.callbacks?.onHudUpdate();
      }
      this.isDragging = true;
      this.lastDragCell = hit;
      return;
    }

    if (this.activeTool === 'rotate') {
      if (this.sim.rotateConduit(hit.col, hit.row)) {
        gameAudio.play('rotate');
        this.callbacks?.onHudUpdate();
      }
      return;
    }

    // Placement / drag start
    this.isDragging = true;
    this.draggedAcrossMultiple = false;
    this.lastDragCell = hit;

    const cell = this.sim.getCell(hit.col, hit.row);
    if (cell && !cell.fixedNode) {
      if (!cell.conduit) {
        if (this.sim.placeConduit(hit.col, hit.row, this.activeTool)) {
          gameAudio.play('place');
          const pos = this.cellCenter(hit.col, hit.row);
          this.spawnRing(
            pos.x,
            pos.y,
            this.cellSize * 0.65,
            this.activeTool === 'myelin' ? 0xff5a5f : 0x00f0ff,
            2,
            180
          );
          this.callbacks?.onHudUpdate();
        } else {
          gameAudio.play('bottleneck', { volume: 0.45, rate: 1.3 });
          const pos = this.cellCenter(hit.col, hit.row);
          this.spawnCallout(pos.x, pos.y - 14, 'NO SEGMENTS!', '#ffb84d');
        }
      } else if (cell.conduit.kind !== this.activeTool) {
        if (this.sim.placeConduit(hit.col, hit.row, this.activeTool)) {
          gameAudio.play('place', { rate: 1.1 });
          this.callbacks?.onHudUpdate();
        }
      } else {
        // Same tool on existing tile: rotate on pointerup if user didn't drag to another cell
        this.pendingRotateCell = hit;
      }
    }
  }

  private onPointerMove(pointer: Phaser.Input.Pointer): void {
    if (this.isTitleMode || !this.sim) return;
    const hit = this.pointerToCell(pointer.x, pointer.y);
    this.hoverCell = hit;

    if (!this.isDragging || !hit || !this.lastDragCell || this.sim.running) return;
    if (hit.col === this.lastDragCell.col && hit.row === this.lastDragCell.row) return;

    this.draggedAcrossMultiple = true;
    this.pendingRotateCell = null;

    if (pointer.rightButtonDown() || this.activeTool === 'erase') {
      if (this.sim.eraseConduit(hit.col, hit.row)) {
        gameAudio.play('erase');
        this.callbacks?.onHudUpdate();
      }
      this.lastDragCell = hit;
      return;
    }

    if (this.activeTool === 'myelin' || this.activeTool === 'axon' || this.activeTool === 'junction') {
      if (this.sim.dragConnect(this.lastDragCell.col, this.lastDragCell.row, hit.col, hit.row, this.activeTool)) {
        gameAudio.play('place', { rate: 1.05 });
        this.callbacks?.onHudUpdate();
      }
      this.lastDragCell = hit;
    }
  }

  private onPointerUp(): void {
    if (this.pendingRotateCell && !this.draggedAcrossMultiple && !this.sim.running) {
      this.rotateAt(this.pendingRotateCell.col, this.pendingRotateCell.row);
    }
    this.pendingRotateCell = null;
    this.isDragging = false;
    this.lastDragCell = null;
    this.draggedAcrossMultiple = false;
  }

  // Handle single-click rotation cleanly by tracking whether pointerdown placed a brand-new tile
  private renderFrame(): void {
    if (!this.sim) return;
    this.drawBoard();
    this.drawConduits();
    this.drawHover();
    this.drawPulses();
    this.drawRings();
    this.animateNodes();
  }

  private drawBoard(): void {
    const g = this.boardGraphics;
    g.clear();

    const cols = this.sim.level.cols;
    const rows = this.sim.level.rows;
    const cs = this.cellSize;
    const bw = cols * cs;
    const bh = rows * cs;

    // Outer bio-circuit plate
    g.fillStyle(0x070f1e, 0.86);
    g.fillRoundedRect(this.boardX - 10, this.boardY - 10, bw + 20, bh + 20, 14);
    g.lineStyle(2, this.sim.victory ? 0x00f0ff : 0x164463, this.sim.victory ? 0.9 : 0.75);
    g.strokeRoundedRect(this.boardX - 10, this.boardY - 10, bw + 20, bh + 20, 14);

    // Subtle cells + Interference aura
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = this.boardX + c * cs;
        const y = this.boardY + r * cs;
        const cell = this.sim.grid[r][c];
        const interfered = this.sim.isCellInterfered(c, r);

        g.fillStyle(interfered ? 0x261233 : 0x0b1629, interfered ? 0.65 : 0.72);
        g.fillRoundedRect(x + 3, y + 3, cs - 6, cs - 6, 8);

        if (interfered) {
          const pulseA = 0.25 + 0.2 * Math.sin(this.animTime * 6 + c + r);
          g.lineStyle(1.5, 0xc86bff, pulseA);
          g.strokeRoundedRect(x + 4, y + 4, cs - 8, cs - 8, 7);
        } else {
          g.lineStyle(1, 0x17324d, 0.55);
          g.strokeRoundedRect(x + 3, y + 3, cs - 6, cs - 6, 8);
        }

        if (cell.bottleneckFlash > 0) {
          g.fillStyle(0xffb84d, cell.bottleneckFlash * 0.35);
          g.fillRoundedRect(x + 3, y + 3, cs - 6, cs - 6, 8);
          g.lineStyle(2.5, 0xffb84d, cell.bottleneckFlash);
          g.strokeRoundedRect(x + 3, y + 3, cs - 6, cs - 6, 8);
        }

        // Fixed node port stubs so players see clearly which sides accept wires!
        if (cell.fixedNode && cell.fixedNode.ports.length > 0) {
          const cx = x + cs / 2;
          const cy = y + cs / 2;
          const pColor =
            cell.fixedNode.kind === 'hazard' || cell.fixedNode.kind === 'motor' ? 0xff5a5f : 0x00f0ff;
          g.lineStyle(Math.max(4, cs * 0.1), pColor, 0.75);
          for (const dir of cell.fixedNode.ports) {
            const ex = cx + DIR_DELTA[dir].dx * (cs * 0.5);
            const ey = cy + DIR_DELTA[dir].dy * (cs * 0.5);
            g.beginPath();
            g.moveTo(cx + DIR_DELTA[dir].dx * (cs * 0.3), cy + DIR_DELTA[dir].dy * (cs * 0.3));
            g.lineTo(ex, ey);
            g.strokePath();
          }
        }
      }
    }
  }

  private drawConduits(): void {
    const g = this.wireGraphics;
    g.clear();
    const cs = this.cellSize;

    for (let r = 0; r < this.sim.level.rows; r++) {
      for (let c = 0; c < this.sim.level.cols; c++) {
        const cell = this.sim.grid[r][c];
        if (!cell.conduit) continue;
        this.drawSingleConduit(g, cell, cs);
      }
    }
  }

  private drawSingleConduit(g: Phaser.GameObjects.Graphics, cell: GridCell, cs: number): void {
    const conduit = cell.conduit!;
    const cx = this.boardX + (cell.col + 0.5) * cs;
    const cy = this.boardY + (cell.row + 0.5) * cs;
    const half = cs * 0.5;
    const ports = getConduitPorts(conduit.shape, conduit.rot);

    const isMyelin = conduit.kind === 'myelin';
    const isBridge = conduit.shape === 'bridge';

    const glowColor = isMyelin ? 0xff5a5f : conduit.kind === 'junction' ? 0x3ef3b8 : 0x00f0ff;
    const coreColor = isMyelin ? 0xffd0d2 : conduit.kind === 'junction' ? 0xc2ffea : 0x9ef8ff;
    const baseWidth = Math.max(4, cs * (isMyelin ? 0.16 : 0.1));

    if (isBridge) {
      // Draw horizontal bottom wire first (E-W), then vertical over-bridge (N-S) with insulated gap
      g.lineStyle(baseWidth + 5, 0x00f0ff, 0.25);
      g.lineBetween(cx - half, cy, cx + half, cy);
      g.lineStyle(baseWidth, 0x00f0ff, 0.9);
      g.lineBetween(cx - half, cy, cx + half, cy);

      // Insulated arch separator
      g.fillStyle(0x0b182e, 1);
      g.fillCircle(cx, cy, cs * 0.18);
      g.lineStyle(2, 0x3ef3b8, 0.9);
      g.strokeCircle(cx, cy, cs * 0.18);

      // Vertical over-bridge (N-S)
      g.lineStyle(baseWidth + 5, 0xff5a5f, 0.28);
      g.lineBetween(cx, cy - half, cx, cy + half);
      g.lineStyle(baseWidth, 0xff5a5f, 0.95);
      g.lineBetween(cx, cy - half, cx, cy + half);
      g.lineStyle(Math.max(2, baseWidth * 0.35), 0xffffff, 0.9);
      g.lineBetween(cx, cy - half, cx, cy + half);
      return;
    }

    // Outer ambient glow
    g.lineStyle(baseWidth + 7, glowColor, 0.22);
    for (const d of ports) {
      g.lineBetween(cx, cy, cx + DIR_DELTA[d].dx * half, cy + DIR_DELTA[d].dy * half);
    }

    // Main fiber body
    g.lineStyle(baseWidth, glowColor, 0.88);
    for (const d of ports) {
      g.lineBetween(cx, cy, cx + DIR_DELTA[d].dx * half, cy + DIR_DELTA[d].dy * half);
    }

    // Bright inner axon core
    g.lineStyle(Math.max(2, baseWidth * 0.34), coreColor, 0.95);
    for (const d of ports) {
      g.lineBetween(cx, cy, cx + DIR_DELTA[d].dx * half, cy + DIR_DELTA[d].dy * half);
    }

    // Center hub joint
    g.fillStyle(glowColor, 1);
    g.fillCircle(cx, cy, baseWidth * 0.52);
    g.fillStyle(0xffffff, 0.9);
    g.fillCircle(cx, cy, baseWidth * 0.24);

    // Myelinated Arc: draw crisp white-coral insulated Schwann-cell sheath cuffs!
    if (isMyelin) {
      for (const d of ports) {
        const sx = cx + DIR_DELTA[d].dx * (half * 0.56);
        const sy = cy + DIR_DELTA[d].dy * (half * 0.56);
        const isVert = d === 'N' || d === 'S';
        const rw = isVert ? baseWidth * 1.45 : cs * 0.24;
        const rh = isVert ? cs * 0.24 : baseWidth * 1.45;
        g.fillStyle(0xff8e8e, 0.92);
        g.fillRoundedRect(sx - rw / 2, sy - rh / 2, rw, rh, 4);
        g.lineStyle(1.5, 0xffffff, 0.85);
        g.strokeRoundedRect(sx - rw / 2, sy - rh / 2, rw, rh, 4);
      }
    }

    // Idle subtle energy shimmer along connected conduits when editing
    if (!this.sim.running) {
      const shimmer = 0.5 + 0.5 * Math.sin(this.animTime * 3.2 - (cell.col + cell.row) * 0.65);
      g.fillStyle(0xffffff, shimmer * (this.sim.victory ? 0.85 : 0.28));
      g.fillCircle(cx, cy, baseWidth * 0.36);
    }
  }

  private drawHover(): void {
    const g = this.hoverGraphics;
    g.clear();
    if (this.isTitleMode || !this.hoverCell || this.sim.running) return;

    const { col, row } = this.hoverCell;
    const cell = this.sim.getCell(col, row);
    if (!cell || cell.fixedNode) return;

    const cs = this.cellSize;
    const x = this.boardX + col * cs;
    const y = this.boardY + row * cs;
    const color =
      this.activeTool === 'erase'
        ? 0xff5a5f
        : this.activeTool === 'myelin'
          ? 0xff7a7f
          : this.activeTool === 'junction'
            ? 0x3ef3b8
            : 0x00f0ff;

    g.lineStyle(2, color, 0.85);
    g.strokeRoundedRect(x + 3, y + 3, cs - 6, cs - 6, 8);
  }

  private drawPulses(): void {
    const g = this.pulseGraphics;
    g.clear();
    const cs = this.cellSize;

    // Live pulses during simulation
    for (const p of this.sim.pulses) {
      const pos = this.pulseWorldPos(p);
      const isHazard = p.kind === 'hazard';
      const mainColor = p.queued ? 0xffb84d : isHazard ? 0xff5a5f : 0x00f0ff;
      const coreColor = 0xffffff;

      // Tapered electric trail
      for (let i = 0; i < p.trail.length; i++) {
        const tr = p.trail[i];
        const tp = this.segmentWorldPos(tr.col, tr.row, tr.fromDir, tr.toDir, tr.progress);
        const frac = (i + 1) / (p.trail.length + 1);
        g.fillStyle(mainColor, frac * 0.55);
        g.fillCircle(tp.x, tp.y, Math.max(2.5, cs * 0.1 * frac));
      }

      // Outer energy halo
      g.fillStyle(mainColor, 0.32);
      g.fillCircle(pos.x, pos.y, cs * 0.24);
      // Mid burst
      g.fillStyle(mainColor, 0.95);
      g.fillCircle(pos.x, pos.y, cs * 0.13);
      // Bright white spark core
      g.fillStyle(coreColor, 1);
      g.fillCircle(pos.x, pos.y, cs * 0.065);
    }

    // Ambient decorative pulse sparks on Title screen so the world feels alive!
    if (this.isTitleMode) {
      for (const node of this.sim.level.nodes) {
        if (node.kind === 'interference') continue;
        const p = this.cellCenter(node.col, node.row);
        const wave = (this.animTime * 0.8 + node.col * 0.2) % 1;
        const col = node.kind === 'hazard' || node.kind === 'motor' ? 0xff5a5f : 0x00f0ff;
        g.lineStyle(2, col, (1 - wave) * 0.55);
        g.strokeCircle(p.x, p.y, cs * (0.35 + wave * 0.65));
      }
    }
  }

  private pulseWorldPos(p: PulsePacket): { x: number; y: number } {
    return this.segmentWorldPos(p.col, p.row, p.fromDir, p.toDir, p.progress);
  }

  private segmentWorldPos(
    col: number,
    row: number,
    fromDir: Direction | null,
    toDir: Direction,
    progress: number
  ): { x: number; y: number } {
    const center = this.cellCenter(col, row);
    const half = this.cellSize * 0.5;
    const t = Math.max(0, Math.min(1, progress));

    if (fromDir === null) {
      // Leaving emitter center toward edge
      const u = Math.max(0, (t - 0.45) / 0.55);
      return {
        x: center.x + DIR_DELTA[toDir].dx * half * u,
        y: center.y + DIR_DELTA[toDir].dy * half * u,
      };
    }

    if (t < 0.5) {
      const u = t * 2;
      const sx = center.x + DIR_DELTA[fromDir].dx * half;
      const sy = center.y + DIR_DELTA[fromDir].dy * half;
      return {
        x: sx + (center.x - sx) * u,
        y: sy + (center.y - sy) * u,
      };
    } else {
      const u = (t - 0.5) * 2;
      const ex = center.x + DIR_DELTA[toDir].dx * half;
      const ey = center.y + DIR_DELTA[toDir].dy * half;
      return {
        x: center.x + (ex - center.x) * u,
        y: center.y + (ey - center.y) * u,
      };
    }
  }

  private drawRings(): void {
    const g = this.ringGraphics;
    g.clear();
    for (const r of this.rings) {
      g.lineStyle(r.lineWidth, r.color, r.alpha);
      g.strokeCircle(r.x, r.y, r.radius);
    }
  }

  private animateNodes(): void {
    const baseScale = (this.cellSize * 0.88) / 256;
    for (const node of this.sim.level.nodes) {
      const spr = this.nodeSprites.get(node.id);
      if (!spr) continue;
      const cell = this.sim.grid[node.row][node.col];
      if (node.kind === 'interference') {
        if (cell.interferenceCleared) {
          spr.setAlpha(0.22);
          spr.setScale(baseScale * 0.85);
        } else {
          spr.setAlpha(0.95);
          spr.setRotation(Math.sin(this.animTime * 9 + node.col) * 0.08);
          spr.setScale(baseScale * (1 + 0.04 * Math.sin(this.animTime * 7)));
        }
      } else {
        const pulse = 1 + 0.03 * Math.sin(this.animTime * 3.5 + node.col * 0.9);
        spr.setScale(baseScale * pulse);
      }
    }
  }

  /** Rotate a tile directly (also callable from click-to-rotate) */
  rotateAt(col: number, row: number): boolean {
    if (!this.sim || this.sim.running) return false;
    const ok = this.sim.rotateConduit(col, row);
    if (ok) {
      gameAudio.play('rotate');
      this.callbacks?.onHudUpdate();
    }
    return ok;
  }

  /** Programmatic helper for window.game */
  placeExplicit(col: number, row: number, kind: ConduitKind, shape: ConduitShape, rot: number): boolean {
    if (!this.sim) return false;
    const ok = this.sim.placeConduit(col, row, kind, shape, rot);
    if (ok) this.callbacks?.onHudUpdate();
    return ok;
  }
}
