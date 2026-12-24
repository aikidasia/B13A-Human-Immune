import Phaser from 'phaser';
import {
  BOSS_SIPHON_RANGE_HEX,
  GRID_COLS,
  GRID_ROWS,
  NODE_CONFIGS,
  OVERLOAD_MAX_CHARGE,
  OVERLOAD_PASSIVE_PER_SEC,
  OVERLOAD_POP_CHARGE,
  OVERLOAD_SIPHON_CHARGE,
  PASSIVE_TRICKLE_PER_SEC,
  PATHOGEN_CONFIGS,
  STARTING_LIVES,
  STARTING_PLASMA,
  WAVES,
  WIRE_MAX_HEX_DIST,
} from '../config';
import {
  BoardLayout,
  computeBoardLayout,
  getPointyHexPoints,
  hexDistance,
  hexToWorld,
  isBuildableSocket,
  isLaneCell,
  LANE_HEX_PATHS,
  worldToNearestHex,
} from '../hexGrid';
import { playSfx, preloadAudio, unlockAndStartBgm } from '../audio';
import { getSavedRecords, hydrateSave, recordRunStats } from '../storage';
import {
  BoltEffect,
  CircuitNode,
  FloatingCallout,
  GameStateSnapshot,
  HexCoord,
  NodeType,
  Pathogen,
  PathogenType,
  PopBurst,
  ScreenState,
  ToolType,
} from '../types';
import { GameUI } from '../ui';

interface AmbientCell {
  xNorm: number;
  yNorm: number;
  vx: number;
  radius: number;
  alpha: number;
  phase: number;
}

export class GameScene extends Phaser.Scene {
  private ui!: GameUI;
  private layout!: BoardLayout;

  // Graphics & Display layers
  private bgImage!: Phaser.GameObjects.Image;
  private ambientGfx!: Phaser.GameObjects.Graphics;
  private laneGfx!: Phaser.GameObjects.Graphics;
  private gridGfx!: Phaser.GameObjects.Graphics;
  private conduitGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;

  // Game state
  private screen: ScreenState = 'title';
  private paused = false;
  private plasma = STARTING_PLASMA;
  private lives = STARTING_LIVES;
  private score = 0;
  private poppedCount = 0;
  private overloadCharge = 35;
  private selectedTool: ToolType = 'c3b';
  private simTime = 0;

  // Wave progression
  private currentWaveIndex = 0;
  private waveElapsed = 0;
  private spawnedIndices: Set<number> = new Set();
  private waveIntermission = 0;

  // Entities
  private nextId = 1;
  private nodes: CircuitNode[] = [];
  private pathogens: Pathogen[] = [];
  private bolts: BoltEffect[] = [];
  private bursts: PopBurst[] = [];
  private callouts: FloatingCallout[] = [];
  private ambientCells: AmbientCell[] = [];

  // Input interaction state
  private hoveredHex: HexCoord | null = null;
  private dragSourceNode: CircuitNode | null = null;
  private pointerWorld: { x: number; y: number } = { x: 0, y: 0 };

  // Bound resize listener reference for clean shutdown
  private onResizeBound!: (gameSize: Phaser.Structs.Size) => void;
  private onKeyDownBound!: (e: KeyboardEvent) => void;

  constructor() {
    super({ key: 'GameScene' });
  }

  preload(): void {
    this.load.image('plasma_bg', 'assets/backgrounds/plasma_bg.png');
    this.load.image('bacterium_coccus', 'assets/sprites/bacterium_coccus.png');
    this.load.image('bacterium_runner', 'assets/sprites/bacterium_runner.png');
    this.load.image('bacterium_armored', 'assets/sprites/bacterium_armored.png');
    this.load.image('boss_leviathan', 'assets/sprites/boss_leviathan.png');
    this.load.image('node_c3b', 'assets/sprites/node_c3b.png');
    this.load.image('node_mac', 'assets/sprites/node_mac.png');
    this.load.image('node_snare', 'assets/sprites/node_snare.png');
  }

  create(): void {
    // Reset per-run collections cleanly (Phaser reuses Scene instances)
    this.nodes = [];
    this.pathogens = [];
    this.bolts = [];
    this.bursts = [];
    this.callouts = [];
    this.spawnedIndices.clear();
    this.dragSourceNode = null;
    this.hoveredHex = null;

    this.layout = computeBoardLayout(this.scale.width, this.scale.height);

    // Layered visual stack
    this.bgImage = this.add.image(this.scale.width * 0.5, this.scale.height * 0.5, 'plasma_bg').setDepth(0);
    this.ambientGfx = this.add.graphics().setDepth(1);
    this.laneGfx = this.add.graphics().setDepth(2);
    this.gridGfx = this.add.graphics().setDepth(3);
    this.conduitGfx = this.add.graphics().setDepth(4);
    // Nodes sprites at depth 5, Pathogens at depth 6
    this.fxGfx = this.add.graphics().setDepth(7);
    this.overlayGfx = this.add.graphics().setDepth(8);

    this.initAmbientCells();
    this.applyResponsiveLayout();

    // Initialize DOM UI
    this.ui = new GameUI({
      onStart: () => this.startGame(),
      onRestart: () => this.startGame(),
      onSelectTool: (tool) => this.selectTool(tool),
      onTriggerOverload: () => {
        this.triggerOverload();
      },
      onTogglePause: () => this.togglePause(),
    });

    // Hydrate saved records & preload audio
    hydrateSave().catch(() => {});
    preloadAudio().catch(() => {});

    // Input listeners
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.pointerWorld.x = pointer.x;
      this.pointerWorld.y = pointer.y;
      this.hoveredHex = worldToNearestHex(pointer.x, pointer.y, this.layout);
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (this.screen !== 'playing' || this.paused) return;
      unlockAndStartBgm();
      this.pointerWorld.x = pointer.x;
      this.pointerWorld.y = pointer.y;
      const hex = worldToNearestHex(pointer.x, pointer.y, this.layout);
      this.hoveredHex = hex;
      if (!hex) return;

      const existing = this.getNodeAt(hex.col, hex.row);
      if (existing) {
        if (this.selectedTool === 'flip') {
          this.toggleNodeFlip(existing);
        } else {
          // Begin potential conduit wire drag; if released on same node, flip it if near boss
          this.dragSourceNode = existing;
        }
        return;
      }

      if (this.selectedTool !== 'flip' && isBuildableSocket(hex.col, hex.row)) {
        this.placeNodeAt(hex.col, hex.row, this.selectedTool);
      }
    });

    this.input.on('pointerup', (pointer: Phaser.Input.Pointer) => {
      if (!this.dragSourceNode) return;
      const src = this.dragSourceNode;
      this.dragSourceNode = null;
      if (this.screen !== 'playing' || this.paused) return;

      const hex = worldToNearestHex(pointer.x, pointer.y, this.layout);
      if (!hex) return;

      const dst = this.getNodeAt(hex.col, hex.row);
      if (dst && dst.id !== src.id) {
        this.wireNodes(src, dst);
      } else if (dst && dst.id === src.id) {
        // Quick tap on an existing node flips its polarity!
        this.toggleNodeFlip(src);
      }
    });

    // Keyboard shortcuts
    this.onKeyDownBound = (e: KeyboardEvent) => {
      if (this.screen === 'title' && (e.code === 'Space' || e.code === 'Enter')) {
        e.preventDefault();
        this.startGame();
        return;
      }
      if (this.screen !== 'playing') return;
      if (e.key === '1') this.selectTool('c3b');
      else if (e.key === '2') this.selectTool('mac');
      else if (e.key === '3') this.selectTool('snare');
      else if (e.key === 'f' || e.key === 'F') {
        const flipped = this.flipNodesNearBoss();
        if (flipped === 0) {
          this.selectTool('flip');
        }
      } else if (e.code === 'Space') {
        e.preventDefault();
        this.triggerOverload();
      } else if (e.key === 'p' || e.key === 'P' || e.code === 'Escape') {
        this.togglePause();
      }
    };
    window.addEventListener('keydown', this.onKeyDownBound);

    // Resize handling
    this.onResizeBound = () => {
      this.applyResponsiveLayout();
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once('shutdown', () => {
      this.scale.off('resize', this.onResizeBound);
      window.removeEventListener('keydown', this.onKeyDownBound);
    });

    // Setup attractive live demo circuit on the title screen
    this.setupTitleDemo();
    this.ui.setScreen('title');
    this.registerWindowHandle();
  }

  private initAmbientCells(): void {
    this.ambientCells = [];
    for (let i = 0; i < 24; i++) {
      this.ambientCells.push({
        xNorm: Math.random(),
        yNorm: Math.random(),
        vx: 0.012 + Math.random() * 0.022,
        radius: 3 + Math.random() * 6,
        alpha: 0.08 + Math.random() * 0.14,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  private setupTitleDemo(): void {
    this.clearEntities();
    this.screen = 'title';
    // Place an attractive starter demonstration circuit on the live background
    this.spawnNodeInternal(3, 2, 'c3b', true);
    this.spawnNodeInternal(4, 2, 'mac', true);
    this.spawnNodeInternal(5, 4, 'c3b', true);
    this.spawnNodeInternal(6, 4, 'mac', true);
    this.spawnNodeInternal(4, 4, 'snare', true);
    if (this.nodes.length >= 2) {
      this.nodes[0].manualLinks.push(this.nodes[1].id);
    }
    if (this.nodes.length >= 4) {
      this.nodes[2].manualLinks.push(this.nodes[3].id);
    }
    this.refreshAutoLinks();
  }

  public startGame(): void {
    unlockAndStartBgm();
    this.clearEntities();

    this.screen = 'playing';
    this.paused = false;
    this.plasma = STARTING_PLASMA;
    this.lives = STARTING_LIVES;
    this.score = 0;
    this.poppedCount = 0;
    this.overloadCharge = 45;
    this.selectedTool = 'c3b';
    this.currentWaveIndex = 0;
    this.waveElapsed = 0;
    this.waveIntermission = 0;
    this.spawnedIndices.clear();

    // Starter pre-wired pair on central artery so the player immediately sees C3b -> MAC synergy!
    const n1 = this.spawnNodeInternal(2, 2, 'c3b', true);
    const n2 = this.spawnNodeInternal(3, 2, 'mac', true);
    if (n1 && n2) {
      n1.manualLinks.push(n2.id);
    }
    this.refreshAutoLinks();

    this.ui.setScreen('playing');
    const w = WAVES[0];
    this.ui.showToast(`WAVE 1: ${w.name.toUpperCase()} — ${w.subtitle}`, 3600);
    this.syncHud();
    this.syncWindowState();
  }

  private clearEntities(): void {
    for (const n of this.nodes) {
      n.sprite?.destroy();
    }
    for (const p of this.pathogens) {
      p.sprite?.destroy();
    }
    for (const c of this.callouts) {
      c.obj?.destroy();
    }
    this.nodes = [];
    this.pathogens = [];
    this.bolts = [];
    this.bursts = [];
    this.callouts = [];
    this.dragSourceNode = null;
  }

  private applyResponsiveLayout(): void {
    const w = this.scale.width;
    const h = this.scale.height;
    this.layout = computeBoardLayout(w, h);

    // Cover-scale background image
    if (this.bgImage) {
      this.bgImage.setPosition(w * 0.5, h * 0.5);
      const scaleX = w / this.bgImage.width;
      const scaleY = h / this.bgImage.height;
      this.bgImage.setScale(Math.max(scaleX, scaleY));
    }

    // Reposition existing nodes
    for (const node of this.nodes) {
      const pos = hexToWorld(node.col, node.row, this.layout);
      node.x = pos.x;
      node.y = pos.y;
      if (node.sprite) {
        node.sprite.setPosition(node.x, node.y);
        node.sprite.setDisplaySize(this.layout.hexSize * 1.82, this.layout.hexSize * 1.82);
      }
    }

    // Reposition existing pathogens
    for (const p of this.pathogens) {
      const pos = this.evaluateLanePosition(p.laneIndex, p.pathT);
      p.x = pos.x;
      p.y = pos.y;
      p.angle = pos.angle;
      p.radius = this.layout.hexSize * PATHOGEN_CONFIGS[p.type].radiusScale;
      if (p.sprite) {
        p.sprite.setPosition(p.x, p.y);
        const s = (this.layout.hexSize / 46) * PATHOGEN_CONFIGS[p.type].displayScale;
        p.sprite.setScale(s);
      }
    }
  }

  public selectTool(tool: ToolType): void {
    this.selectedTool = tool;
    this.syncHud();
  }

  public togglePause(): void {
    if (this.screen !== 'playing') return;
    this.paused = !this.paused;
    this.syncHud();
    this.syncWindowState();
  }

  public placeNodeAt(col: number, row: number, type: NodeType = 'c3b'): boolean {
    if (this.screen !== 'playing') return false;
    if (!isBuildableSocket(col, row)) return false;
    if (this.getNodeAt(col, row)) return false;

    const cfg = NODE_CONFIGS[type];
    if (this.plasma < cfg.cost) {
      this.ui.showToast(`Need ${cfg.cost} Plasma C3 to build ${cfg.label}`, 1600);
      return false;
    }

    this.plasma -= cfg.cost;
    const node = this.spawnNodeInternal(col, row, type, false);
    if (!node) return false;

    playSfx('place', { volume: 0.75 });
    this.bursts.push({
      x: node.x,
      y: node.y,
      color: cfg.color,
      radius: this.layout.hexSize * 0.35,
      maxRadius: this.layout.hexSize * 1.35,
      life: 0.32,
      maxLife: 0.32,
      isHex: true,
    });
    this.refreshAutoLinks();
    this.syncHud();
    this.syncWindowState();
    return true;
  }

  private spawnNodeInternal(
    col: number,
    row: number,
    type: NodeType,
    silent: boolean
  ): CircuitNode | null {
    const pos = hexToWorld(col, row, this.layout);
    const cfg = NODE_CONFIGS[type];
    const sprite = this.add
      .image(pos.x, pos.y, cfg.texture)
      .setDepth(5)
      .setDisplaySize(this.layout.hexSize * 1.82, this.layout.hexSize * 1.82);

    const node: CircuitNode = {
      id: this.nextId++,
      col,
      row,
      x: pos.x,
      y: pos.y,
      type,
      cooldown: silent ? 0 : 0.25,
      maxCooldown: cfg.cooldown,
      flipped: false,
      siphonTimer: 0,
      links: [],
      manualLinks: [],
      pulseGlow: 1.0,
      sprite,
    };
    this.nodes.push(node);
    return node;
  }

  private wireNodes(src: CircuitNode, dst: CircuitNode): void {
    const dist = hexDistance({ col: src.col, row: src.row }, { col: dst.col, row: dst.row });
    if (dist > WIRE_MAX_HEX_DIST) {
      this.ui.showToast('Conduit link range is up to 2 hexes', 1600);
      return;
    }
    if (!src.manualLinks.includes(dst.id)) {
      if (src.manualLinks.length >= 2) {
        src.manualLinks.shift();
      }
      src.manualLinks.push(dst.id);
      src.pulseGlow = 1;
      dst.pulseGlow = 1;
      playSfx('wire', { volume: 0.8 });
      this.addFloatingText(
        (src.x + dst.x) * 0.5,
        (src.y + dst.y) * 0.5 - 8,
        'CONDUIT +35%',
        '#4ef2ff'
      );
      this.refreshAutoLinks();
    }
  }

  private refreshAutoLinks(): void {
    for (const a of this.nodes) {
      const linkSet = new Set<number>(a.manualLinks);
      for (const b of this.nodes) {
        if (a.id === b.id) continue;
        if (hexDistance({ col: a.col, row: a.row }, { col: b.col, row: b.row }) === 1) {
          linkSet.add(b.id);
        }
      }
      a.links = Array.from(linkSet);
    }
  }

  private toggleNodeFlip(node: CircuitNode): void {
    node.flipped = !node.flipped;
    node.pulseGlow = 1.0;
    playSfx('flip', { volume: 0.8 });
    this.bursts.push({
      x: node.x,
      y: node.y,
      color: node.flipped ? 0xff4d79 : NODE_CONFIGS[node.type].color,
      radius: this.layout.hexSize * 0.4,
      maxRadius: this.layout.hexSize * 1.45,
      life: 0.35,
      maxLife: 0.35,
      isHex: true,
    });
    this.addFloatingText(
      node.x,
      node.y - 18,
      node.flipped ? 'SIPHON MODE' : 'CASCADE MODE',
      node.flipped ? '#ffbf47' : '#4ef2ff'
    );
    this.syncHud();
    this.syncWindowState();
  }

  public flipNodesNearBoss(): number {
    const boss = this.getActiveBoss();
    if (!boss) return 0;
    const maxDistPx = BOSS_SIPHON_RANGE_HEX * this.layout.hexSize * 1.73;
    let count = 0;
    for (const n of this.nodes) {
      const d = Math.hypot(n.x - boss.x, n.y - boss.y);
      if (d <= maxDistPx && !n.flipped) {
        n.flipped = true;
        n.pulseGlow = 1;
        count++;
      }
    }
    if (count > 0) {
      playSfx('flip', { volume: 0.85 });
      this.ui.showToast(`Flipped ${count} node${count > 1 ? 's' : ''} to Siphon Boss!`, 2000);
      this.syncHud();
    }
    return count;
  }

  public triggerOverload(): boolean {
    if (this.screen !== 'playing' || this.paused) return false;
    if (this.overloadCharge < OVERLOAD_MAX_CHARGE) return false;

    this.overloadCharge = 0;
    playSfx('overload', { volume: 0.9 });
    this.cameras.main.shake(220, 0.008);

    // Center shockwave on densest pathogen cluster or board center
    let cx = this.scale.width * 0.5;
    let cy = this.scale.height * 0.5;
    if (this.pathogens.length > 0) {
      let bestP = this.pathogens[0];
      let bestCount = -1;
      const rad = this.layout.hexSize * 4.5;
      for (const p of this.pathogens) {
        let cnt = 0;
        for (const q of this.pathogens) {
          if (Math.hypot(p.x - q.x, p.y - q.y) <= rad) cnt++;
        }
        if (cnt > bestCount) {
          bestCount = cnt;
          bestP = p;
        }
      }
      cx = bestP.x;
      cy = bestP.y;
    }

    const blastRadius = this.layout.hexSize * 5.2;
    this.bursts.push({
      x: cx,
      y: cy,
      color: 0x4ef2ff,
      radius: this.layout.hexSize * 0.5,
      maxRadius: blastRadius,
      life: 0.65,
      maxLife: 0.65,
      isHex: true,
    });
    this.bursts.push({
      x: cx,
      y: cy,
      color: 0xffbf47,
      radius: this.layout.hexSize * 0.3,
      maxRadius: blastRadius * 0.78,
      life: 0.52,
      maxLife: 0.52,
      isHex: true,
    });

    const targets = [...this.pathogens];
    let hitCount = 0;
    for (const p of targets) {
      const dist = Math.hypot(p.x - cx, p.y - cy);
      if (dist <= blastRadius) {
        hitCount++;
        p.opsonizedTimer = Math.max(p.opsonizedTimer, 6.5);
        p.c3bStacks = Math.min(3, p.c3bStacks + 2);
        const dmg = p.isBoss ? 145 : 75;
        this.damagePathogen(p, dmg, true);
      }
    }

    this.addFloatingText(cx, cy - 24, `OVERLOAD PULSE! (${hitCount})`, '#4ef2ff');
    this.syncHud();
    this.syncWindowState();
    return true;
  }

  private getNodeAt(col: number, row: number): CircuitNode | undefined {
    return this.nodes.find((n) => n.col === col && n.row === row);
  }

  private getActiveBoss(): Pathogen | undefined {
    return this.pathogens.find((p) => p.isBoss && p.hp > 0);
  }

  private evaluateLanePosition(
    laneIndex: number,
    pathT: number
  ): { x: number; y: number; angle: number } {
    const lane = LANE_HEX_PATHS[laneIndex] ?? LANE_HEX_PATHS[1];
    const maxIdx = lane.length - 1;
    const clamped = Math.max(0, Math.min(maxIdx, pathT));
    const i0 = Math.min(maxIdx - 1, Math.floor(clamped));
    const i1 = i0 + 1;
    const frac = clamped - i0;

    const p0 = hexToWorld(lane[i0].col, lane[i0].row, this.layout);
    const p1 = hexToWorld(lane[i1].col, lane[i1].row, this.layout);

    // Smooth entry from slightly off-left and exit slightly off-right
    const x = Phaser.Math.Linear(p0.x, p1.x, frac);
    const y = Phaser.Math.Linear(p0.y, p1.y, frac);
    const angle = Math.atan2(p1.y - p0.y, p1.x - p0.x);
    return { x, y, angle };
  }

  private spawnPathogen(type: PathogenType, laneIndex: number): void {
    const cfg = PATHOGEN_CONFIGS[type];
    const start = this.evaluateLanePosition(laneIndex, 0);
    const scale = (this.layout.hexSize / 46) * cfg.displayScale;
    const sprite = this.add.image(start.x, start.y, cfg.texture).setDepth(6).setScale(scale);

    const p: Pathogen = {
      id: this.nextId++,
      type,
      isBoss: cfg.isBoss,
      laneIndex,
      pathT: 0,
      x: start.x,
      y: start.y,
      angle: start.angle,
      hp: cfg.hp,
      maxHp: cfg.hp,
      baseSpeed: cfg.speed,
      radius: this.layout.hexSize * cfg.radiusScale,
      reward: cfg.reward,
      scoreValue: cfg.score,
      damageToTissue: cfg.tissueDamage,
      opsonizedTimer: 0,
      c3bStacks: 0,
      snaredTimer: 0,
      snaredByNodeId: null,
      macSegments: 0,
      macSnapFlash: 0,
      siphonFlash: 0,
      hitFlash: 0,
      wobblePhase: Math.random() * Math.PI * 2,
      sprite,
    };
    this.pathogens.push(p);

    if (cfg.isBoss) {
      playSfx('breach', { volume: 0.75, rate: 0.75 });
      this.ui.showToast(`BOSS ALERT: ${cfg.label} — Tap nearby nodes to FLIP & SIPHON!`, 4200);
    }
  }

  update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.stepSimulation(dt);
    this.renderFrame();
  }

  public stepSimulation(dt: number): void {
    this.simTime += dt;

    // Ambient cells always drift smoothly
    for (const c of this.ambientCells) {
      c.xNorm += c.vx * dt;
      if (c.xNorm > 1.08) {
        c.xNorm = -0.08;
        c.yNorm = Math.random();
      }
    }

    if (this.screen !== 'playing' || this.paused) {
      return;
    }

    // Passive Plasma C3 trickle & Overload charge
    this.plasma += PASSIVE_TRICKLE_PER_SEC * dt;
    this.overloadCharge = Math.min(
      OVERLOAD_MAX_CHARGE,
      this.overloadCharge + OVERLOAD_PASSIVE_PER_SEC * dt
    );

    // Wave spawning & progression
    this.updateWaves(dt);

    // Update circuit nodes
    this.updateNodes(dt);

    // Update pathogens
    this.updatePathogens(dt);

    // Update visual effects
    this.updateEffects(dt);

    this.syncHud();
    this.syncWindowState();
  }

  private updateWaves(dt: number): void {
    const waveDef = WAVES[this.currentWaveIndex];
    if (!waveDef) return;

    if (this.waveIntermission > 0) {
      this.waveIntermission -= dt;
      if (this.waveIntermission <= 0) {
        this.currentWaveIndex++;
        if (this.currentWaveIndex >= WAVES.length) {
          this.handleVictory();
          return;
        }
        this.waveElapsed = 0;
        this.spawnedIndices.clear();
        const nextWave = WAVES[this.currentWaveIndex];
        this.ui.showToast(
          `WAVE ${nextWave.wave}: ${nextWave.name.toUpperCase()} — ${nextWave.subtitle}`,
          3800
        );
      }
      return;
    }

    this.waveElapsed += dt;
    for (let i = 0; i < waveDef.spawns.length; i++) {
      if (this.spawnedIndices.has(i)) continue;
      const s = waveDef.spawns[i];
      if (this.waveElapsed >= s.delay) {
        this.spawnedIndices.add(i);
        this.spawnPathogen(s.type, s.lane);
      }
    }

    // Check if wave cleared
    if (this.spawnedIndices.size === waveDef.spawns.length && this.pathogens.length === 0) {
      if (this.currentWaveIndex === WAVES.length - 1) {
        this.handleVictory();
      } else {
        this.plasma += 30;
        this.score += 250 * (this.currentWaveIndex + 1);
        playSfx('victory', { volume: 0.7 });
        this.ui.showToast(`Wave ${waveDef.wave} Cleared! +30 Plasma C3`, 2200);
        this.waveIntermission = 2.4;
      }
    }
  }

  private updateNodes(dt: number): void {
    const boss = this.getActiveBoss();
    const bossSiphonPx = BOSS_SIPHON_RANGE_HEX * this.layout.hexSize * 1.73;

    for (const node of this.nodes) {
      node.pulseGlow = Math.max(0, node.pulseGlow - dt * 1.8);

      // Visual state for flipped vs normal
      if (node.sprite) {
        if (node.flipped) {
          node.sprite.setTint(0xff8fa3);
          node.sprite.rotation = Math.sin(this.simTime * 4 + node.id) * 0.14;
        } else {
          node.sprite.clearTint();
          node.sprite.rotation = 0;
        }
      }

      // Flipped Siphon/Feeder Mode: feeds on nearby invasive boss & converts to Plasma C3
      if (node.flipped) {
        node.siphonTimer -= dt;
        if (boss && Math.hypot(node.x - boss.x, node.y - boss.y) <= bossSiphonPx) {
          if (node.siphonTimer <= 0) {
            node.siphonTimer = 0.65;
            node.pulseGlow = 1;
            const gained = 7;
            this.plasma += gained;
            this.overloadCharge = Math.min(
              OVERLOAD_MAX_CHARGE,
              this.overloadCharge + OVERLOAD_SIPHON_CHARGE
            );
            boss.siphonFlash = 0.25;
            this.damagePathogen(boss, 18, false);
            this.bolts.push({
              x1: boss.x,
              y1: boss.y,
              x2: node.x,
              y2: node.y,
              color: 0xffbf47,
              life: 0.28,
              maxLife: 0.28,
              width: 3.5,
            });
            playSfx('siphon', { volume: 0.55, jitter: 0.12 });
            this.addFloatingText(node.x, node.y - 16, `+${gained} C3`, '#ffbf47');
          }
        }
        continue;
      }

      // Normal molecular defense mode
      const hasConduitBoost = node.manualLinks.length > 0 || this.hasIncomingManualLink(node.id);
      const speedMult = hasConduitBoost ? 1.35 : 1.0;
      node.cooldown -= dt * speedMult;
      if (node.cooldown > 0) continue;

      const cfg = NODE_CONFIGS[node.type];
      const rangePx = cfg.rangeHex * this.layout.hexSize * 1.73;

      if (node.type === 'c3b') {
        // Prioritize untagged or furthest-along pathogen in range
        const target = this.pickTarget(node, rangePx, (a, b) => {
          const aUntagged = a.opsonizedTimer <= 0.5 ? 1 : 0;
          const bUntagged = b.opsonizedTimer <= 0.5 ? 1 : 0;
          if (aUntagged !== bUntagged) return bUntagged - aUntagged;
          return b.pathT - a.pathT;
        });
        if (target) {
          this.fireC3bCascade(node, target, hasConduitBoost);
          node.cooldown = cfg.cooldown;
          node.pulseGlow = 1;
        }
      } else if (node.type === 'mac') {
        // Prioritize C3b-tagged pathogens (especially closest to popping!)
        const target = this.pickTarget(node, rangePx, (a, b) => {
          const aTag = a.opsonizedTimer > 0 ? 1 : 0;
          const bTag = b.opsonizedTimer > 0 ? 1 : 0;
          if (aTag !== bTag) return bTag - aTag;
          if (a.macSegments !== b.macSegments) return b.macSegments - a.macSegments;
          return b.pathT - a.pathT;
        });
        if (target) {
          this.fireMacRingSnap(node, target, hasConduitBoost);
          node.cooldown = cfg.cooldown;
          node.pulseGlow = 1;
        }
      } else if (node.type === 'snare') {
        // Latch onto fast or unsnared pathogens in range (up to 2)
        const inRange = this.pathogens
          .filter((p) => p.hp > 0 && Math.hypot(p.x - node.x, p.y - node.y) <= rangePx)
          .sort((a, b) => b.baseSpeed - a.baseSpeed || b.pathT - a.pathT);

        const maxTethers = hasConduitBoost ? 3 : 2;
        let latched = 0;
        for (const p of inRange) {
          if (latched >= maxTethers) break;
          p.snaredTimer = Math.max(p.snaredTimer, 1.35);
          p.snaredByNodeId = node.id;
          this.bolts.push({
            x1: node.x,
            y1: node.y,
            x2: p.x,
            y2: p.y,
            color: 0x42f59b,
            life: 0.36,
            maxLife: 0.36,
            width: 2.6,
          });
          latched++;
        }
        if (latched > 0) {
          playSfx('snare', { volume: 0.45, jitter: 0.12 });
          node.cooldown = cfg.cooldown;
          node.pulseGlow = 0.85;
        }
      }
    }
  }

  private hasIncomingManualLink(nodeId: number): boolean {
    return this.nodes.some((n) => n.manualLinks.includes(nodeId));
  }

  private pickTarget(
    node: CircuitNode,
    rangePx: number,
    comparator: (a: Pathogen, b: Pathogen) => number
  ): Pathogen | null {
    const candidates = this.pathogens.filter(
      (p) => p.hp > 0 && Math.hypot(p.x - node.x, p.y - node.y) <= rangePx
    );
    if (candidates.length === 0) return null;
    candidates.sort(comparator);
    return candidates[0];
  }

  private fireC3bCascade(node: CircuitNode, firstTarget: Pathogen, boosted: boolean): void {
    // Count connected C3b neighbors for self-amplifying cascade bounces!
    const linkedC3bCount = node.links.filter((id) => {
      const n = this.nodes.find((x) => x.id === id);
      return n && n.type === 'c3b' && !n.flipped;
    }).length;

    const maxBounces = 2 + linkedC3bCount + (boosted ? 1 : 0);
    const bounceRange = this.layout.hexSize * 3.1;

    const hitIds = new Set<number>();
    let prevX = node.x;
    let prevY = node.y;
    let current: Pathogen | null = firstTarget;

    playSfx('c3b', { volume: 0.55, jitter: 0.14 });

    for (let step = 0; step < maxBounces && current; step++) {
      hitIds.add(current.id);
      current.opsonizedTimer = 5.5;
      current.c3bStacks = Math.min(3, current.c3bStacks + 1);
      this.damagePathogen(current, 7 + linkedC3bCount * 2, false);

      this.bolts.push({
        x1: prevX,
        y1: prevY,
        x2: current.x,
        y2: current.y,
        color: 0x4ef2ff,
        life: 0.24,
        maxLife: 0.24,
        width: step === 0 ? 3.2 : 2.2,
      });

      prevX = current.x;
      prevY = current.y;

      // Find next nearest unhit pathogen for domino C3b cascade!
      let next: Pathogen | null = null;
      let bestDist = bounceRange;
      for (const candidate of this.pathogens) {
        if (candidate.hp <= 0 || hitIds.has(candidate.id)) continue;
        const d = Math.hypot(candidate.x - prevX, candidate.y - prevY);
        if (d < bestDist) {
          bestDist = d;
          next = candidate;
        }
      }
      current = next;
    }
  }

  private fireMacRingSnap(node: CircuitNode, target: Pathogen, boosted: boolean): void {
    const isTagged = target.opsonizedTimer > 0;
    const linkedC3b = node.links.some((id) => {
      const n = this.nodes.find((x) => x.id === id);
      return n && n.type === 'c3b' && !n.flipped;
    });

    this.bolts.push({
      x1: node.x,
      y1: node.y,
      x2: target.x,
      y2: target.y,
      color: 0xffbf47,
      life: 0.2,
      maxLife: 0.2,
      width: isTagged ? 3.2 : 1.8,
    });

    if (isTagged) {
      // Snap hexagonal MAC protein ring segments onto the opsonized pathogen!
      const segmentsAdded = (boosted || linkedC3b) ? 2 : 1;
      target.macSegments = Math.min(6, target.macSegments + segmentsAdded);
      target.macSnapFlash = 0.25;

      const snapRate = 0.85 + target.macSegments * 0.08;
      playSfx('mac_snap', { volume: 0.65, rate: snapRate });

      if (target.macSegments >= 6) {
        // Complete 6-segment hexagonal MAC ring -> LETHAL PORE LYSIS POP!
        target.macSegments = 0;
        const poreDamage = target.isBoss ? 115 : target.type === 'armored' ? 88 : 999;
        this.bursts.push({
          x: target.x,
          y: target.y,
          color: 0xffbf47,
          radius: target.radius * 0.8,
          maxRadius: target.radius * 2.7,
          life: 0.42,
          maxLife: 0.42,
          isHex: true,
        });
        this.damagePathogen(target, poreDamage, true);
      } else {
        this.damagePathogen(target, 10, false);
      }
    } else {
      // Untagged slippery bacteria resist MAC assembly slightly, taking minor grazing damage
      playSfx('mac_snap', { volume: 0.3, rate: 0.7 });
      this.damagePathogen(target, 9, false);
    }
  }

  private damagePathogen(p: Pathogen, amount: number, isMacPop: boolean): void {
    if (p.hp <= 0) return;
    p.hp -= amount;
    p.hitFlash = 0.14;

    if (p.hp <= 0) {
      this.popPathogen(p, isMacPop);
    }
  }

  private popPathogen(p: Pathogen, isMacPop: boolean): void {
    p.hp = 0;
    this.poppedCount++;
    const bonusMult = isMacPop ? 1.25 : 1.0;
    const reward = Math.round(p.reward * bonusMult);
    const pts = Math.round(p.scoreValue * bonusMult);

    this.plasma += reward;
    this.score += pts;
    this.overloadCharge = Math.min(
      OVERLOAD_MAX_CHARGE,
      this.overloadCharge + (p.isBoss ? 30 : OVERLOAD_POP_CHARGE)
    );

    playSfx('pop', { volume: p.isBoss ? 0.95 : 0.72, rate: p.isBoss ? 0.72 : 1.0, jitter: 0.12 });
    if (p.isBoss) {
      this.cameras.main.shake(280, 0.011);
    }

    // Crisp lysis pop rings
    this.bursts.push({
      x: p.x,
      y: p.y,
      color: isMacPop ? 0xffbf47 : 0x4ef2ff,
      radius: p.radius * 0.5,
      maxRadius: p.radius * (p.isBoss ? 3.4 : 2.3),
      life: 0.45,
      maxLife: 0.45,
      isHex: true,
    });
    this.bursts.push({
      x: p.x,
      y: p.y,
      color: 0xff5e84,
      radius: p.radius * 0.3,
      maxRadius: p.radius * 1.9,
      life: 0.34,
      maxLife: 0.34,
      isHex: false,
    });

    this.addFloatingText(
      p.x,
      p.y - 12,
      isMacPop ? `LYSED! +${reward}` : `+${reward} C3`,
      isMacPop ? '#ffbf47' : '#4ef2ff'
    );

    p.sprite?.destroy();
    this.pathogens = this.pathogens.filter((x) => x.id !== p.id);
  }

  private updatePathogens(dt: number): void {
    const survivors: Pathogen[] = [];

    for (const p of this.pathogens) {
      if (p.hp <= 0) continue;

      p.opsonizedTimer = Math.max(0, p.opsonizedTimer - dt);
      if (p.opsonizedTimer <= 0) {
        p.c3bStacks = 0;
      }
      p.snaredTimer = Math.max(0, p.snaredTimer - dt);
      if (p.snaredTimer <= 0) {
        p.snaredByNodeId = null;
      }
      p.macSnapFlash = Math.max(0, p.macSnapFlash - dt);
      p.siphonFlash = Math.max(0, p.siphonFlash - dt);
      p.hitFlash = Math.max(0, p.hitFlash - dt);
      p.wobblePhase += dt * (p.type === 'runner' ? 12 : 6);

      // Compute effective speed with Opsonization slow (45%) and Adhesive Snare hold (80%)
      let speedMult = 1.0;
      if (p.opsonizedTimer > 0) speedMult *= 0.55;
      if (p.snaredTimer > 0) speedMult *= p.isBoss ? 0.55 : 0.2;

      p.pathT += p.baseSpeed * speedMult * dt;

      const lane = LANE_HEX_PATHS[p.laneIndex] ?? LANE_HEX_PATHS[1];
      if (p.pathT >= lane.length - 1) {
        // Pathogen breached Vital Tissue Barrier!
        this.lives = Math.max(0, this.lives - p.damageToTissue);
        playSfx('breach', { volume: 0.85 });
        this.cameras.main.shake(180, 0.007);
        this.addFloatingText(p.x - 16, p.y - 14, `-${p.damageToTissue} TISSUE`, '#ff4d79');
        p.sprite?.destroy();

        if (this.lives <= 0) {
          this.handleGameOver();
          return;
        }
        continue;
      }

      const pos = this.evaluateLanePosition(p.laneIndex, p.pathT);
      p.x = pos.x;
      p.y = pos.y + Math.sin(p.wobblePhase) * (p.isBoss ? 2.5 : 3.5);
      p.angle = pos.angle;

      if (p.sprite) {
        p.sprite.setPosition(p.x, p.y);
        p.sprite.setRotation(p.angle + Math.sin(p.wobblePhase * 0.7) * 0.08);
        if (p.hitFlash > 0) {
          p.sprite.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
        } else if (p.siphonFlash > 0) {
          p.sprite.setTint(0xffe08a).setTintMode(Phaser.TintModes.MULTIPLY);
        } else {
          p.sprite.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
        }
      }

      survivors.push(p);
    }

    this.pathogens = survivors;
  }

  private updateEffects(dt: number): void {
    for (let i = this.bolts.length - 1; i >= 0; i--) {
      this.bolts[i].life -= dt;
      if (this.bolts[i].life <= 0) this.bolts.splice(i, 1);
    }
    for (let i = this.bursts.length - 1; i >= 0; i--) {
      this.bursts[i].life -= dt;
      if (this.bursts[i].life <= 0) this.bursts.splice(i, 1);
    }
    for (let i = this.callouts.length - 1; i >= 0; i--) {
      const c = this.callouts[i];
      c.life -= dt;
      c.y += c.vy * dt;
      if (c.obj) {
        c.obj.setPosition(c.x, c.y);
        c.obj.setAlpha(Math.max(0, c.life / c.maxLife));
      }
      if (c.life <= 0) {
        c.obj?.destroy();
        this.callouts.splice(i, 1);
      }
    }
  }

  private addFloatingText(x: number, y: number, text: string, color: string): void {
    if (this.callouts.length > 22) return;
    const obj = this.add
      .text(x, y, text, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color,
        stroke: '#09040c',
        strokeThickness: 3,
      })
      .setOrigin(0.5)
      .setDepth(9);

    this.callouts.push({
      x,
      y,
      vy: -28,
      text,
      color,
      life: 0.9,
      maxLife: 0.9,
      obj,
    });
  }

  private handleVictory(): void {
    this.screen = 'victory';
    playSfx('victory', { volume: 0.95 });
    const prevBest = getSavedRecords().highScore;
    const best = Math.max(prevBest, Math.floor(this.score));
    recordRunStats(this.score, WAVES.length, this.poppedCount).catch(() => {});
    this.ui.showEndModal(true, this.score, this.poppedCount, best, WAVES.length, WAVES.length);
    this.syncWindowState();
  }

  private handleGameOver(): void {
    this.screen = 'gameover';
    const prevBest = getSavedRecords().highScore;
    const best = Math.max(prevBest, Math.floor(this.score));
    recordRunStats(this.score, this.currentWaveIndex + 1, this.poppedCount).catch(() => {});
    this.ui.showEndModal(
      false,
      this.score,
      this.poppedCount,
      best,
      this.currentWaveIndex + 1,
      WAVES.length
    );
    this.syncWindowState();
  }

  private renderFrame(): void {
    const w = this.scale.width;
    const h = this.scale.height;

    // 1. Ambient blood plasma corpuscles
    this.ambientGfx.clear();
    for (const c of this.ambientCells) {
      const cx = c.xNorm * w;
      const cy = c.yNorm * h + Math.sin(this.simTime * 1.3 + c.phase) * 8;
      this.ambientGfx.fillStyle(0xff4d79, c.alpha);
      this.ambientGfx.fillCircle(cx, cy, c.radius);
      this.ambientGfx.lineStyle(1, 0x4ef2ff, c.alpha * 0.55);
      this.ambientGfx.strokeCircle(cx, cy, c.radius * 1.45);
    }

    // 2. Vascular Plasma Flow Lanes
    this.laneGfx.clear();
    for (let li = 0; li < LANE_HEX_PATHS.length; li++) {
      const lane = LANE_HEX_PATHS[li];
      const pts = lane.map((c) => hexToWorld(c.col, c.row, this.layout));

      // Outer glowing plasma channel
      this.laneGfx.lineStyle(this.layout.hexSize * 1.05, 0x4d1025, 0.42);
      this.laneGfx.beginPath();
      this.laneGfx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) this.laneGfx.lineTo(pts[i].x, pts[i].y);
      this.laneGfx.strokePath();

      // Inner bright plasma current
      this.laneGfx.lineStyle(this.layout.hexSize * 0.42, 0x9e1d44, 0.28);
      this.laneGfx.beginPath();
      this.laneGfx.moveTo(pts[0].x, pts[0].y);
      for (let i = 1; i < pts.length; i++) this.laneGfx.lineTo(pts[i].x, pts[i].y);
      this.laneGfx.strokePath();

      // Animated directional flow chevrons
      const phase = (this.simTime * 0.9 + li * 0.33) % 1;
      for (let i = 0; i < pts.length - 1; i++) {
        const ax = Phaser.Math.Linear(pts[i].x, pts[i + 1].x, phase);
        const ay = Phaser.Math.Linear(pts[i].y, pts[i + 1].y, phase);
        const ang = Math.atan2(pts[i + 1].y - pts[i].y, pts[i + 1].x - pts[i].x);
        const sz = this.layout.hexSize * 0.18;
        this.laneGfx.lineStyle(1.6, 0xff7aa2, 0.34);
        this.laneGfx.beginPath();
        this.laneGfx.moveTo(ax - Math.cos(ang - 0.6) * sz, ay - Math.sin(ang - 0.6) * sz);
        this.laneGfx.lineTo(ax + Math.cos(ang) * sz * 0.4, ay + Math.sin(ang) * sz * 0.4);
        this.laneGfx.lineTo(ax - Math.cos(ang + 0.6) * sz, ay - Math.sin(ang + 0.6) * sz);
        this.laneGfx.strokePath();
      }

      // Entry portal (left) & Vital Tissue Barrier (right)
      const entry = pts[0];
      const exit = pts[pts.length - 1];
      this.laneGfx.fillStyle(0xff3366, 0.28);
      this.laneGfx.fillCircle(entry.x, entry.y, this.layout.hexSize * 0.55);
      this.laneGfx.lineStyle(2, 0xff5c8a, 0.72);
      this.laneGfx.strokeCircle(entry.x, entry.y, this.layout.hexSize * 0.55);

      this.laneGfx.fillStyle(0x4ef2ff, 0.16);
      this.laneGfx.fillCircle(exit.x, exit.y, this.layout.hexSize * 0.55);
      this.laneGfx.lineStyle(2.2, 0x4ef2ff, 0.75);
      this.laneGfx.strokeCircle(exit.x, exit.y, this.layout.hexSize * 0.55);
    }

    // 3. Hexagonal Circuit Sockets
    this.gridGfx.clear();
    const socketR = this.layout.hexSize * 0.88;
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if (isLaneCell(c, r)) continue;
        const center = hexToWorld(c, r, this.layout);
        const corners = getPointyHexPoints(center.x, center.y, socketR);
        const occupied = Boolean(this.getNodeAt(c, r));
        const isHovered =
          this.screen === 'playing' &&
          this.hoveredHex?.col === c &&
          this.hoveredHex?.row === r;

        this.gridGfx.fillStyle(occupied ? 0x101c2d : 0x0d1220, isHovered ? 0.68 : 0.42);
        this.gridGfx.fillPoints(corners, true);

        const borderCol = isHovered
          ? this.selectedTool === 'flip'
            ? 0xff4d79
            : NODE_CONFIGS[this.selectedTool].color
          : 0x3b7a99;
        this.gridGfx.lineStyle(isHovered ? 2.4 : 1.1, borderCol, isHovered ? 0.92 : 0.34);
        this.gridGfx.strokePoints(corners, true);
      }
    }

    // 4. Enzymatic Pathway Conduits between nodes
    this.conduitGfx.clear();
    const drawnPairs = new Set<string>();
    for (const a of this.nodes) {
      for (const bId of a.links) {
        const b = this.nodes.find((n) => n.id === bId);
        if (!b) continue;
        const key = a.id < b.id ? `${a.id}-${b.id}` : `${b.id}-${a.id}`;
        const isManual = a.manualLinks.includes(b.id) || b.manualLinks.includes(a.id);
        if (drawnPairs.has(key)) continue;
        drawnPairs.add(key);

        const col = isManual ? 0x4ef2ff : 0x56a8c8;
        this.conduitGfx.lineStyle(isManual ? 4.2 : 2.0, col, isManual ? 0.55 : 0.28);
        this.conduitGfx.lineBetween(a.x, a.y, b.x, b.y);

        // Flowing enzymatic packet pulse along conduit
        const t = (this.simTime * (isManual ? 1.4 : 0.75) + (a.id * 0.21)) % 1;
        const px = Phaser.Math.Linear(a.x, b.x, t);
        const py = Phaser.Math.Linear(a.y, b.y, t);
        this.conduitGfx.fillStyle(isManual ? 0xffbf47 : 0x7ef6ff, isManual ? 0.95 : 0.65);
        this.conduitGfx.fillCircle(px, py, isManual ? 3.8 : 2.3);
      }
    }

    // Dragging conduit preview line
    if (this.dragSourceNode) {
      this.conduitGfx.lineStyle(3, 0x4ef2ff, 0.85);
      this.conduitGfx.lineBetween(
        this.dragSourceNode.x,
        this.dragSourceNode.y,
        this.pointerWorld.x,
        this.pointerWorld.y
      );
    }

    // 5. Dynamic FX: Node siphon rings, Boss Flip hints, Pathogen Opsonization halos, Snapping MAC Hex Rings, Bolts & Bursts
    this.fxGfx.clear();
    this.overlayGfx.clear();

    const activeBoss = this.getActiveBoss();
    const bossSiphonPx = BOSS_SIPHON_RANGE_HEX * this.layout.hexSize * 1.73;

    for (const node of this.nodes) {
      if (node.flipped) {
        const r = this.layout.hexSize * (0.94 + Math.sin(this.simTime * 7) * 0.07);
        const pts = getPointyHexPoints(node.x, node.y, r);
        this.fxGfx.lineStyle(2.8, 0xffbf47, 0.9);
        this.fxGfx.strokePoints(pts, true);
      } else if (
        activeBoss &&
        Math.hypot(node.x - activeBoss.x, node.y - activeBoss.y) <= bossSiphonPx
      ) {
        // Pulsing ring cue showing this node can be FLIPPED to siphon the boss!
        const pulse = 0.55 + 0.45 * Math.sin(this.simTime * 8);
        const r = this.layout.hexSize * (0.98 + pulse * 0.12);
        const pts = getPointyHexPoints(node.x, node.y, r);
        this.fxGfx.lineStyle(2.4, 0xff4d79, 0.45 + pulse * 0.5);
        this.fxGfx.strokePoints(pts, true);
      }
    }

    // Pathogen overlays: C3b Opsonization Halos, Adhesive Snare Webs, Snapping Hexagonal MAC Rings, HP Bars
    for (const p of this.pathogens) {
      // C3b Opsonization Halo (orbiting cyan protein tags)
      if (p.opsonizedTimer > 0) {
        const haloR = p.radius * 1.28;
        this.fxGfx.lineStyle(2, 0x4ef2ff, 0.72);
        this.fxGfx.strokeCircle(p.x, p.y, haloR);
        const tagCount = 3 + p.c3bStacks;
        for (let i = 0; i < tagCount; i++) {
          const a = this.simTime * 3.2 + (i * Math.PI * 2) / tagCount;
          const tx = p.x + Math.cos(a) * haloR;
          const ty = p.y + Math.sin(a) * haloR;
          this.fxGfx.fillStyle(0x7ef6ff, 0.95);
          this.fxGfx.fillCircle(tx, ty, 3.2);
        }
      }

      // Adhesive Snare visual tether
      if (p.snaredTimer > 0 && p.snaredByNodeId !== null) {
        const snareNode = this.nodes.find((n) => n.id === p.snaredByNodeId);
        if (snareNode) {
          this.fxGfx.lineStyle(2.2, 0x42f59b, 0.65);
          this.fxGfx.lineBetween(snareNode.x, snareNode.y, p.x, p.y);
        }
        this.fxGfx.lineStyle(2, 0x42f59b, 0.8);
        this.fxGfx.strokeCircle(p.x, p.y, p.radius * 1.05);
      }

      // Snapping Hexagonal MAC Protein Ring (1..6 bright amber-gold segments!)
      if (p.macSegments > 0) {
        const hexR = p.radius * (p.macSnapFlash > 0 ? 1.52 : 1.38);
        const corners = getPointyHexPoints(p.x, p.y, hexR);
        this.fxGfx.lineStyle(p.macSnapFlash > 0 ? 5.2 : 3.6, 0xffbf47, 0.98);
        for (let seg = 0; seg < p.macSegments; seg++) {
          const c0 = corners[seg % 6];
          const c1 = corners[(seg + 1) % 6];
          this.fxGfx.lineBetween(c0.x, c0.y, c1.x, c1.y);
          // Bright protein rivet joint at each vertex
          this.fxGfx.fillStyle(0xffffff, 0.95);
          this.fxGfx.fillCircle(c0.x, c0.y, 2.8);
        }
      }

      // Compact HP bar for damaged non-bosses & bosses
      if (p.hp < p.maxHp || p.isBoss) {
        const barW = p.isBoss ? p.radius * 1.9 : p.radius * 1.55;
        const barH = p.isBoss ? 6 : 4;
        const bx = p.x - barW * 0.5;
        const by = p.y - p.radius - 10;
        const ratio = Math.max(0, p.hp / p.maxHp);
        this.overlayGfx.fillStyle(0x0b0510, 0.8);
        this.overlayGfx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
        this.overlayGfx.fillStyle(p.isBoss ? 0xff4d79 : 0x42f59b, 0.95);
        this.overlayGfx.fillRect(bx, by, barW * ratio, barH);
      }
    }

    // Bolts
    for (const b of this.bolts) {
      const alpha = Math.max(0, b.life / b.maxLife);
      this.fxGfx.lineStyle(b.width, b.color, alpha);
      this.fxGfx.lineBetween(b.x1, b.y1, b.x2, b.y2);
    }

    // Pop bursts & Overload shockwaves
    for (const burst of this.bursts) {
      const progress = 1 - burst.life / burst.maxLife;
      const r = Phaser.Math.Linear(burst.radius, burst.maxRadius, progress);
      const alpha = Math.max(0, 1 - progress);
      this.fxGfx.lineStyle(3.5 * alpha + 1, burst.color, alpha);
      if (burst.isHex) {
        const pts = getPointyHexPoints(burst.x, burst.y, r);
        this.fxGfx.strokePoints(pts, true);
      } else {
        this.fxGfx.strokeCircle(burst.x, burst.y, r);
      }
    }

    // Hover range preview when placing a node
    if (
      this.screen === 'playing' &&
      !this.paused &&
      this.hoveredHex &&
      this.selectedTool !== 'flip' &&
      isBuildableSocket(this.hoveredHex.col, this.hoveredHex.row) &&
      !this.getNodeAt(this.hoveredHex.col, this.hoveredHex.row)
    ) {
      const pos = hexToWorld(this.hoveredHex.col, this.hoveredHex.row, this.layout);
      const cfg = NODE_CONFIGS[this.selectedTool];
      const rangePx = cfg.rangeHex * this.layout.hexSize * 1.73;
      this.overlayGfx.lineStyle(1.6, cfg.color, 0.36);
      this.overlayGfx.strokeCircle(pos.x, pos.y, rangePx);
      this.overlayGfx.fillStyle(cfg.color, 0.06);
      this.overlayGfx.fillCircle(pos.x, pos.y, rangePx);
    }
  }

  private syncHud(): void {
    const boss = this.getActiveBoss();
    const flippedCount = this.nodes.filter((n) => n.flipped).length;
    const activeSiphonBonus =
      boss && flippedCount > 0 ? flippedCount * 9 : 0;

    this.ui.updateHud({
      plasma: this.plasma,
      trickleRate: PASSIVE_TRICKLE_PER_SEC + activeSiphonBonus,
      wave: Math.min(WAVES.length, this.currentWaveIndex + 1),
      totalWaves: WAVES.length,
      lives: this.lives,
      score: this.score,
      overloadCharge: this.overloadCharge,
      selectedTool: this.selectedTool,
      paused: this.paused,
      boss: boss
        ? {
            name: PATHOGEN_CONFIGS[boss.type].label,
            hp: boss.hp,
            maxHp: boss.maxHp,
          }
        : null,
    });
  }

  private buildStateSnapshot(): GameStateSnapshot {
    const flippedNodes = this.nodes.filter((n) => n.flipped).length;
    return {
      screen: this.screen,
      score: Math.floor(this.score),
      lives: this.lives,
      plasma: Math.floor(this.plasma),
      wave: Math.min(WAVES.length, this.currentWaveIndex + 1),
      totalWaves: WAVES.length,
      overloadCharge: Math.floor(this.overloadCharge),
      selectedTool: this.selectedTool,
      nodeCount: this.nodes.length,
      pathogenCount: this.pathogens.length,
      poppedCount: this.poppedCount,
      bossActive: Boolean(this.getActiveBoss()),
      paused: this.paused,
      player: {
        x: Math.round(this.scale.width * 0.5),
        y: Math.round(this.scale.height * 0.5),
        nodes: this.nodes.length,
        flippedNodes,
      },
    };
  }

  private syncWindowState(): void {
    if (window.game) {
      window.game.state = this.buildStateSnapshot();
    }
  }

  private registerWindowHandle(): void {
    window.game = {
      state: this.buildStateSnapshot(),
      sim: (seconds: number) => {
        const steps = Math.max(1, Math.round(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          this.stepSimulation(dt);
        }
        this.renderFrame();
        this.syncWindowState();
      },
      pause: () => {
        this.paused = true;
        this.syncHud();
        this.syncWindowState();
      },
      resume: () => {
        this.paused = false;
        this.syncHud();
        this.syncWindowState();
      },
      startGame: () => this.startGame(),
      selectTool: (tool: ToolType) => this.selectTool(tool),
      triggerOverload: () => this.triggerOverload(),
      placeNodeAt: (col: number, row: number, type?: NodeType) =>
        this.placeNodeAt(col, row, type),
      flipNodesNearBoss: () => this.flipNodesNearBoss(),
    };
  }
}
