import Phaser from 'phaser';
import { HepaticAudio } from '../audio';
import { SECTORS } from '../levels';
import { HepaticSimulation } from '../simulation';
import { CellState, SimEvent, TileType, ToolType } from '../types';
import { HudController } from '../ui';

interface BoardMetrics {
  originX: number;
  originY: number;
  cellSize: number;
  boardPx: number;
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: number;
  life: number;
  maxLife: number;
}

interface FloatingCallout {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

export class HepaticScene extends Phaser.Scene {
  public sim!: HepaticSimulation;
  private audio!: HepaticAudio;
  private hud!: HudController;

  private backdrop!: Phaser.GameObjects.Image;
  private boardBgGfx!: Phaser.GameObjects.Graphics;
  private auraGfx!: Phaser.GameObjects.Graphics;
  private vascularGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;
  private particleGfx!: Phaser.GameObjects.Graphics;

  private cellSprites: Array<Array<Phaser.GameObjects.Image | null>> = [];
  private cellPopScales: number[][] = [];
  private particles: BurstParticle[] = [];
  private callouts: FloatingCallout[] = [];

  private metrics: BoardMetrics = { originX: 0, originY: 0, cellSize: 64, boardPx: 448 };
  private elapsedSec = 0;
  private hoverCell: { row: number; col: number } | null = null;
  private gamepadCursor: { row: number; col: number } | null = null;
  private gpCooldown = 0;
  private gpPrevButtons: boolean[] = [];
  private paused = false;
  private onReadyCb?: () => void;

  constructor() {
    super({ key: 'HepaticScene' });
  }

  public bindExternal(audio: HepaticAudio, hud: HudController, onReady: () => void): void {
    this.audio = audio;
    this.hud = hud;
    this.onReadyCb = onReady;
  }

  public preload(): void {
    this.load.image('bg_tissue', 'assets/backgrounds/tissue_backdrop.png');
    this.load.image('spr_vessel_node', 'assets/sprites/vascular_node.png');
    this.load.image('spr_hepatocyte', 'assets/sprites/hepatocyte.png');
    this.load.image('spr_nutrient', 'assets/sprites/nutrient_pod.png');
    this.load.image('spr_scar', 'assets/sprites/scar_fibrosis.png');
    this.load.image('spr_necrosis', 'assets/sprites/necrosis_tile.png');
  }

  public create(): void {
    this.paused = false;
    this.elapsedSec = 0;
    this.particles = [];
    this.callouts = [];
    this.hoverCell = null;
    this.gamepadCursor = null;

    this.sim = new HepaticSimulation(SECTORS[0], 0);

    this.backdrop = this.add.image(0, 0, 'bg_tissue').setOrigin(0.5, 0.5).setDepth(0);
    this.boardBgGfx = this.add.graphics().setDepth(2);
    this.auraGfx = this.add.graphics().setDepth(4);
    this.vascularGfx = this.add.graphics().setDepth(6);
    // Cell sprites live at depth 8
    this.overlayGfx = this.add.graphics().setDepth(12);
    this.particleGfx = this.add.graphics().setDepth(14);

    this.rebuildCellSprites();
    this.layoutAll(this.scale.width, this.scale.height);

    this.scale.on('resize', this.handleResize, this);
    this.events.once('shutdown', () => {
      this.scale.off('resize', this.handleResize, this);
    });

    this.bindInput();
    this.hud.sync(this.sim.getSnapshot());
    this.onReadyCb?.();
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    this.layoutAll(gameSize.width, gameSize.height);
  }

  private layoutAll(width: number, height: number): void {
    if (!this.backdrop || !this.sim) return;

    // Cover background cleanly
    const bgScale = Math.max(width / this.backdrop.width, height / this.backdrop.height);
    this.backdrop.setPosition(width / 2, height / 2).setScale(bgScale);

    // Reserve safe top & bottom margins for HUD + alert toast
    const isCompact = height < 520 || width < 700;
    const topSafe = isCompact ? 68 : 98;
    const bottomSafe = isCompact ? 82 : 108;
    const sideSafe = isCompact ? 16 : 28;

    const availW = Math.max(180, width - sideSafe * 2);
    const availH = Math.max(180, height - topSafe - bottomSafe);
    const n = this.sim.sector.gridSize;
    const cellSize = Math.floor(Math.min(availW, availH) / n);
    const boardPx = cellSize * n;

    this.metrics = {
      originX: Math.floor((width - boardPx) / 2),
      originY: Math.floor(topSafe + (availH - boardPx) / 2),
      cellSize,
      boardPx,
    };

    this.syncSpriteTransforms();
  }

  private rebuildCellSprites(): void {
    for (const row of this.cellSprites) {
      for (const sp of row) {
        sp?.destroy();
      }
    }
    this.cellSprites = [];
    this.cellPopScales = [];

    const n = this.sim.sector.gridSize;
    for (let r = 0; r < n; r++) {
      const spRow: Array<Phaser.GameObjects.Image | null> = [];
      const popRow: number[] = [];
      for (let c = 0; c < n; c++) {
        spRow.push(null);
        popRow.push(1);
      }
      this.cellSprites.push(spRow);
      this.cellPopScales.push(popRow);
    }

    this.syncSpriteTextures();
    this.syncSpriteTransforms();
  }

  private textureForType(type: TileType): string | null {
    switch (type) {
      case 'vessel_node':
        return 'spr_vessel_node';
      case 'hepatocyte':
        return 'spr_hepatocyte';
      case 'nutrient':
        return 'spr_nutrient';
      case 'scar':
        return 'spr_scar';
      case 'necrosis':
        return 'spr_necrosis';
      default:
        return null;
    }
  }

  private syncSpriteTextures(): void {
    const n = this.sim.sector.gridSize;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const cell = this.sim.grid[r][c];
        const texKey = this.textureForType(cell.type);
        const existing = this.cellSprites[r][c];

        if (!texKey) {
          if (existing) {
            existing.destroy();
            this.cellSprites[r][c] = null;
          }
          continue;
        }

        if (!existing) {
          const sp = this.add.image(0, 0, texKey).setOrigin(0.5, 0.5).setDepth(8);
          this.cellSprites[r][c] = sp;
        } else if (existing.texture.key !== texKey) {
          existing.setTexture(texKey);
          existing.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        }
      }
    }
  }

  private cellCenter(row: number, col: number): { x: number; y: number } {
    return {
      x: this.metrics.originX + (col + 0.5) * this.metrics.cellSize,
      y: this.metrics.originY + (row + 0.5) * this.metrics.cellSize,
    };
  }

  private screenToCell(x: number, y: number): { row: number; col: number } | null {
    const col = Math.floor((x - this.metrics.originX) / this.metrics.cellSize);
    const row = Math.floor((y - this.metrics.originY) / this.metrics.cellSize);
    if (!this.sim.inBounds(row, col)) return null;
    return { row, col };
  }

  private syncSpriteTransforms(): void {
    const n = this.sim.sector.gridSize;
    const baseTarget = this.metrics.cellSize * 0.84;

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const sp = this.cellSprites[r]?.[c];
        if (!sp) continue;
        const cell = this.sim.grid[r][c];
        const pos = this.cellCenter(r, c);
        const breathe =
          cell.type === 'necrosis'
            ? 1
            : 1 + Math.sin(this.elapsedSec * 2.8 + cell.phase) * (cell.type === 'vessel_node' ? 0.045 : 0.025);
        const pop = this.cellPopScales[r][c];
        const scale = (baseTarget / 256) * breathe * pop;

        sp.setPosition(pos.x, pos.y).setScale(scale);

        // Unvascularized hepatocytes appear slightly cooler/dimmer until supplied with blood
        if (cell.type === 'hepatocyte' && !cell.vascularized) {
          sp.setAlpha(0.74);
        } else {
          sp.setAlpha(1);
        }
      }
    }
  }

  private bindInput(): void {
    this.input.on('pointermove', (ptr: Phaser.Input.Pointer) => {
      if (!ptr.wasTouch) {
        this.hoverCell = this.screenToCell(ptr.x, ptr.y);
      }
    });

    this.input.on('pointerdown', (ptr: Phaser.Input.Pointer) => {
      this.audio.unlockAndStartBgm();
      if (this.sim.screen !== 'playing') return;
      const hit = this.screenToCell(ptr.x, ptr.y);
      if (hit) {
        this.hoverCell = hit;
        this.tryPlace(hit.row, hit.col);
      }
    });

    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      this.audio.unlockAndStartBgm();
      if (ev.key === '1') this.selectTool('vessel');
      else if (ev.key === '2') this.selectTool('nutrient');
      else if (ev.key === '3') this.selectTool('hepatocyte');
      else if (ev.code === 'Space' && this.sim.screen === 'playing') {
        ev.preventDefault();
        this.triggerStepCycle();
      } else if (ev.key === 'r' || ev.key === 'R') {
        if (this.sim.screen !== 'title') this.startSector(this.sim.sectorIndex);
      } else if (ev.key === 'm' || ev.key === 'M') {
        const muted = this.audio.toggleMute();
        this.hud.setMuteLabel(muted);
      }
    });
  }

  public startSector(sectorIndex: number): void {
    const idx = ((sectorIndex % SECTORS.length) + SECTORS.length) % SECTORS.length;
    this.audio.unlockAndStartBgm();
    this.sim.reset(SECTORS[idx], idx, 'playing');
    this.particles = [];
    this.clearCallouts();
    this.rebuildCellSprites();
    this.layoutAll(this.scale.width, this.scale.height);
    this.hud.sync(this.sim.getSnapshot());
    this.hud.showAlert(`${SECTORS[idx].label}: ${SECTORS[idx].subtitle}`, 'good', 2800);
  }

  public selectTool(tool: ToolType): void {
    this.sim.selectedTool = tool;
    this.hud.sync(this.sim.getSnapshot());
  }

  public tryPlace(row: number, col: number): boolean {
    const events = this.sim.placeTile(row, col, this.sim.selectedTool);
    if (events.length === 0) {
      // Subtle feedback if cannot afford or invalid
      if (this.sim.inBounds(row, col) && this.sim.grid[row][col].type === 'empty') {
        const pos = this.cellCenter(row, col);
        if (this.sim.selectedTool === 'vessel') {
          this.spawnCallout(pos.x, pos.y - 10, 'CONNECT TO VESSEL', '#ff8b94');
        } else {
          this.spawnCallout(pos.x, pos.y - 10, 'NEED TOKENS', '#ffd180');
        }
      }
      return false;
    }

    this.processSimEvents(events);
    return true;
  }

  public triggerStepCycle(): void {
    if (this.sim.screen !== 'playing') return;
    const events = this.sim.stepCycle();
    this.processSimEvents(events);
  }

  public setPaused(p: boolean): void {
    this.paused = p;
  }

  public advanceDeterministic(seconds: number): void {
    const step = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 1e-6) {
      const dt = Math.min(step, remaining);
      this.stepSimulation(dt);
      remaining -= dt;
    }
  }

  private processSimEvents(events: SimEvent[]): void {
    this.syncSpriteTextures();

    let hadWarning = false;
    let hadNecrosis = false;

    for (const ev of events) {
      switch (ev.type) {
        case 'placed': {
          this.audio.playPlace(ev.tool);
          this.cellPopScales[ev.row][ev.col] = 0.35;
          const p = this.cellCenter(ev.row, ev.col);
          const col =
            ev.tool === 'vessel' ? 0xf24c58 : ev.tool === 'nutrient' ? 0xf5b83d : 0xeb6b97;
          this.spawnBurst(p.x, p.y, col, 12);
          navigator.vibrate?.(12);
          break;
        }
        case 'cycle_tick': {
          this.audio.playCycle();
          break;
        }
        case 'divided': {
          this.cellPopScales[ev.toRow][ev.toCol] = 0.25;
          const p = this.cellCenter(ev.toRow, ev.toCol);
          this.spawnBurst(p.x, p.y, 0xff9eb8, 9);
          break;
        }
        case 'scar_spread': {
          this.cellPopScales[ev.row][ev.col] = 0.4;
          const p = this.cellCenter(ev.row, ev.col);
          this.spawnBurst(p.x, p.y, 0x7b5c8a, 10);
          break;
        }
        case 'necrosis': {
          hadNecrosis = true;
          this.cellPopScales[ev.row][ev.col] = 0.45;
          const p = this.cellCenter(ev.row, ev.col);
          this.spawnBurst(p.x, p.y, 0xff1e42, 18);
          this.spawnCallout(p.x, p.y - 8, 'NECROSIS!', '#ff3355');
          this.cameras.main.shake(180, 0.006);
          navigator.vibrate?.(25);
          break;
        }
        case 'scar_cleared': {
          this.audio.playScarClear();
          let cx = 0;
          let cy = 0;
          for (const sc of ev.cells) {
            this.cellPopScales[sc.row][sc.col] = 0.2;
            const p = this.cellCenter(sc.row, sc.col);
            cx += p.x;
            cy += p.y;
            this.spawnBurst(p.x, p.y, 0x4ee0a8, 16);
          }
          for (const dc of ev.dividedCells) {
            this.cellPopScales[dc.row][dc.col] = 0.2;
            const p = this.cellCenter(dc.row, dc.col);
            this.spawnBurst(p.x, p.y, 0xffa8c5, 10);
          }
          cx /= Math.max(1, ev.cells.length);
          cy /= Math.max(1, ev.cells.length);
          this.spawnCallout(cx, cy - 12, `SCAR CLEARED! +${ev.bonusTokens} TOKENS`, '#6ef7c2');
          this.hud.showAlert(
            `SCAR ZONE CLEARED! Rapid cell division triggered (+${ev.bonusTokens} Blood Tokens)`,
            'good',
            2600
          );
          navigator.vibrate?.(20);
          break;
        }
        case 'warned': {
          hadWarning = true;
          break;
        }
        case 'win': {
          this.audio.playWin();
          this.spawnBurst(this.scale.width / 2, this.scale.height / 2, 0x4ee0a8, 36);
          break;
        }
        case 'lose': {
          this.audio.playLose();
          this.cameras.main.shake(260, 0.008);
          break;
        }
      }
    }

    if (hadNecrosis) {
      this.audio.playNecrosis();
      this.hud.showAlert('TISSUE NECROSIS! Critical working cell lost to fibrosis!', 'warn', 2400);
    } else if (hadWarning && this.sim.screen === 'playing') {
      this.audio.playWarning();
      this.hud.showAlert('CRIMSON WARNING: Flashing cells will scar next cycle!', 'warn', 2200);
    }

    this.hud.sync(this.sim.getSnapshot(), this.sim.loseReason);
  }

  private spawnBurst(x: number, y: number, color: number, count: number): void {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 45 + Math.random() * 110;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        radius: 2.5 + Math.random() * 3.5,
        color,
        life: 0,
        maxLife: 0.42 + Math.random() * 0.25,
      });
    }
  }

  private spawnCallout(x: number, y: number, label: string, color: string): void {
    const text = this.add
      .text(x, y, label, {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '15px',
        fontStyle: 'bold',
        color,
        stroke: '#140b18',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(20);

    this.callouts.push({
      text,
      vy: -38,
      life: 0,
      maxLife: 1.25,
    });
  }

  private clearCallouts(): void {
    for (const c of this.callouts) c.text.destroy();
    this.callouts = [];
  }

  private pollGamepad(dt: number): void {
    if (this.sim.screen !== 'playing' || !navigator.getGamepads) return;
    const pads = navigator.getGamepads();
    const gp = pads[0];
    if (!gp) return;

    this.gpCooldown = Math.max(0, this.gpCooldown - dt);
    const n = this.sim.sector.gridSize;
    if (!this.gamepadCursor) {
      this.gamepadCursor = { row: Math.floor(n / 2), col: Math.floor(n / 2) };
    }

    const axX = gp.axes[0] ?? 0;
    const axY = gp.axes[1] ?? 0;
    const up = gp.buttons[12]?.pressed || axY < -0.5;
    const down = gp.buttons[13]?.pressed || axY > 0.5;
    const left = gp.buttons[14]?.pressed || axX < -0.5;
    const right = gp.buttons[15]?.pressed || axX > 0.5;

    if (this.gpCooldown <= 0 && (up || down || left || right)) {
      if (up) this.gamepadCursor.row = (this.gamepadCursor.row - 1 + n) % n;
      if (down) this.gamepadCursor.row = (this.gamepadCursor.row + 1) % n;
      if (left) this.gamepadCursor.col = (this.gamepadCursor.col - 1 + n) % n;
      if (right) this.gamepadCursor.col = (this.gamepadCursor.col + 1) % n;
      this.hoverCell = { ...this.gamepadCursor };
      this.gpCooldown = 0.16;
    }

    const justPressed = (idx: number) => Boolean(gp.buttons[idx]?.pressed && !this.gpPrevButtons[idx]);
    if (justPressed(0) && this.gamepadCursor) {
      this.tryPlace(this.gamepadCursor.row, this.gamepadCursor.col);
    }
    const tools: ToolType[] = ['vessel', 'nutrient', 'hepatocyte'];
    if (justPressed(4)) {
      const cur = tools.indexOf(this.sim.selectedTool);
      this.selectTool(tools[(cur + 2) % 3]);
    }
    if (justPressed(5)) {
      const cur = tools.indexOf(this.sim.selectedTool);
      this.selectTool(tools[(cur + 1) % 3]);
    }
    if (justPressed(2)) {
      this.triggerStepCycle();
    }

    this.gpPrevButtons = gp.buttons.map((b) => b.pressed);
  }

  private stepSimulation(dt: number): void {
    this.elapsedSec += dt;

    if (!this.paused && this.sim.screen === 'playing') {
      const events = this.sim.update(dt);
      if (events.length > 0) {
        this.processSimEvents(events);
      } else {
        this.hud.sync(this.sim.getSnapshot());
      }
    }

    // Animate pop-in scales
    const n = this.sim.sector.gridSize;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (this.cellPopScales[r][c] < 1) {
          this.cellPopScales[r][c] = Math.min(1, this.cellPopScales[r][c] + dt * 4.5);
        }
      }
    }

    // Update particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vx *= 0.94;
      p.vy *= 0.94;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
      }
    }

    // Update floating callouts
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life += dt;
      c.text.y += c.vy * dt;
      c.text.setAlpha(Math.max(0, 1 - c.life / c.maxLife));
      if (c.life >= c.maxLife) {
        c.text.destroy();
        this.callouts.splice(i, 1);
      }
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(0.05, delta / 1000);
    this.pollGamepad(dt);
    this.stepSimulation(dt);
    this.syncSpriteTransforms();
    this.drawBoardGraphics();
  }

  private drawBoardGraphics(): void {
    const { originX, originY, cellSize, boardPx } = this.metrics;
    const n = this.sim.sector.gridSize;
    const pad = Math.max(2, Math.floor(cellSize * 0.055));

    this.boardBgGfx.clear();
    this.auraGfx.clear();
    this.vascularGfx.clear();
    this.overlayGfx.clear();
    this.particleGfx.clear();

    // 1. Layered tissue board frame
    this.boardBgGfx.fillStyle(0x160d1c, 0.86);
    this.boardBgGfx.fillRoundedRect(originX - 10, originY - 10, boardPx + 20, boardPx + 20, 16);
    this.boardBgGfx.lineStyle(2, 0xeb6b97, 0.34);
    this.boardBgGfx.strokeRoundedRect(originX - 10, originY - 10, boardPx + 20, boardPx + 20, 16);

    // 2. Grid cells, vascularization & nutrient auras
    const validSet = new Set<string>();
    if (this.sim.screen === 'playing') {
      for (const vc of this.sim.getValidPlacementCells(this.sim.selectedTool)) {
        validSet.add(`${vc.row},${vc.col}`);
      }
    }

    const pulseSlow = 0.5 + 0.5 * Math.sin(this.elapsedSec * 3.2);
    const pulseFast = 0.5 + 0.5 * Math.sin(this.elapsedSec * 10.5);

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const cell = this.sim.grid[r][c];
        const x = originX + c * cellSize + pad;
        const y = originY + r * cellSize + pad;
        const w = cellSize - pad * 2;
        const rad = Math.max(6, Math.floor(cellSize * 0.16));

        // Base tissue substrate
        let fillCol = 0x24162b;
        let fillAlpha = 0.9;
        if (cell.vascularized) {
          fillCol = 0x351b2a;
          fillAlpha = 0.94;
        }
        if (cell.type === 'scar') {
          fillCol = 0x261d2c;
        } else if (cell.type === 'necrosis') {
          fillCol = 0x130e17;
        }

        this.boardBgGfx.fillStyle(fillCol, fillAlpha);
        this.boardBgGfx.fillRoundedRect(x, y, w, w, rad);

        // Subtle membrane outline
        const borderCol = cell.vascularized ? 0xf24c58 : 0x5c3e68;
        const borderAlpha = cell.vascularized ? 0.32 + pulseSlow * 0.14 : 0.28;
        this.boardBgGfx.lineStyle(1.5, borderCol, borderAlpha);
        this.boardBgGfx.strokeRoundedRect(x, y, w, w, rad);

        // Golden-amber nutrient aura overlay
        if (cell.nourished && cell.type !== 'scar' && cell.type !== 'necrosis') {
          this.auraGfx.fillStyle(0xf5b83d, 0.11 + pulseSlow * 0.06);
          this.auraGfx.fillRoundedRect(x + 1, y + 1, w - 2, w - 2, rad);
          this.auraGfx.lineStyle(1.5, 0xf5b83d, 0.38);
          this.auraGfx.strokeRoundedRect(x + 2, y + 2, w - 4, w - 4, rad - 1);
        }

        // Valid placement highlight for active tool
        if (validSet.has(`${r},${c}`)) {
          const toolCol =
            this.sim.selectedTool === 'vessel'
              ? 0xf24c58
              : this.sim.selectedTool === 'nutrient'
                ? 0xf5b83d
                : 0xeb6b97;
          const isHover = this.hoverCell?.row === r && this.hoverCell?.col === c;
          this.auraGfx.lineStyle(isHover ? 2.5 : 1.5, toolCol, isHover ? 0.95 : 0.34 + pulseSlow * 0.18);
          this.auraGfx.strokeRoundedRect(x + 2, y + 2, w - 4, w - 4, rad - 1);
          if (isHover) {
            this.auraGfx.fillStyle(toolCol, 0.18);
            this.auraGfx.fillRoundedRect(x + 2, y + 2, w - 4, w - 4, rad - 1);
          }
        }
      }
    }

    // 3. Pulsing Vascular Supply Grid (connecting vessel_node & vessel tiles)
    const pipeW = Math.max(6, cellSize * 0.16);
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const cell = this.sim.grid[r][c];
        if (cell.type !== 'vessel' && cell.type !== 'vessel_node') continue;

        const p1 = this.cellCenter(r, c);
        const connected = cell.vesselConnected;
        const pipeCol = connected ? 0xf24c58 : 0x6e4a52;
        const glowCol = connected ? 0xff8a80 : 0x8b6b73;

        // Draw right & down connections to avoid duplicates
        const neighbors: Array<[number, number]> = [
          [r, c + 1],
          [r + 1, c],
        ];
        for (const [nr, nc] of neighbors) {
          if (!this.sim.inBounds(nr, nc)) continue;
          const nb = this.sim.grid[nr][nc];
          if (nb.type !== 'vessel' && nb.type !== 'vessel_node') continue;

          const p2 = this.cellCenter(nr, nc);
          // Outer vascular glow
          this.vascularGfx.lineStyle(pipeW + 6, pipeCol, connected ? 0.25 + pulseSlow * 0.15 : 0.1);
          this.vascularGfx.lineBetween(p1.x, p1.y, p2.x, p2.y);

          // Main vessel wall
          this.vascularGfx.lineStyle(pipeW, pipeCol, 0.95);
          this.vascularGfx.lineBetween(p1.x, p1.y, p2.x, p2.y);

          // Inner luminous core
          this.vascularGfx.lineStyle(Math.max(2, pipeW * 0.35), glowCol, connected ? 0.72 : 0.25);
          this.vascularGfx.lineBetween(p1.x, p1.y, p2.x, p2.y);

          // Traveling arterial pulse bead
          if (connected) {
            const t = (this.elapsedSec * 0.9 + (r + c) * 0.23) % 1;
            const bx = p1.x + (p2.x - p1.x) * t;
            const by = p1.y + (p2.y - p1.y) * t;
            this.vascularGfx.fillStyle(0xffd0cc, 0.9);
            this.vascularGfx.fillCircle(bx, by, Math.max(2.5, pipeW * 0.34));
          }
        }

        // Draw placed Blood Vessel hub junction
        if (cell.type === 'vessel') {
          const pop = this.cellPopScales[r][c];
          const hubR = cellSize * 0.22 * pop;
          this.vascularGfx.fillStyle(pipeCol, 0.32 + pulseSlow * 0.16);
          this.vascularGfx.fillCircle(p1.x, p1.y, hubR * 1.45);
          this.vascularGfx.fillStyle(pipeCol, 1);
          this.vascularGfx.fillCircle(p1.x, p1.y, hubR);
          this.vascularGfx.lineStyle(2, 0xffb3ad, 0.9);
          this.vascularGfx.strokeCircle(p1.x, p1.y, hubR * 0.65);
        }
      }
    }

    // 4. Overlay indicators: Division charge pips, Scar containment glow, SHARP CRIMSON WARNING PULSE
    const zones = this.sim.getScarZones();
    for (const z of zones) {
      if (z.containmentRatio >= 0.5 && z.healthyNeighbors >= 1) {
        // Highlight scar zone that is close to being surrounded & cleared!
        for (const sc of z.cells) {
          const x = originX + sc.col * cellSize + pad;
          const y = originY + sc.row * cellSize + pad;
          const w = cellSize - pad * 2;
          const rad = Math.max(6, Math.floor(cellSize * 0.16));
          this.overlayGfx.lineStyle(2, 0x4ee0a8, 0.35 + z.containmentRatio * 0.45);
          this.overlayGfx.strokeRoundedRect(x + 2, y + 2, w - 4, w - 4, rad - 1);
        }
      }
    }

    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        const cell = this.sim.grid[r][c];
        const x = originX + c * cellSize + pad;
        const y = originY + r * cellSize + pad;
        const w = cellSize - pad * 2;
        const rad = Math.max(6, Math.floor(cellSize * 0.16));

        // Hepatocyte divider pip indicator
        if (cell.type === 'hepatocyte' && cell.isDivider) {
          const pipY = y + w - 7;
          const pipX = x + w / 2;
          this.overlayGfx.fillStyle(cell.vascularized ? 0xffe082 : 0x997c8c, 0.95);
          this.overlayGfx.fillCircle(pipX - 5, pipY, 3);
          this.overlayGfx.fillStyle(cell.divisionCharge >= 1 ? 0x4ee0a8 : 0x5c3e55, 0.95);
          this.overlayGfx.fillCircle(pipX + 5, pipY, 3);
        }

        // Mild pressure hint (pressure > 0 but not yet warned)
        if (!cell.warned && cell.scarPressure > 0 && cell.type !== 'scar' && cell.type !== 'necrosis') {
          this.overlayGfx.lineStyle(2, 0xc94162, 0.48);
          this.overlayGfx.strokeRoundedRect(x + 1, y + 1, w - 2, w - 2, rad);
        }

        // SHARP CRIMSON WARNING PULSE (about to convert to scar/necrosis!)
        if (cell.warned) {
          const flashAlpha = 0.32 + pulseFast * 0.65;
          this.overlayGfx.fillStyle(0xff1438, 0.14 + pulseFast * 0.24);
          this.overlayGfx.fillRoundedRect(x, y, w, w, rad);
          this.overlayGfx.lineStyle(3.5, 0xff1a3c, flashAlpha);
          this.overlayGfx.strokeRoundedRect(x, y, w, w, rad);

          // Crisp crimson corner hazard chevron/dot
          const badgeR = Math.max(5, cellSize * 0.11);
          const bx = x + w - badgeR - 3;
          const by = y + badgeR + 3;
          this.overlayGfx.fillStyle(0xff1a3c, 0.95);
          this.overlayGfx.fillCircle(bx, by, badgeR);
          this.overlayGfx.fillStyle(0xffffff, 0.95);
          this.overlayGfx.fillRect(bx - 1.2, by - badgeR * 0.55, 2.4, badgeR * 0.68);
          this.overlayGfx.fillCircle(bx, by + badgeR * 0.42, 1.3);
        }
      }
    }

    // 5. Particles
    for (const p of this.particles) {
      const a = Math.max(0, 1 - p.life / p.maxLife);
      this.particleGfx.fillStyle(p.color, a);
      this.particleGfx.fillCircle(p.x, p.y, p.radius * (0.4 + 0.6 * a));
    }
  }
}
