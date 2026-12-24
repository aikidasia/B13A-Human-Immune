import Phaser from 'phaser';
import { CircadianSim, NODE_CONNECTIONS } from '../simulation';
import { NeuralAudio } from '../audio';
import { type BrainNodeState } from '../types';

interface NodeVisual {
  id: string;
  container: Phaser.GameObjects.Container;
  soma: Phaser.GameObjects.Image;
  ring: Phaser.GameObjects.Arc;
  engram: Phaser.GameObjects.Image;
  plaques: Phaser.GameObjects.Image[];
  label: Phaser.GameObjects.Text;
  hitZone: Phaser.GameObjects.Zone;
}

interface CsfWaveOrb {
  sprite: Phaser.GameObjects.Image;
  speed: number;
  baseY: number;
  amp: number;
  phase: number;
}

export class CortexScene extends Phaser.Scene {
  private sim!: CircadianSim;
  private audio!: NeuralAudio;
  private onNodeFeedback?: (msg: string) => void;
  private onSimTick?: (dt: number) => void;

  private bgImage!: Phaser.GameObjects.Image;
  private gridGfx!: Phaser.GameObjects.Graphics;
  private axonGfx!: Phaser.GameObjects.Graphics;
  private nodeVisuals: NodeVisual[] = [];
  private csfOrbs: CsfWaveOrb[] = [];
  private elapsed = 0;

  constructor() {
    super({ key: 'CortexScene' });
  }

  public bindSystems(
    sim: CircadianSim,
    audio: NeuralAudio,
    onSimTick: (dt: number) => void,
    onNodeFeedback: (msg: string) => void
  ): void {
    this.sim = sim;
    this.audio = audio;
    this.onSimTick = onSimTick;
    this.onNodeFeedback = onNodeFeedback;
  }

  public preload(): void {
    this.load.image('cortex_bg', 'assets/backgrounds/cortex_bg.png');
    this.load.image('neuron_node', 'assets/sprites/neuron_node.png');
    this.load.image('plaque_clump', 'assets/sprites/plaque_clump.png');
    this.load.image('csf_orb', 'assets/sprites/csf_orb.png');
    this.load.image('memory_engram', 'assets/sprites/memory_engram.png');
  }

  public create(): void {
    this.nodeVisuals = [];
    this.csfOrbs = [];
    this.elapsed = 0;

    // Full-bleed midnight neural backdrop
    this.bgImage = this.add.image(0, 0, 'cortex_bg').setOrigin(0.5, 0.5).setDepth(0);

    // Background cortical grid & warning-red danger grid layer
    this.gridGfx = this.add.graphics().setDepth(1);

    // Axonal connections and travelling neural pulses
    this.axonGfx = this.add.graphics().setDepth(2);

    // Cerebrospinal fluid wave orbs (visible & surging during Deep Sleep)
    for (let i = 0; i < 14; i++) {
      const sprite = this.add
        .image(0, 0, 'csf_orb')
        .setDepth(3)
        .setAlpha(0)
        .setBlendMode(Phaser.BlendModes.ADD);
      this.csfOrbs.push({
        sprite,
        speed: 85 + (i % 5) * 28,
        baseY: 0.16 + ((i * 0.13) % 0.68),
        amp: 18 + (i % 4) * 10,
        phase: i * 0.9,
      });
    }

    // Create the 7 interactive cortical nodes
    const nodes = this.sim.state.nodes;
    for (const node of nodes) {
      const container = this.add.container(0, 0).setDepth(5);

      const ring = this.add
        .circle(0, 0, 48, 0x4de8ff, 0.08)
        .setStrokeStyle(2, 0x4de8ff, 0.45);

      const soma = this.add.image(0, 0, 'neuron_node').setScale(0.36);

      // Orbiting memory engram crystal
      const engram = this.add
        .image(34, -26, 'memory_engram')
        .setScale(0.14)
        .setAlpha(0);

      // Up to 3 beta-amyloid plaque clumps around the soma
      const plaques: Phaser.GameObjects.Image[] = [];
      const offsets: Array<[number, number, number]> = [
        [-28, -22, 0.15],
        [30, 18, 0.17],
        [-18, 30, 0.14],
      ];
      for (const [ox, oy, sc] of offsets) {
        const p = this.add.image(ox, oy, 'plaque_clump').setScale(sc).setAlpha(0);
        plaques.push(p);
      }

      const label = this.add
        .text(0, 52, node.name, {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#cceeff',
          stroke: '#040c1e',
          strokeThickness: 4,
        })
        .setOrigin(0.5, 0);

      const hitZone = this.add
        .zone(0, 0, 104, 104)
        .setInteractive({ useHandCursor: true });

      hitZone.on('pointerdown', () => this.handleNodeTap(node, container));
      hitZone.on('pointerover', () => ring.setStrokeStyle(3, 0x9ceeff, 0.9));
      hitZone.on('pointerout', () => ring.setStrokeStyle(2, 0x4de8ff, 0.45));

      container.add([ring, soma, ...plaques, engram, label, hitZone]);
      this.nodeVisuals.push({
        id: node.id,
        container,
        soma,
        ring,
        engram,
        plaques,
        label,
        hitZone,
      });
    }

    this.layout(this.scale.width, this.scale.height);

    this.scale.off('resize', this.handleResize, this);
    this.scale.on('resize', this.handleResize, this);

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.handleResize, this);
    });
  }

  private handleResize(gameSize: Phaser.Structs.Size): void {
    if (!this.scene.isActive()) return;
    this.layout(gameSize.width, gameSize.height);
  }

  private layout(width: number, height: number): void {
    if (!this.bgImage) return;
    const cx = width * 0.5;
    const cy = height * 0.5;

    // Cover viewport with cortex_bg (2048x1024)
    const scaleX = width / 2048;
    const scaleY = height / 1024;
    const coverScale = Math.max(scaleX, scaleY) * 1.04;
    this.bgImage.setPosition(cx, cy).setScale(coverScale);

    // Safe central cortex playfield avoiding top HUD and bottom control dock
    const topSafe = Math.min(138, height * 0.21);
    const botSafe = Math.min(108, height * 0.17);
    const sideSafe = Math.max(38, width * 0.06);
    const usableW = Math.max(220, width - sideSafe * 2);
    const usableH = Math.max(180, height - topSafe - botSafe);

    const nodeScaleFactor = Phaser.Math.Clamp(Math.min(width, height) / 720, 0.68, 1.15);

    for (let i = 0; i < this.nodeVisuals.length; i++) {
      const nv = this.nodeVisuals[i];
      const node = this.sim.state.nodes[i];
      const px = sideSafe + node.nx * usableW;
      const py = topSafe + node.ny * usableH;
      nv.container.setPosition(px, py);
      nv.container.setScale(nodeScaleFactor);
    }
  }

  private handleNodeTap(node: BrainNodeState, container: Phaser.GameObjects.Container): void {
    this.audio.unlockAndStartBgm();
    const res = this.sim.interactNode(node.id);
    if (!res) return;

    if (res.effect === 'study') this.audio.playStudySpark();
    else if (res.effect === 'deep') this.audio.playFlushWhoosh();
    else this.audio.playRemChime();

    // Pop animation on node
    this.tweens.add({
      targets: container,
      scaleX: container.scaleX * 1.12,
      scaleY: container.scaleY * 1.12,
      duration: 90,
      yoyo: true,
      ease: 'Sine.easeOut',
    });

    // Floating feedback text
    const pop = this.add
      .text(container.x, container.y - 26, res.label, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '16px',
        fontStyle: 'bold',
        color: res.color,
        stroke: '#040c1e',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(20);

    this.tweens.add({
      targets: pop,
      y: pop.y - 44,
      alpha: 0,
      duration: 850,
      ease: 'Cubic.easeOut',
      onComplete: () => pop.destroy(),
    });

    if (this.onNodeFeedback) {
      this.onNodeFeedback(`${node.name}: ${res.label}`);
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.1);
    this.elapsed += dt;

    if (this.onSimTick) {
      this.onSimTick(dt);
    }

    this.renderVisuals(dt);
  }

  /** Called by window.game.sim() or update() to keep visual layer synchronized */
  public renderVisuals(dt: number): void {
    if (!this.gridGfx || !this.axonGfx || !this.sim) return;
    const s = this.sim.state;
    const w = this.scale.width;
    const h = this.scale.height;

    // 1. Background mood & danger-red warning grid
    const wasteDanger = Phaser.Math.Clamp((s.waste - 58) / 36, 0, 1);
    const redPulse = 0.55 + 0.45 * Math.sin(this.elapsed * 5.2);

    if (wasteDanger > 0.05) {
      const r = Math.round(Phaser.Math.Linear(195, 255, wasteDanger));
      const g = Math.round(Phaser.Math.Linear(225, 92, wasteDanger * redPulse));
      const b = Math.round(Phaser.Math.Linear(255, 105, wasteDanger * redPulse));
      this.bgImage.setTint(Phaser.Display.Color.GetColor(r, g, b));
    } else if (s.mode === 'deep' && s.screen === 'playing') {
      this.bgImage.setTint(0x9eeeff);
    } else if (s.mode === 'rem' && s.screen === 'playing') {
      this.bgImage.setTint(0xd7c4ff);
    } else {
      this.bgImage.clearTint();
    }

    // Draw top-down neural coordinate grid (glows intense warning red when waste is high!)
    this.gridGfx.clear();
    const cell = Math.max(44, Math.round(Math.min(w, h) / 11));
    const gridColor = wasteDanger > 0.12 ? 0xff2b4f : s.mode === 'deep' ? 0x38e8ff : s.mode === 'rem' ? 0xb78bfa : 0x2688c9;
    const gridAlpha =
      wasteDanger > 0.12
        ? 0.12 + wasteDanger * 0.34 * redPulse
        : 0.09 + 0.04 * Math.sin(this.elapsed * 1.4);

    this.gridGfx.lineStyle(wasteDanger > 0.25 ? 1.5 : 1, gridColor, gridAlpha);
    for (let x = (this.elapsed * 6) % cell; x < w; x += cell) {
      this.gridGfx.beginPath();
      this.gridGfx.moveTo(x, 0);
      this.gridGfx.lineTo(x, h);
      this.gridGfx.strokePath();
    }
    for (let y = (this.elapsed * 4) % cell; y < h; y += cell) {
      this.gridGfx.beginPath();
      this.gridGfx.moveTo(0, y);
      this.gridGfx.lineTo(w, y);
      this.gridGfx.strokePath();
    }

    // Subtle warning red wash across the grid when waste >= 68%
    if (wasteDanger > 0.22) {
      this.gridGfx.fillStyle(0xff1e42, wasteDanger * 0.16 * redPulse);
      this.gridGfx.fillRect(0, 0, w, h);
    }

    // 2. Axonal pathways & animated signal pulses between the 7 brain nodes
    this.axonGfx.clear();
    const modeColor =
      wasteDanger > 0.45
        ? 0xff4d6d
        : s.mode === 'study'
          ? 0xfbbf24
          : s.mode === 'deep'
            ? 0x4de8ff
            : 0xc084fc;

    for (let c = 0; c < NODE_CONNECTIONS.length; c++) {
      const [aIdx, bIdx] = NODE_CONNECTIONS[c];
      const a = this.nodeVisuals[aIdx]?.container;
      const b = this.nodeVisuals[bIdx]?.container;
      if (!a || !b) continue;

      this.axonGfx.lineStyle(2.5, modeColor, 0.28);
      this.axonGfx.beginPath();
      this.axonGfx.moveTo(a.x, a.y);
      this.axonGfx.lineTo(b.x, b.y);
      this.axonGfx.strokePath();

      // Travelling synaptic impulse / CSF stream dot
      const speedMult = s.mode === 'study' ? 0.55 : s.mode === 'deep' ? 0.85 : 0.45;
      const t = (this.elapsed * speedMult + c * 0.27) % 1;
      const px = Phaser.Math.Linear(a.x, b.x, t);
      const py = Phaser.Math.Linear(a.y, b.y, t);
      this.axonGfx.fillStyle(modeColor, 0.85);
      this.axonGfx.fillCircle(px, py, s.mode === 'deep' ? 4.5 : 3.5);
    }

    // 3. Cerebrospinal fluid waves sweeping across the cortex during Deep Sleep
    const csfAlphaTarget = s.screen === 'playing' && s.mode === 'deep' ? 0.52 : 0.0;
    for (let i = 0; i < this.csfOrbs.length; i++) {
      const orb = this.csfOrbs[i];
      orb.sprite.alpha = Phaser.Math.Linear(orb.sprite.alpha, csfAlphaTarget, Math.min(1, dt * 3));
      if (orb.sprite.alpha > 0.01) {
        const x = ((this.elapsed * orb.speed + i * 170) % (w + 180)) - 90;
        const y = orb.baseY * h + Math.sin(this.elapsed * 2.1 + orb.phase) * orb.amp;
        orb.sprite.setPosition(x, y);
        const sc = 0.22 + 0.08 * Math.sin(this.elapsed * 2.8 + orb.phase);
        orb.sprite.setScale(sc);
        orb.sprite.rotation += dt * 0.6;
      }
    }

    // 4. Update the 7 cortical node visuals (cell shrinkage, plaque buildup, engrams)
    for (let i = 0; i < this.nodeVisuals.length; i++) {
      const nv = this.nodeVisuals[i];
      const node = s.nodes[i];

      // Brain cells physically shrink (~22%) during Deep Sleep to open glymphatic channels!
      const shrinkScale = 1 - s.cellShrink * 0.22;
      const breathe = 1 + 0.045 * Math.sin(node.pulsePhase);
      const boostBump = node.boostTimer > 0 ? 1.1 : 1.0;
      nv.soma.setScale(0.36 * shrinkScale * breathe * boostBump);
      nv.soma.rotation = Math.sin(node.pulsePhase * 0.35) * 0.08;

      // Soma tint reflects mode & toxicity
      if (node.waste >= 70) {
        nv.soma.setTint(0xff8fa3);
      } else if (s.mode === 'deep') {
        nv.soma.setTint(0x7ef2ff);
      } else if (s.mode === 'rem') {
        nv.soma.setTint(0xd8b4fe);
      } else if (node.boostTimer > 0) {
        nv.soma.setTint(0xffe082);
      } else {
        nv.soma.clearTint();
      }

      // Ring color & radius shrink with cell
      const ringColor =
        node.waste >= 70 ? 0xff3b5c : s.mode === 'study' ? 0xfbbf24 : s.mode === 'deep' ? 0x4de8ff : 0xc084fc;
      nv.ring.setFillStyle(ringColor, node.boostTimer > 0 ? 0.22 : 0.08);
      nv.ring.setScale(shrinkScale * (1 + 0.06 * Math.sin(node.pulsePhase)));

      // Plaque clumps fade in as waste climbs
      const wasteNorm = node.waste / 100;
      for (let p = 0; p < nv.plaques.length; p++) {
        const threshold = 0.22 + p * 0.22;
        const pAlpha = Phaser.Math.Clamp((wasteNorm - threshold) * 2.6, 0, 0.96);
        nv.plaques[p].setAlpha(pAlpha);
        nv.plaques[p].rotation += dt * (p % 2 === 0 ? 0.25 : -0.2);
      }

      // Orbiting memory engram crystal when STM is present
      const engramAlpha = Phaser.Math.Clamp(node.engrams / 45, 0, 0.95);
      nv.engram.setAlpha(engramAlpha);
      const orbitAngle = this.elapsed * (s.mode === 'rem' ? 2.4 : 1.1) + i;
      nv.engram.setPosition(Math.cos(orbitAngle) * 38, Math.sin(orbitAngle) * 38);
      nv.engram.setScale(0.11 + (s.anchorRemainingH > 0 ? 0.04 : 0));
    }
  }
}
