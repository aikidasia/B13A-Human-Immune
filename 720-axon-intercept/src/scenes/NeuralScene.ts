import Phaser from 'phaser';
import {
  AXON_NODES,
  PlayfieldRect,
  SEGMENT_BLUEPRINTS,
  computePlayfieldRect,
  findNearestSegment,
  nodeToScreen,
  segmentPoint,
} from '../network';
import { AxonSimulation } from '../simulation';
import { FloatingCallout } from '../types';

interface SegmentVisuals {
  id: number;
  igSprites: Phaser.GameObjects.Image[];
  debrisSprite: Phaser.GameObjects.Image;
  hotspotSprite: Phaser.GameObjects.Image;
  glialSprite: Phaser.GameObjects.Image;
}

interface BloodCell {
  lane: 'top' | 'bottom';
  t: number;
  speed: number;
  offsetY: number;
  radius: number;
}

interface ActiveCallout {
  textObj: Phaser.GameObjects.Text;
  age: number;
  duration: number;
  startY: number;
}

interface InterceptAntibody {
  sprite: Phaser.GameObjects.Image;
  startX: number;
  startY: number;
  progress: number;
  speed: number;
}

export class NeuralScene extends Phaser.Scene {
  private sim!: AxonSimulation;
  private onSnapshot?: () => void;

  private bgImage!: Phaser.GameObjects.Image;
  private bloodGfx!: Phaser.GameObjects.Graphics;
  private axonGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;

  private cnsSprite!: Phaser.GameObjects.Image;
  private virusSprite!: Phaser.GameObjects.Image;
  private nodeLabels: Phaser.GameObjects.Text[] = [];
  private bloodLabels: Phaser.GameObjects.Text[] = [];
  private segmentVisuals: SegmentVisuals[] = [];
  private activeCallouts: ActiveCallout[] = [];
  private interceptSwarm: InterceptAntibody[] = [];

  private bloodCells: BloodCell[] = [];
  private hoveredSegmentId: number | null = null;
  private gamepadSegmentId = 0;
  private gamepadCooldown = 0;
  private animTime = 0;
  private playfield: PlayfieldRect = { x: 40, y: 100, width: 1200, height: 520 };
  private onResizeBound?: (gameSize: Phaser.Structs.Size) => void;

  constructor() {
    super({ key: 'NeuralScene' });
  }

  public bindSimulation(sim: AxonSimulation, onSnapshot: () => void): void {
    this.sim = sim;
    this.onSnapshot = onSnapshot;
  }

  public spawnCallout(callout: FloatingCallout): void {
    if (!this.scene || !this.scene.isActive()) return;
    const pt = segmentPoint(callout.segmentId, 0.5, this.playfield);
    const txt = this.add
      .text(pt.x, pt.y - 18, callout.text, {
        fontFamily: 'Chakra Petch, sans-serif',
        fontSize: '14px',
        fontStyle: 'bold',
        color: callout.color,
        stroke: '#060a18',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(40);
    this.activeCallouts.push({
      textObj: txt,
      age: 0,
      duration: 1.45,
      startY: pt.y - 18,
    });
  }

  public triggerInterceptSwarm(): void {
    if (!this.scene || !this.scene.isActive()) return;
    this.clearInterceptSwarm();
    const target = segmentPoint(this.sim.virus.segmentId, this.sim.virus.t, this.playfield);
    for (let i = 0; i < 14; i++) {
      const angle = (i / 14) * Math.PI * 2;
      const dist = 140 + (i % 3) * 55;
      const sx = target.x + Math.cos(angle) * dist;
      const sy = target.y + Math.sin(angle) * dist;
      const sp = this.add.image(sx, sy, 'antibody').setDepth(32).setScale(0.16);
      this.interceptSwarm.push({
        sprite: sp,
        startX: sx,
        startY: sy,
        progress: 0,
        speed: 1.15 + (i % 4) * 0.18,
      });
    }
  }

  public clearInterceptSwarm(): void {
    for (const item of this.interceptSwarm) {
      item.sprite.destroy();
    }
    this.interceptSwarm = [];
  }

  preload(): void {
    this.load.image('bg_neural', 'assets/bg_neural.png');
    this.load.image('virus', 'assets/sprites/virus.png');
    this.load.image('cns_core', 'assets/sprites/cns_core.png');
    this.load.image('antibody', 'assets/sprites/antibody.png');
    this.load.image('debris', 'assets/sprites/debris.png');
    this.load.image('inflammation', 'assets/sprites/inflammation.png');
    this.load.image('glial_shield', 'assets/sprites/glial_shield.png');
  }

  create(): void {
    this.activeCallouts = [];
    this.interceptSwarm = [];
    this.nodeLabels = [];
    this.bloodLabels = [];
    this.segmentVisuals = [];
    this.hoveredSegmentId = null;

    this.bgImage = this.add.image(0, 0, 'bg_neural').setOrigin(0.5).setDepth(0);
    this.bloodGfx = this.add.graphics().setDepth(2);
    this.axonGfx = this.add.graphics().setDepth(6);
    this.fxGfx = this.add.graphics().setDepth(26);

    // Bloodstream patrol visual particles (top and bottom peripheral vessels)
    this.bloodCells = [];
    for (let i = 0; i < 16; i++) {
      this.bloodCells.push({
        lane: i % 2 === 0 ? 'top' : 'bottom',
        t: (i / 16) % 1,
        speed: 0.045 + (i % 5) * 0.008,
        offsetY: ((i % 3) - 1) * 7,
        radius: 3.5 + (i % 3) * 1.3,
      });
    }

    // Subtle bloodstream labels reinforcing the biology concept
    const bStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Chakra Petch, sans-serif',
      fontSize: '11px',
      fontStyle: 'bold',
      color: '#a389c9',
      stroke: '#070a18',
      strokeThickness: 3,
    };
    this.bloodLabels.push(
      this.add.text(0, 0, 'BLOODSTREAM IMMUNE PATROLS (CANNOT ENTER AXON)', bStyle).setOrigin(0.5).setDepth(4).setAlpha(0.75)
    );

    // Create per-segment visual sprites
    for (const bp of SEGMENT_BLUEPRINTS) {
      const ig1 = this.add.image(0, 0, 'antibody').setDepth(18).setVisible(false);
      const ig2 = this.add.image(0, 0, 'antibody').setDepth(18).setVisible(false);
      const debris = this.add.image(0, 0, 'debris').setDepth(16).setVisible(false);
      const hotspot = this.add.image(0, 0, 'inflammation').setDepth(17).setVisible(false);
      const glial = this.add.image(0, 0, 'glial_shield').setDepth(12).setVisible(false);
      this.segmentVisuals.push({
        id: bp.id,
        igSprites: [ig1, ig2],
        debrisSprite: debris,
        hotspotSprite: hotspot,
        glialSprite: glial,
      });
    }

    // CNS / Blood-Brain Barrier Hub
    this.cnsSprite = this.add.image(0, 0, 'cns_core').setDepth(15);

    // Stealth Neurotropic Virus
    this.virusSprite = this.add.image(0, 0, 'virus').setDepth(24);

    // Key anatomical node labels
    const labelStyle: Phaser.Types.GameObjects.Text.TextStyle = {
      fontFamily: 'Chakra Petch, sans-serif',
      fontSize: '12px',
      fontStyle: 'bold',
      color: '#cfe3ff',
      stroke: '#060a18',
      strokeThickness: 4,
      align: 'center',
    };
    for (const node of AXON_NODES) {
      const show = node.kind === 'entry' || node.kind === 'ganglion' || node.kind === 'cns';
      const txt = this.add
        .text(
          0,
          0,
          node.kind === 'cns' ? 'CNS / BBB\n0 mm' : node.kind === 'entry' ? 'ENTRY SITE\n800 mm' : 'SPINAL GANGLION\n310 mm',
          labelStyle
        )
        .setOrigin(0.5)
        .setDepth(20)
        .setVisible(show);
      this.nodeLabels.push(txt);
    }

    // Pointer hover & click/tap to deploy targeted treatments on axon segments
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (this.sim?.screen !== 'playing') {
        this.hoveredSegmentId = null;
        return;
      }
      this.hoveredSegmentId = findNearestSegment(pointer.x, pointer.y, this.playfield, 46);
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.sim || this.sim.screen !== 'playing') return;
      const segId = findNearestSegment(pointer.x, pointer.y, this.playfield, 52);
      if (segId === null) return;
      this.hoveredSegmentId = segId;
      const selected = this.sim.selectedTreatment;
      if (this.sim.isGlobalTreatment(selected)) {
        // Smart contextual fallback if player clicks an axon while global tool was last pressed
        const seg = this.sim.segments[segId];
        if (seg.hotspotTimer > 0 || seg.debrisTimer > 0) {
          this.sim.deployTreatment('precision', segId);
        } else {
          this.sim.deployTreatment('immunoglobulin', segId);
        }
      } else {
        this.sim.deployTreatment(selected, segId);
      }
      this.onSnapshot?.();
    });

    this.applyLayout(this.scale.width, this.scale.height);
    this.onResizeBound = (size: Phaser.Structs.Size) => {
      this.applyLayout(size.width, size.height);
    };
    this.scale.on('resize', this.onResizeBound);

    this.events.once('shutdown', () => {
      if (this.onResizeBound) {
        this.scale.off('resize', this.onResizeBound);
      }
    });
  }

  private applyLayout(width: number, height: number): void {
    this.playfield = computePlayfieldRect(width, height);

    // Cover background seamlessly
    const bgScale = Math.max(width / 2048, height / 1024);
    this.bgImage.setPosition(width * 0.5, height * 0.5).setScale(bgScale);

    const unitScale = Math.max(0.55, Math.min(1.05, Math.min(width / 1280, height / 720)));
    const cnsPos = nodeToScreen(AXON_NODES[7], this.playfield);
    this.cnsSprite.setPosition(cnsPos.x, cnsPos.y).setScale(0.3 * unitScale);

    // Position anatomical labels
    for (let i = 0; i < AXON_NODES.length; i++) {
      const node = AXON_NODES[i];
      const pos = nodeToScreen(node, this.playfield);
      const lbl = this.nodeLabels[i];
      if (!lbl.visible) continue;
      const yOffset = node.kind === 'cns' ? 68 * unitScale : 44 * unitScale;
      lbl.setPosition(pos.x, pos.y + yOffset);
      lbl.setFontSize(height < 460 ? '10px' : '12px');
    }

    // Bloodstream patrol banner
    this.bloodLabels[0]?.setPosition(
      this.playfield.x + this.playfield.width * 0.42,
      this.playfield.y + 12
    );
  }

  update(_time: number, deltaMs: number): void {
    if (!this.sim) return;
    const dt = Math.min(deltaMs / 1000, 0.05);
    this.animTime += dt;

    if (this.sim.screen === 'playing') {
      this.pollGamepad(dt);
      this.sim.step(dt);
      this.onSnapshot?.();
    } else if (this.sim.screen === 'title') {
      // Gentle background animation on title screen
    }

    this.drawBloodstream(dt);
    this.drawAxonNetwork();
    this.updateSprites(dt);
    this.updateCallouts(dt);
  }

  private pollGamepad(dt: number): void {
    if (this.gamepadCooldown > 0) {
      this.gamepadCooldown -= dt;
      return;
    }
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad) return;

    const axisX = pad.axes[0] ?? 0;
    if (axisX > 0.5 || pad.buttons[15]?.pressed) {
      this.gamepadSegmentId = (this.gamepadSegmentId + 1) % SEGMENT_BLUEPRINTS.length;
      this.hoveredSegmentId = this.gamepadSegmentId;
      this.gamepadCooldown = 0.2;
    } else if (axisX < -0.5 || pad.buttons[14]?.pressed) {
      this.gamepadSegmentId =
        (this.gamepadSegmentId - 1 + SEGMENT_BLUEPRINTS.length) % SEGMENT_BLUEPRINTS.length;
      this.hoveredSegmentId = this.gamepadSegmentId;
      this.gamepadCooldown = 0.2;
    } else if (pad.buttons[0]?.pressed) {
      this.sim.deployTreatment(this.sim.selectedTreatment, this.gamepadSegmentId);
      this.gamepadCooldown = 0.25;
    } else if (pad.buttons[4]?.pressed || pad.buttons[5]?.pressed) {
      const order = ['immunoglobulin', 'vaccine', 'precision', 'suppress', 'glial'] as const;
      const idx = order.indexOf(this.sim.selectedTreatment);
      const next = pad.buttons[5]?.pressed
        ? (idx + 1) % order.length
        : (idx - 1 + order.length) % order.length;
      this.sim.selectTreatment(order[next]);
      this.gamepadCooldown = 0.22;
    }
  }

  private drawBloodstream(dt: number): void {
    const g = this.bloodGfx;
    g.clear();

    const topY = this.playfield.y + 12;
    const botY = this.playfield.y + this.playfield.height - 10;

    // Translucent outer capillary channels
    g.lineStyle(22, 0x3b1846, 0.24);
    g.beginPath();
    g.moveTo(0, topY);
    g.lineTo(this.scale.width, topY);
    g.moveTo(0, botY);
    g.lineTo(this.scale.width, botY);
    g.strokePath();

    // Drifting standard immune cells inside bloodstream (cannot cross into axons)
    for (const c of this.bloodCells) {
      c.t = (c.t + c.speed * dt) % 1;
      const x = c.t * this.scale.width;
      const y = (c.lane === 'top' ? topY : botY) + c.offsetY + Math.sin(this.animTime * 2 + c.t * 12) * 2.5;
      g.fillStyle(0x9f7aea, 0.36);
      g.fillCircle(x, y, c.radius * 1.45);
      g.fillStyle(0xd6bcfa, 0.58);
      g.fillCircle(x, y, c.radius * 0.72);
    }
  }

  private drawAxonNetwork(): void {
    const g = this.axonGfx;
    const fx = this.fxGfx;
    g.clear();
    fx.clear();

    const isTargetedTool = !this.sim.isGlobalTreatment(this.sim.selectedTreatment);

    for (const seg of this.sim.segments) {
      const bp = SEGMENT_BLUEPRINTS[seg.id];
      const a = nodeToScreen(AXON_NODES[bp.from], this.playfield);
      const b = nodeToScreen(AXON_NODES[bp.to], this.playfield);
      const isHovered = this.hoveredSegmentId === seg.id && this.sim.screen === 'playing';
      const isVirusSeg = this.sim.virus.segmentId === seg.id;

      // Outer indigo-cyan neural glow
      g.lineStyle(isHovered ? 22 : 16, isHovered ? 0x38e8ff : 0x3b5bdb, isHovered ? 0.34 : 0.2);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.strokePath();

      // Glial protective coating aura
      if (seg.glialTimer > 0) {
        g.lineStyle(18, 0x2ee6a6, 0.35 + Math.sin(this.animTime * 4) * 0.08);
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.strokePath();
      }

      // Inflammation red warning glow
      if (seg.hotspotTimer > 0) {
        g.lineStyle(18, 0xff476f, 0.34 + Math.sin(this.animTime * 8) * 0.14);
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.strokePath();
      }

      // Immunoglobulin cyan binding glow
      if (seg.igTimer > 0) {
        g.lineStyle(14, 0x38e8ff, 0.42);
        g.beginPath();
        g.moveTo(a.x, a.y);
        g.lineTo(b.x, b.y);
        g.strokePath();
      }

      // Core pulsing silver axon conduit
      const coreColor = isVirusSeg ? 0xe6d8ff : 0xb8d4ff;
      g.lineStyle(5, coreColor, 0.85);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.strokePath();

      // Inner crisp white-silver filament
      g.lineStyle(1.8, 0xffffff, 0.85);
      g.beginPath();
      g.moveTo(a.x, a.y);
      g.lineTo(b.x, b.y);
      g.strokePath();

      // Action potential silver nerve impulse traveling along the axon
      const pulseT = (this.animTime * 0.55 + seg.id * 0.23) % 1;
      const px = a.x + (b.x - a.x) * pulseT;
      const py = a.y + (b.y - a.y) * pulseT;
      g.fillStyle(0xe8f6ff, 0.92);
      g.fillCircle(px, py, 3.6);
      g.fillStyle(0x74c0fc, 0.35);
      g.fillCircle(px, py, 8.5);

      // Subtle clickable target ring at segment midpoint when hovered or relevant
      if (isHovered && isTargetedTool) {
        const mx = (a.x + b.x) * 0.5;
        const my = (a.y + b.y) * 0.5;
        fx.lineStyle(2, 0x38e8ff, 0.85);
        fx.strokeCircle(mx, my, 24 + Math.sin(this.animTime * 6) * 3);
      }
    }

    // Draw anatomical synapse nodes
    for (const node of AXON_NODES) {
      if (node.kind === 'cns') continue;
      const p = nodeToScreen(node, this.playfield);
      const r = node.kind === 'ganglion' ? 14 : node.kind === 'entry' ? 13 : 9;
      g.fillStyle(0x16244f, 1);
      g.fillCircle(p.x, p.y, r);
      g.lineStyle(2.5, node.kind === 'entry' ? 0xff6b8b : 0xa5d8ff, 0.95);
      g.strokeCircle(p.x, p.y, r);
      g.fillStyle(0xffffff, 0.85);
      g.fillCircle(p.x, p.y, r * 0.32);
    }

    // Global Immune Suppression violet calming field
    if (this.sim.suppressTimer > 0) {
      fx.lineStyle(3, 0xb388ff, 0.45);
      fx.strokeRoundedRect(
        this.playfield.x,
        this.playfield.y,
        this.playfield.width,
        this.playfield.height,
        18
      );
    }

    // Danger ring around CNS when virus gets close
    if (this.sim.virus.distanceMm <= 240 && this.sim.screen === 'playing') {
      const cnsPos = nodeToScreen(AXON_NODES[7], this.playfield);
      const pulse = 54 + Math.sin(this.animTime * 9) * 8;
      fx.lineStyle(3, 0xff476f, 0.72);
      fx.strokeCircle(cnsPos.x, cnsPos.y, pulse);
    }
  }

  private updateSprites(dt: number): void {
    const unitScale = Math.max(
      0.52,
      Math.min(1.0, Math.min(this.scale.width / 1280, this.scale.height / 720))
    );

    // Gentle CNS crystalline barrier rotation
    this.cnsSprite.rotation = Math.sin(this.animTime * 0.65) * 0.08;

    // Virus sprite along its current axon segment
    const vp = segmentPoint(this.sim.virus.segmentId, this.sim.virus.t, this.playfield);
    const wiggle = Math.sin(this.animTime * 7.5) * 3.5;
    const perpX = -Math.sin(vp.angle) * wiggle;
    const perpY = Math.cos(vp.angle) * wiggle;

    this.virusSprite
      .setPosition(vp.x + perpX, vp.y + perpY)
      .setRotation(vp.angle)
      .setScale((this.sim.virus.intercepted ? 0.12 : 0.24) * unitScale);

    // Subtle crimson stealth aura around virus
    if (!this.sim.virus.intercepted) {
      this.fxGfx.lineStyle(
        2,
        this.sim.virus.slowedByIg ? 0x38e8ff : 0xff476f,
        0.55 + Math.sin(this.animTime * 8) * 0.25
      );
      this.fxGfx.strokeCircle(vp.x + perpX, vp.y + perpY, 24 * unitScale);
    }

    // Segment status sprites (IG antibodies, debris jams, inflammation hotspots, glial shields)
    for (const vis of this.segmentVisuals) {
      const seg = this.sim.segments[vis.id];
      const mid = segmentPoint(seg.id, 0.5, this.playfield);

      // Glial coating ring
      if (seg.glialTimer > 0) {
        vis.glialSprite
          .setVisible(true)
          .setPosition(mid.x, mid.y)
          .setScale(0.24 * unitScale)
          .setAlpha(0.75 + Math.sin(this.animTime * 3.5) * 0.12)
          .setRotation(this.animTime * 0.4);
      } else {
        vis.glialSprite.setVisible(false);
      }

      // Cellular debris jam
      if (seg.debrisTimer > 0) {
        const dp = segmentPoint(seg.id, 0.58, this.playfield);
        vis.debrisSprite
          .setVisible(true)
          .setPosition(dp.x, dp.y)
          .setScale(0.21 * unitScale)
          .setRotation(Math.sin(this.animTime * 1.4 + seg.id) * 0.16);
      } else {
        vis.debrisSprite.setVisible(false);
      }

      // Inflammation hotspot
      if (seg.hotspotTimer > 0) {
        const hp = segmentPoint(seg.id, 0.42, this.playfield);
        const pulse = (0.21 + Math.sin(this.animTime * 7 + seg.id) * 0.025) * unitScale;
        vis.hotspotSprite
          .setVisible(true)
          .setPosition(hp.x, hp.y)
          .setScale(pulse)
          .setRotation(this.animTime * 0.65);
      } else {
        vis.hotspotSprite.setVisible(false);
      }

      // Immunoglobulin orbiting antibodies
      if (seg.igTimer > 0) {
        vis.igSprites.forEach((sp, idx) => {
          const orbitT = this.animTime * 2.4 + idx * Math.PI + seg.id;
          const r = 18 * unitScale;
          sp.setVisible(true)
            .setPosition(mid.x + Math.cos(orbitT) * r, mid.y + Math.sin(orbitT) * r)
            .setScale(0.14 * unitScale)
            .setRotation(orbitT + Math.PI * 0.5);
        });
      } else {
        vis.igSprites.forEach((sp) => sp.setVisible(false));
      }
    }

    // Victory antibody intercept swarm
    if (this.interceptSwarm.length > 0) {
      const target = segmentPoint(this.sim.virus.segmentId, this.sim.virus.t, this.playfield);
      for (const ab of this.interceptSwarm) {
        ab.progress = Math.min(1, ab.progress + dt * ab.speed);
        const ease = 1 - Math.pow(1 - ab.progress, 3);
        const x = ab.startX + (target.x - ab.startX) * ease;
        const y = ab.startY + (target.y - ab.startY) * ease;
        ab.sprite
          .setPosition(x, y)
          .setRotation(Math.atan2(target.y - ab.startY, target.x - ab.startX) + Math.PI * 0.5)
          .setScale(0.15 * unitScale);
      }
    }
  }

  private updateCallouts(dt: number): void {
    for (let i = this.activeCallouts.length - 1; i >= 0; i--) {
      const c = this.activeCallouts[i];
      c.age += dt;
      const p = c.age / c.duration;
      if (p >= 1) {
        c.textObj.destroy();
        this.activeCallouts.splice(i, 1);
      } else {
        c.textObj.y = c.startY - p * 34;
        c.textObj.setAlpha(1 - Math.pow(p, 2));
      }
    }
  }
}
