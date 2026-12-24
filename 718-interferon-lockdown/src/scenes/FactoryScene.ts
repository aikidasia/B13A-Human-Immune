import Phaser from 'phaser';
import EventEmitter from 'eventemitter3';
import {
  BeamEffect,
  EdgeConfig,
  GameScreen,
  HudSnapshot,
  RogueEnzyme,
  RnaPacket,
  RuntimeNode,
  SectorConfig,
} from '../types';
import { SECTORS } from '../levels';
import { GameAudio } from '../audio';

const LOCKDOWN_COST = 20;
const LOCKDOWN_DURATION = 9.5;
const SEAL_RECEPTOR_COST = 15;
const SEAL_RECEPTOR_DURATION = 9.5;
const ALARM_COST = 55;
const ALARM_DURATION = 5.5;
const MAX_IFN = 100;

interface FloatingText {
  text: Phaser.GameObjects.Text;
  vy: number;
  life: number;
  maxLife: number;
}

interface ShockRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: number;
  life: number;
  maxLife: number;
}

export class FactoryScene extends Phaser.Scene {
  private bus!: EventEmitter;
  private audio!: GameAudio;
  private onSaveBest!: (score: number) => void;

  // Game state
  private screen: GameScreen = 'title';
  private sectorIndex = 0;
  private sector!: SectorConfig;
  private score = 0;
  private bestScore = 0;
  private ifnEnergy = 75;
  private breachesRemaining = 5;
  private breachTimer = 2.0;
  private enzymeTimer = 8.0;
  private alarmActiveSec = 0;
  private elapsedTime = 0;
  private hudEmitAccum = 0;
  private nextEntityId = 1;

  // Entities
  private nodes: RuntimeNode[] = [];
  private nodeMap = new Map<string, RuntimeNode>();
  private edges: EdgeConfig[] = [];
  private adjacency = new Map<string, string[]>();
  private rnaPackets: RnaPacket[] = [];
  private enzymes: RogueEnzyme[] = [];
  private beams: BeamEffect[] = [];
  private rings: ShockRing[] = [];
  private floaters: FloatingText[] = [];

  // Visuals
  private bgImage!: Phaser.GameObjects.Image;
  private conveyorGfx!: Phaser.GameObjects.Graphics;
  private overlayGfx!: Phaser.GameObjects.Graphics;
  private fxGfx!: Phaser.GameObjects.Graphics;
  private nodeSprites = new Map<string, Phaser.GameObjects.Sprite>();
  private nodeLabels = new Map<string, Phaser.GameObjects.Text>();
  private rnaSprites = new Map<number, Phaser.GameObjects.Image>();
  private enzymeSprites = new Map<number, Phaser.GameObjects.Image>();

  // Layout & input
  private nodeDisplaySize = 74;
  private selectedNodeIndex = 0;
  private reticlePulse = 0;
  private gamepadCooldown = 0;
  private pointerWorld = { x: 0, y: 0 };
  private resizeBound = (size: Phaser.Structs.Size) => this.handleResize(size.width, size.height);

  constructor() {
    super('FactoryScene');
  }

  public configure(
    bus: EventEmitter,
    audio: GameAudio,
    initialBest: number,
    onSaveBest: (score: number) => void,
  ): void {
    this.bus = bus;
    this.audio = audio;
    this.bestScore = initialBest;
    this.onSaveBest = onSaveBest;
  }

  public preload(): void {
    this.load.image('cell_factory_bg', 'assets/backgrounds/cell_factory_bg.png');
    this.load.spritesheet('cell_states', 'assets/sprites/cell_states_4x1.png', {
      frameWidth: 512,
      frameHeight: 512,
    });
    this.load.spritesheet('security_node_states', 'assets/sprites/security_node_states_2x1.png', {
      frameWidth: 256,
      frameHeight: 256,
    });
    this.load.image('receptor_gate', 'assets/sprites/receptor_gate.png');
    this.load.image('rna_strand', 'assets/sprites/rna_strand.png');
    this.load.image('rogue_enzyme', 'assets/sprites/rogue_enzyme.png');
  }

  public create(): void {
    // Reset per-run state and visual maps cleanly on create/restart
    this.score = 0;
    this.elapsedTime = 0;
    this.hudEmitAccum = 0;
    this.nextEntityId = 1;
    this.nodeSprites.clear();
    this.nodeLabels.clear();
    this.rnaSprites.clear();
    this.enzymeSprites.clear();
    this.floaters = [];
    this.beams = [];
    this.rings = [];

    // Background image
    this.bgImage = this.add.image(0, 0, 'cell_factory_bg').setOrigin(0.5, 0.5).setDepth(0);
    this.bgImage.setTint(0xcad8ee);

    // Layered graphics
    this.conveyorGfx = this.add.graphics().setDepth(2);
    this.overlayGfx = this.add.graphics().setDepth(12);
    this.fxGfx = this.add.graphics().setDepth(20);

    // Load Sector 0 behind the title screen so the live cellular factory is immediately visible
    this.loadSector(0, 'title');

    // Pointer input
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.audio?.unlockAndStartBgm();
      this.pointerWorld.x = pointer.x;
      this.pointerWorld.y = pointer.y;
      if (this.screen !== 'playing') return;
      this.handleWorldTap(pointer.x, pointer.y);
    });

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      this.pointerWorld.x = pointer.x;
      this.pointerWorld.y = pointer.y;
    });

    // Keyboard controls
    this.input.keyboard?.on('keydown', (ev: KeyboardEvent) => {
      if (ev.code === 'KeyM') {
        this.toggleMute();
        return;
      }
      if (ev.code === 'KeyP' || ev.code === 'Escape') {
        if (this.screen === 'playing' || this.screen === 'paused') {
          this.togglePause();
        }
        return;
      }
      if (this.screen === 'title' && (ev.code === 'Enter' || ev.code === 'Space')) {
        this.startMission();
        return;
      }
      if (this.screen !== 'playing') return;

      if (ev.code === 'KeyE' || ev.code === 'KeyQ') {
        this.triggerOverdriveAlarm();
        return;
      }
      if (ev.code === 'ArrowRight' || ev.code === 'KeyD') this.moveReticle(1, 0);
      else if (ev.code === 'ArrowLeft' || ev.code === 'KeyA') this.moveReticle(-1, 0);
      else if (ev.code === 'ArrowDown' || ev.code === 'KeyS') this.moveReticle(0, 1);
      else if (ev.code === 'ArrowUp' || ev.code === 'KeyW') this.moveReticle(0, -1);
      else if (ev.code === 'Space' || ev.code === 'Enter') {
        this.activateSelectedNode();
      }
    });

    this.handleResize(this.scale.width, this.scale.height);
    this.scale.on('resize', this.resizeBound);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off('resize', this.resizeBound);
    });

    this.emitHud();
  }

  public startMission(): void {
    this.audio?.unlockAndStartBgm();
    this.audio?.play('click');
    this.score = 0;
    this.loadSector(0, 'playing');
    this.bus?.emit('amberFlash', 'off');
    this.bus?.emit('banner', { text: `SECTOR 01: ${this.sector.name.toUpperCase()}`, tone: 'amber' });
    this.emitHud();
  }

  public nextSector(): void {
    this.audio?.unlockAndStartBgm();
    this.audio?.play('click');
    this.bus?.emit('amberFlash', 'off');
    const nextIdx = this.sectorIndex + 1;
    if (nextIdx >= SECTORS.length) {
      this.startMission();
      return;
    }
    this.loadSector(nextIdx, 'playing');
    this.bus?.emit('banner', {
      text: `SECTOR 0${nextIdx + 1}: ${this.sector.name.toUpperCase()}`,
      tone: 'amber',
    });
    this.emitHud();
  }

  public retrySector(): void {
    this.audio?.unlockAndStartBgm();
    this.audio?.play('click');
    this.bus?.emit('amberFlash', 'off');
    this.loadSector(this.sectorIndex, 'playing');
    this.bus?.emit('banner', { text: `RETRYING ${this.sector.name.toUpperCase()}`, tone: 'amber' });
    this.emitHud();
  }

  public selectSector(index: number): void {
    const clamped = Phaser.Math.Clamp(index, 0, SECTORS.length - 1);
    this.bus?.emit('amberFlash', 'off');
    this.loadSector(clamped, 'playing');
    this.emitHud();
  }

  public togglePause(): void {
    if (this.screen === 'playing') {
      this.screen = 'paused';
      this.audio?.play('click');
      this.emitHud();
    } else if (this.screen === 'paused') {
      this.screen = 'playing';
      this.audio?.play('click');
      this.emitHud();
    }
  }

  public setPaused(paused: boolean): void {
    if (paused && this.screen === 'playing') {
      this.screen = 'paused';
      this.emitHud();
    } else if (!paused && this.screen === 'paused') {
      this.screen = 'playing';
      this.emitHud();
    }
  }

  public toggleMute(): void {
    this.audio?.toggleMute();
    this.emitHud();
  }

  public triggerOverdriveAlarm(): void {
    if (this.screen !== 'playing') return;
    if (this.ifnEnergy < ALARM_COST || this.alarmActiveSec > 0) return;

    this.ifnEnergy -= ALARM_COST;
    this.alarmActiveSec = ALARM_DURATION;
    this.audio?.play('lockdown', { volume: 0.9 });
    this.bus?.emit('amberFlash', 'throb');
    this.bus?.emit('banner', { text: 'INTERFERON WARNING ALARM • SYNTHESIS SLOWED!', tone: 'amber' });

    // Reduce viral load in all hijacked cells and emit golden shockwaves from all active security nodes
    for (const n of this.nodes) {
      if (n.kind === 'security' && !n.jammed) {
        this.spawnRing(n.x, n.y, this.nodeDisplaySize * 2.4, 0xffb830, 0.75);
      }
      if (n.kind === 'cell' && n.state === 'hijacked') {
        n.viralLoad = Math.max(0, n.viralLoad - 22);
        n.alarmGlow = 1.0;
        if (n.viralLoad <= 0.1) {
          this.cureHijackedCell(n);
        }
      }
    }
    this.emitHud();
  }

  public getPublicState() {
    const lysedCount = this.nodes.filter((n) => n.kind === 'cell' && n.state === 'lysed').length;
    const hijackedCount = this.nodes.filter((n) => n.kind === 'cell' && n.state === 'hijacked').length;
    const lockedCount = this.nodes.filter((n) => n.kind === 'cell' && n.state === 'locked').length;
    const selected = this.nodes[this.selectedNodeIndex] ?? this.nodes[0];
    return {
      screen: this.screen,
      score: this.score,
      lives: Math.max(0, (this.sector?.maxLysisAllowed ?? 3) - lysedCount),
      sector: this.sectorIndex + 1,
      ifnEnergy: Math.round(this.ifnEnergy),
      hijackedCount,
      lockedCount,
      lysedCount,
      breachesRemaining: this.breachesRemaining,
      player: {
        x: Math.round(selected?.x ?? this.scale.width * 0.5),
        y: Math.round(selected?.y ?? this.scale.height * 0.5),
      },
    };
  }

  public sim(seconds: number): void {
    const step = 1 / 60;
    let remaining = Math.max(0, seconds);
    while (remaining > 0.0001) {
      const dt = Math.min(step, remaining);
      this.simStep(dt);
      remaining -= dt;
    }
    this.renderFrame();
    this.emitHud();
  }

  private clearDynamicVisuals(): void {
    for (const s of this.nodeSprites.values()) s.destroy();
    this.nodeSprites.clear();
    for (const t of this.nodeLabels.values()) t.destroy();
    this.nodeLabels.clear();
    for (const s of this.rnaSprites.values()) s.destroy();
    this.rnaSprites.clear();
    for (const s of this.enzymeSprites.values()) s.destroy();
    this.enzymeSprites.clear();
    for (const f of this.floaters) f.text.destroy();
    this.floaters = [];
    this.beams = [];
    this.rings = [];
  }

  private loadSector(index: number, nextScreen: GameScreen): void {
    this.clearDynamicVisuals();
    this.sectorIndex = index;
    this.sector = SECTORS[index];
    this.screen = nextScreen;
    this.ifnEnergy = this.sector.startIfn;
    this.breachesRemaining = this.sector.totalBreaches;
    this.breachTimer = 2.4;
    this.enzymeTimer = this.sector.enzymeIntervalSec * 0.85;
    this.alarmActiveSec = 0;

    this.nodes = [];
    this.nodeMap.clear();
    this.edges = this.sector.edges.slice();
    this.adjacency.clear();
    this.rnaPackets = [];
    this.enzymes = [];

    for (const cfg of this.sector.nodes) {
      const node: RuntimeNode = {
        id: cfg.id,
        kind: cfg.kind,
        nx: cfg.nx,
        ny: cfg.ny,
        x: 0,
        y: 0,
        state: cfg.startHijacked ? 'hijacked' : 'healthy',
        viralLoad: cfg.startHijacked ? (cfg.initialViralLoad ?? 22) : 0,
        lockTimer: 0,
        lockDuration: LOCKDOWN_DURATION,
        spreadTimer: this.sector.viralSpreadCooldown * 0.85,
        jammed: false,
        sealTimer: 0,
        sealDuration: SEAL_RECEPTOR_DURATION,
        pulsePhase: Math.random() * Math.PI * 2,
        alarmGlow: 0,
      };
      this.nodes.push(node);
      this.nodeMap.set(node.id, node);
      this.adjacency.set(node.id, []);

      let sprite: Phaser.GameObjects.Sprite;
      if (node.kind === 'cell') {
        sprite = this.add.sprite(0, 0, 'cell_states', node.state === 'hijacked' ? 1 : 0);
      } else if (node.kind === 'security') {
        sprite = this.add.sprite(0, 0, 'security_node_states', 0);
      } else {
        sprite = this.add.sprite(0, 0, 'receptor_gate');
      }
      sprite.setOrigin(0.5, 0.5).setDepth(6);
      this.nodeSprites.set(node.id, sprite);

      const label = this.add
        .text(0, 0, '', {
          fontFamily: 'ChakraPetch, sans-serif',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#eef7ff',
          stroke: '#040812',
          strokeThickness: 4,
        })
        .setOrigin(0.5, 0.5)
        .setDepth(14);
      this.nodeLabels.set(node.id, label);
    }

    for (const e of this.edges) {
      this.adjacency.get(e.from)?.push(e.to);
      this.adjacency.get(e.to)?.push(e.from);
    }

    // Default keyboard reticle to first hijacked cell or first cell
    const firstHijackedIdx = this.nodes.findIndex((n) => n.state === 'hijacked');
    this.selectedNodeIndex = firstHijackedIdx >= 0 ? firstHijackedIdx : 0;

    this.layoutGrid(this.scale.width, this.scale.height);
    this.renderFrame();
  }

  private handleResize(w: number, h: number): void {
    if (!this.bgImage || w <= 0 || h <= 0) return;

    // Cover background cleanly
    const bgScale = Math.max(w / this.bgImage.width, h / this.bgImage.height);
    this.bgImage.setPosition(w * 0.5, h * 0.5).setScale(bgScale);

    this.layoutGrid(w, h);
    this.renderFrame();
  }

  private layoutGrid(w: number, h: number): void {
    const topSafe = h < 450 ? 64 : 84;
    const bottomSafe = h < 450 ? 54 : 76;
    const sideSafe = Math.max(46, w * 0.065);

    const playW = Math.max(220, w - sideSafe * 2);
    const playH = Math.max(160, h - topSafe - bottomSafe);

    // Compute clean node size based on viewport dimensions
    this.nodeDisplaySize = Phaser.Math.Clamp(Math.min(playW * 0.105, playH * 0.17), 48, 86);

    for (const node of this.nodes) {
      node.x = sideSafe + node.nx * playW;
      node.y = topSafe + node.ny * playH;

      const sprite = this.nodeSprites.get(node.id);
      if (sprite) {
        sprite.setPosition(node.x, node.y);
        const target =
          node.kind === 'security'
            ? this.nodeDisplaySize * 1.28
            : node.kind === 'receptor'
              ? this.nodeDisplaySize * 0.94
              : this.nodeDisplaySize * 1.92;
        sprite.setDisplaySize(target, target);
      }

      const label = this.nodeLabels.get(node.id);
      if (label) {
        label.setPosition(node.x, node.y + this.nodeDisplaySize * 0.64);
      }
    }
  }

  public update(_time: number, delta: number): void {
    const dt = Math.min(delta / 1000, 0.05);
    this.pollGamepad(dt);
    this.simStep(dt);
    this.renderFrame();

    this.hudEmitAccum += dt;
    if (this.hudEmitAccum >= 0.08) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private simStep(dt: number): void {
    this.elapsedTime += dt;
    this.reticlePulse += dt * 4.2;

    // Animate visual effects even when not actively playing
    for (let i = this.beams.length - 1; i >= 0; i--) {
      this.beams[i].life -= dt;
      if (this.beams[i].life <= 0) this.beams.splice(i, 1);
    }
    for (let i = this.rings.length - 1; i >= 0; i--) {
      this.rings[i].life -= dt;
      const p = 1 - this.rings[i].life / this.rings[i].maxLife;
      this.rings[i].radius = this.rings[i].maxRadius * Phaser.Math.Easing.Cubic.Out(p);
      if (this.rings[i].life <= 0) this.rings.splice(i, 1);
    }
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

    if (this.screen !== 'playing') return;

    if (this.alarmActiveSec > 0) {
      this.alarmActiveSec = Math.max(0, this.alarmActiveSec - dt);
    }

    // Regenerate IFN Energy from healthy cells + active security relays
    let regenRate = 3.2;
    for (const n of this.nodes) {
      n.pulsePhase += dt * 2.5;
      if (n.alarmGlow > 0) n.alarmGlow = Math.max(0, n.alarmGlow - dt * 1.4);

      if (n.kind === 'cell' && n.state === 'healthy') regenRate += 0.65;
      if (n.kind === 'security' && !n.jammed) regenRate += 1.65;
    }
    this.ifnEnergy = Math.min(MAX_IFN, this.ifnEnergy + regenRate * dt);

    // Spawn RNA breaches from unsealed outer receptors
    if (this.breachesRemaining > 0) {
      this.breachTimer -= dt;
      if (this.breachTimer <= 0) {
        const unsealed = this.nodes.filter((n) => n.kind === 'receptor' && n.sealTimer <= 0);
        if (unsealed.length > 0) {
          const gate = unsealed[Math.floor(Math.random() * unsealed.length)];
          const targets = this.adjacency.get(gate.id) ?? [];
          const validTargets = targets.filter((tid) => {
            const tn = this.nodeMap.get(tid);
            return tn && tn.state !== 'lysed';
          });
          if (validTargets.length > 0) {
            const destId = validTargets[Math.floor(Math.random() * validTargets.length)];
            this.spawnRnaPacket(gate.id, destId);
            this.breachesRemaining -= 1;
            this.breachTimer = this.sector.breachIntervalSec * (0.85 + Math.random() * 0.3);
          } else {
            this.breachesRemaining -= 1;
            this.breachTimer = 1.5;
          }
        } else {
          // All receptors currently sealed — delay next breach slightly!
          this.breachTimer = 1.4;
        }
      }
    }

    // Spawn Rogue Mutated Enzymes along conveyor tracks to jam active security nodes or locked cells
    this.enzymeTimer -= dt;
    if (this.enzymeTimer <= 0 && this.enzymes.length < 2) {
      this.trySpawnRogueEnzyme();
      this.enzymeTimer = this.sector.enzymeIntervalSec * (0.85 + Math.random() * 0.35);
    }

    // Update Nodes
    const alarmSlowMult = this.alarmActiveSec > 0 ? 0.38 : 1.0;

    for (const node of this.nodes) {
      if (node.kind === 'receptor' && node.sealTimer > 0) {
        node.sealTimer = Math.max(0, node.sealTimer - dt);
      }

      if (node.kind !== 'cell') continue;

      if (node.state === 'locked') {
        node.lockTimer -= dt;
        // Starve viral replication rapidly during Interferon Lockdown!
        if (node.viralLoad > 0) {
          node.viralLoad = Math.max(0, node.viralLoad - 26 * dt);
          if (node.viralLoad <= 0.1) {
            node.viralLoad = 0;
            this.score += 150;
            this.ifnEnergy = Math.min(MAX_IFN, this.ifnEnergy + 12);
            this.spawnFloater(node.x, node.y - 26, 'VIRUS STARVED +150', '#ffb830');
            this.audio?.play('purge', { rate: 1.15 });
          }
        }
        if (node.lockTimer <= 0) {
          node.lockTimer = 0;
          node.state = node.viralLoad > 0 ? 'hijacked' : 'healthy';
        }
      } else if (node.state === 'hijacked') {
        // Check if an adjacent cell is locked down -> Interferon neighbor slowdown bonus
        const neighbors = this.adjacency.get(node.id) ?? [];
        const hasLockedNeighbor = neighbors.some((id) => this.nodeMap.get(id)?.state === 'locked');
        const neighborSlow = hasLockedNeighbor ? 0.68 : 1.0;

        node.viralLoad += this.sector.viralGrowRate * alarmSlowMult * neighborSlow * dt;

        // Periodically emit viral RNA strand to a neighboring cell
        node.spreadTimer -= dt * alarmSlowMult * neighborSlow;
        if (node.spreadTimer <= 0) {
          node.spreadTimer = this.sector.viralSpreadCooldown * (0.9 + Math.random() * 0.25);
          const candidates = neighbors.filter((id) => {
            const nb = this.nodeMap.get(id);
            return nb && nb.kind === 'cell' && nb.state !== 'lysed';
          });
          if (candidates.length > 0) {
            // Prefer healthy neighbors
            const healthy = candidates.filter((id) => this.nodeMap.get(id)?.state === 'healthy');
            const pool = healthy.length > 0 ? healthy : candidates;
            const destId = pool[Math.floor(Math.random() * pool.length)];
            this.spawnRnaPacket(node.id, destId);
          }
        }

        // Cell Lysis!
        if (node.viralLoad >= 100) {
          this.triggerCellLysis(node);
        }
      }
    }

    // Update RNA Packets
    const rnaSpeedMult = this.alarmActiveSec > 0 ? 0.45 : 1.0;
    for (let i = this.rnaPackets.length - 1; i >= 0; i--) {
      const pkt = this.rnaPackets[i];
      if (!pkt.alive) {
        this.destroyRnaPacket(i);
        continue;
      }
      pkt.progress += pkt.speed * rnaSpeedMult * dt;
      if (pkt.progress >= 1) {
        this.onRnaArrive(pkt);
        this.destroyRnaPacket(i);
      }
    }

    // Update Rogue Enzymes
    for (let i = this.enzymes.length - 1; i >= 0; i--) {
      const enz = this.enzymes[i];
      if (!enz.alive) {
        this.destroyEnzyme(i);
        continue;
      }
      enz.wobblePhase += dt * 11;
      enz.progress += enz.speed * dt;
      if (enz.progress >= 1) {
        this.onEnzymeStep(enz, i);
      }
    }

    this.checkWinLoss();
  }

  private spawnRnaPacket(fromId: string, toId: string): void {
    const id = this.nextEntityId++;
    const pkt: RnaPacket = {
      id,
      fromId,
      toId,
      progress: 0,
      speed: this.sector.rnaSpeed,
      alive: true,
    };
    this.rnaPackets.push(pkt);

    const img = this.add.image(0, 0, 'rna_strand').setOrigin(0.5, 0.5).setDepth(10);
    const scale = (this.nodeDisplaySize * 0.68) / 256;
    img.setScale(scale);
    this.rnaSprites.set(id, img);
  }

  private destroyRnaPacket(index: number): void {
    const pkt = this.rnaPackets[index];
    this.rnaSprites.get(pkt.id)?.destroy();
    this.rnaSprites.delete(pkt.id);
    this.rnaPackets.splice(index, 1);
  }

  private onRnaArrive(pkt: RnaPacket): void {
    const dest = this.nodeMap.get(pkt.toId);
    if (!dest || dest.kind !== 'cell' || dest.state === 'lysed') return;

    if (dest.state === 'locked') {
      // Blocked by Interferon firewall!
      this.spawnRing(dest.x, dest.y, this.nodeDisplaySize * 0.9, 0xffb830, 0.4);
      this.spawnFloater(dest.x, dest.y - 22, 'BLOCKED', '#ffd466');
      this.score += 35;
      return;
    }

    if (dest.state === 'healthy') {
      dest.state = 'hijacked';
      dest.viralLoad = 16;
      dest.spreadTimer = this.sector.viralSpreadCooldown;
      this.audio?.play('alarm');
      this.spawnRing(dest.x, dest.y, this.nodeDisplaySize * 1.1, 0xff2e88, 0.55);
      this.spawnFloater(dest.x, dest.y - 24, 'HIJACKED!', '#ff5aa5');
    } else if (dest.state === 'hijacked') {
      dest.viralLoad = Math.min(100, dest.viralLoad + 14);
      this.spawnRing(dest.x, dest.y, this.nodeDisplaySize * 0.85, 0xff2e88, 0.35);
    }
  }

  private trySpawnRogueEnzyme(): void {
    const targets = this.nodes.filter(
      (n) => (n.kind === 'security' && !n.jammed) || (n.kind === 'cell' && n.state === 'locked'),
    );
    if (targets.length === 0) return;
    const target = targets[Math.floor(Math.random() * targets.length)];

    const spawnSources = this.nodes.filter((n) => n.kind === 'receptor' || n.state === 'hijacked');
    if (spawnSources.length === 0) return;
    const start = spawnSources[Math.floor(Math.random() * spawnSources.length)];
    if (start.id === target.id) return;

    const nextHop = this.findNextHop(start.id, target.id);
    if (!nextHop) return;

    const id = this.nextEntityId++;
    const enz: RogueEnzyme = {
      id,
      fromId: start.id,
      toId: nextHop,
      targetNodeId: target.id,
      progress: 0,
      speed: this.sector.enzymeSpeed,
      alive: true,
      wobblePhase: Math.random() * Math.PI * 2,
    };
    this.enzymes.push(enz);

    const img = this.add.image(0, 0, 'rogue_enzyme').setOrigin(0.5, 0.5).setDepth(11);
    const scale = (this.nodeDisplaySize * 0.62) / 256;
    img.setScale(scale);
    this.enzymeSprites.set(id, img);

    this.bus?.emit('banner', { text: 'ROGUE ENZYME GLITCH DETECTED!', tone: 'lime' });
  }

  private destroyEnzyme(index: number): void {
    const enz = this.enzymes[index];
    this.enzymeSprites.get(enz.id)?.destroy();
    this.enzymeSprites.delete(enz.id);
    this.enzymes.splice(index, 1);
  }

  private onEnzymeStep(enz: RogueEnzyme, index: number): void {
    const arrived = this.nodeMap.get(enz.toId);
    if (!arrived) {
      this.destroyEnzyme(index);
      return;
    }

    // If arrived at a security node -> JAM IT!
    if (arrived.kind === 'security' && !arrived.jammed) {
      arrived.jammed = true;
      this.audio?.play('jam');
      this.spawnRing(arrived.x, arrived.y, this.nodeDisplaySize * 1.25, 0x7bff3a, 0.6);
      this.spawnFloater(arrived.x, arrived.y - 26, 'NODE JAMMED!', '#a6ff6b');
      this.bus?.emit('banner', { text: 'SECURITY RELAY JAMMED • PURGE NODE!', tone: 'lime' });
      this.destroyEnzyme(index);
      return;
    }

    // If arrived at a locked cell -> BREAK LOCKDOWN!
    if (arrived.kind === 'cell' && arrived.state === 'locked') {
      arrived.lockTimer = 0;
      arrived.state = arrived.viralLoad > 0 ? 'hijacked' : 'healthy';
      this.audio?.play('jam');
      this.spawnRing(arrived.x, arrived.y, this.nodeDisplaySize * 1.15, 0x7bff3a, 0.5);
      this.spawnFloater(arrived.x, arrived.y - 26, 'LOCK BROKEN!', '#a6ff6b');
      this.destroyEnzyme(index);
      return;
    }

    // Continue along shortest path toward target
    const nextHop = this.findNextHop(arrived.id, enz.targetNodeId);
    if (!nextHop) {
      this.destroyEnzyme(index);
      return;
    }
    enz.fromId = arrived.id;
    enz.toId = nextHop;
    enz.progress = 0;
  }

  private findNextHop(startId: string, goalId: string): string | null {
    if (startId === goalId) return null;
    const queue: string[] = [startId];
    const parent = new Map<string, string | null>();
    parent.set(startId, null);

    while (queue.length > 0) {
      const curr = queue.shift()!;
      if (curr === goalId) break;
      for (const nb of this.adjacency.get(curr) ?? []) {
        if (!parent.has(nb)) {
          parent.set(nb, curr);
          queue.push(nb);
        }
      }
    }

    if (!parent.has(goalId)) return null;
    let step = goalId;
    while (parent.get(step) !== startId && parent.get(step) !== null) {
      step = parent.get(step)!;
    }
    return step;
  }

  private cureHijackedCell(node: RuntimeNode): void {
    node.viralLoad = 0;
    node.state = 'healthy';
    this.score += 150;
    this.ifnEnergy = Math.min(MAX_IFN, this.ifnEnergy + 12);
    this.spawnRing(node.x, node.y, this.nodeDisplaySize * 1.1, 0x38e8ff, 0.55);
    this.spawnFloater(node.x, node.y - 26, 'CELL CLEARED +150', '#38e8ff');
    this.audio?.play('purge', { rate: 1.1 });
  }

  private triggerCellLysis(node: RuntimeNode): void {
    node.state = 'lysed';
    node.viralLoad = 100;
    node.lockTimer = 0;
    this.audio?.play('lysis');
    this.cameras.main.shake(260, 0.011);
    this.spawnRing(node.x, node.y, this.nodeDisplaySize * 1.9, 0xff2e88, 0.75);
    this.spawnFloater(node.x, node.y - 28, 'CELL LYSIS!', '#ff4794');
    this.bus?.emit('banner', { text: 'CELL LYSIS RUPTURE! VIRAL BURST DETECTED!', tone: 'danger' });

    // Burst viral RNA packets down all connected edges
    for (const nbId of this.adjacency.get(node.id) ?? []) {
      const nb = this.nodeMap.get(nbId);
      if (nb && nb.kind === 'cell' && nb.state !== 'lysed') {
        this.spawnRnaPacket(node.id, nbId);
      }
    }
  }

  private handleWorldTap(wx: number, wy: number): void {
    // 1. Check Rogue Enzymes first (highest priority, generous tap radius)
    const enzymeHitR = Math.max(38, this.nodeDisplaySize * 0.58);
    for (let i = 0; i < this.enzymes.length; i++) {
      const enz = this.enzymes[i];
      const pos = this.getEdgePoint(enz.fromId, enz.toId, enz.progress);
      if (Phaser.Math.Distance.Between(wx, wy, pos.x, pos.y) <= enzymeHitR) {
        this.purgeEnzyme(i, pos.x, pos.y);
        return;
      }
    }

    // 2. Check Viral RNA Strands in transit (intercept!)
    const rnaHitR = Math.max(32, this.nodeDisplaySize * 0.46);
    for (let i = 0; i < this.rnaPackets.length; i++) {
      const pkt = this.rnaPackets[i];
      const pos = this.getEdgePoint(pkt.fromId, pkt.toId, pkt.progress);
      if (Phaser.Math.Distance.Between(wx, wy, pos.x, pos.y) <= rnaHitR) {
        this.interceptRna(i, pos.x, pos.y);
        return;
      }
    }

    // 3. Check Grid Nodes (Cells, Receptors, Security Nodes)
    const nodeHitR = Math.max(36, this.nodeDisplaySize * 0.62);
    let bestNode: RuntimeNode | null = null;
    let bestDist = nodeHitR;
    for (let i = 0; i < this.nodes.length; i++) {
      const n = this.nodes[i];
      const d = Phaser.Math.Distance.Between(wx, wy, n.x, n.y);
      if (d <= bestDist) {
        bestDist = d;
        bestNode = n;
        this.selectedNodeIndex = i;
      }
    }

    if (bestNode) {
      this.interactWithNode(bestNode);
    }
  }

  private interactWithNode(node: RuntimeNode): void {
    if (node.kind === 'security') {
      if (node.jammed) {
        node.jammed = false;
        this.score += 100;
        this.ifnEnergy = Math.min(MAX_IFN, this.ifnEnergy + 14);
        this.audio?.play('purge');
        this.spawnRing(node.x, node.y, this.nodeDisplaySize * 1.15, 0x38e8ff, 0.5);
        this.spawnFloater(node.x, node.y - 26, 'RELAY CLEARED +100', '#38e8ff');
      } else {
        this.spawnFloater(node.x, node.y - 26, 'RELAY ONLINE', '#ffb830');
        this.audio?.play('click');
      }
      this.emitHud();
      return;
    }

    if (node.kind === 'receptor') {
      if (node.sealTimer > 0) {
        this.spawnFloater(node.x, node.y - 24, 'ALREADY SEALED', '#38e8ff');
        return;
      }
      if (this.ifnEnergy < SEAL_RECEPTOR_COST) {
        this.spawnFloater(node.x, node.y - 24, 'NEED 15 IFN', '#ff6e9c');
        this.audio?.play('click', { rate: 0.7 });
        return;
      }
      this.ifnEnergy -= SEAL_RECEPTOR_COST;
      node.sealTimer = SEAL_RECEPTOR_DURATION;
      this.score += 60;
      const origin = this.findBeamOrigin(node.x, node.y);
      this.spawnBeam(origin.x, origin.y, node.x, node.y, 0x38e8ff);
      this.spawnRing(node.x, node.y, this.nodeDisplaySize * 1.15, 0x38e8ff, 0.5);
      this.spawnFloater(node.x, node.y - 26, 'RECEPTOR SEALED', '#38e8ff');
      this.audio?.play('beam', { rate: 1.2 });
      this.emitHud();
      return;
    }

    // Standard Ribosome Cell -> Fire Interferon Lockdown Beam!
    if (node.state === 'lysed') {
      this.spawnFloater(node.x, node.y - 24, 'CELL RUPTURED', '#899bb2');
      return;
    }

    if (node.state === 'locked') {
      // Refresh lockdown if desired
      if (this.ifnEnergy >= LOCKDOWN_COST * 0.5) {
        this.ifnEnergy -= LOCKDOWN_COST * 0.5;
        node.lockTimer = LOCKDOWN_DURATION;
        const origin = this.findBeamOrigin(node.x, node.y);
        this.spawnBeam(origin.x, origin.y, node.x, node.y, 0xffb830);
        this.spawnRing(node.x, node.y, this.nodeDisplaySize * 1.0, 0xffb830, 0.45);
        this.spawnFloater(node.x, node.y - 24, 'LOCK EXTENDED', '#ffb830');
        this.audio?.play('beam');
      }
      this.emitHud();
      return;
    }

    if (this.ifnEnergy < LOCKDOWN_COST) {
      this.spawnFloater(node.x, node.y - 24, 'NEED 20 IFN', '#ff6e9c');
      this.audio?.play('click', { rate: 0.7 });
      return;
    }

    const origin = this.findBeamOrigin(node.x, node.y);
    this.ifnEnergy -= LOCKDOWN_COST;
    node.state = 'locked';
    node.lockTimer = LOCKDOWN_DURATION;

    this.spawnBeam(origin.x, origin.y, node.x, node.y, 0xffb830);
    this.spawnRing(node.x, node.y, this.nodeDisplaySize * 1.2, 0xffb830, 0.55);
    this.spawnFloater(node.x, node.y - 26, 'LOCKDOWN!', '#ffb830');
    this.audio?.play('beam');

    // Trigger subtle amber flash when locking down a critically high-viral-load cell (>= 65%)
    if (node.viralLoad >= 65) {
      this.bus?.emit('amberFlash', 'throb');
      this.bus?.emit('banner', { text: 'CRITICAL LOCKDOWN ENGAGED!', tone: 'amber' });
    }

    this.emitHud();
  }

  private purgeEnzyme(index: number, x: number, y: number): void {
    const origin = this.findBeamOrigin(x, y);
    this.spawnBeam(origin.x, origin.y, x, y, 0x7bff3a);
    this.spawnRing(x, y, this.nodeDisplaySize * 1.05, 0x7bff3a, 0.45);
    this.spawnFloater(x, y - 22, 'ENZYME PURGED +100', '#a6ff6b');
    this.score += 100;
    this.ifnEnergy = Math.min(MAX_IFN, this.ifnEnergy + 10);
    this.audio?.play('purge');
    this.destroyEnzyme(index);
    this.emitHud();
  }

  private interceptRna(index: number, x: number, y: number): void {
    const origin = this.findBeamOrigin(x, y);
    this.spawnBeam(origin.x, origin.y, x, y, 0x38e8ff);
    this.spawnRing(x, y, this.nodeDisplaySize * 0.85, 0x38e8ff, 0.4);
    this.spawnFloater(x, y - 20, 'RNA TRACED +80', '#38e8ff');
    this.score += 80;
    this.ifnEnergy = Math.min(MAX_IFN, this.ifnEnergy + 6);
    this.audio?.play('purge', { rate: 1.25 });
    this.destroyRnaPacket(index);
    this.emitHud();
  }

  private findBeamOrigin(tx: number, ty: number): { x: number; y: number } {
    const activeRelays = this.nodes.filter((n) => n.kind === 'security' && !n.jammed);
    if (activeRelays.length === 0) {
      return { x: this.scale.width * 0.5, y: 24 };
    }
    let best = activeRelays[0];
    let bestD = Infinity;
    for (const r of activeRelays) {
      const d = Phaser.Math.Distance.Between(r.x, r.y, tx, ty);
      if (d < bestD) {
        bestD = d;
        best = r;
      }
    }
    return { x: best.x, y: best.y };
  }

  private spawnBeam(x1: number, y1: number, x2: number, y2: number, color: number): void {
    this.beams.push({ x1, y1, x2, y2, color, life: 0.28, maxLife: 0.28 });
  }

  private spawnRing(
    x: number,
    y: number,
    maxRadius: number,
    color: number,
    duration: number,
  ): void {
    this.rings.push({ x, y, radius: 6, maxRadius, color, life: duration, maxLife: duration });
  }

  private spawnFloater(x: number, y: number, message: string, color: string): void {
    const text = this.add
      .text(x, y, message, {
        fontFamily: 'ChakraPetch, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color,
        stroke: '#040812',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(25);
    this.floaters.push({ text, vy: -34, life: 1.05, maxLife: 1.05 });
  }

  private checkWinLoss(): void {
    const lysedCount = this.nodes.filter((n) => n.kind === 'cell' && n.state === 'lysed').length;
    if (lysedCount >= this.sector.maxLysisAllowed) {
      this.screen = 'gameover';
      this.updateBestScore();
      this.bus?.emit('amberFlash', 'off');
      this.emitHud();
      return;
    }

    const hijackedCount = this.nodes.filter(
      (n) => n.kind === 'cell' && (n.state === 'hijacked' || (n.state === 'locked' && n.viralLoad > 0.1)),
    ).length;

    if (this.breachesRemaining === 0 && hijackedCount === 0 && this.rnaPackets.length === 0) {
      // Sector Secured!
      const intactCells = this.nodes.filter((n) => n.kind === 'cell' && n.state !== 'lysed').length;
      this.score += intactCells * 100 + 250;
      this.updateBestScore();
      this.audio?.play('secured');
      this.bus?.emit('amberFlash', 'secured');

      if (this.sectorIndex >= SECTORS.length - 1) {
        this.screen = 'victory';
      } else {
        this.screen = 'sector_clear';
      }
      this.emitHud();
    }
  }

  private updateBestScore(): void {
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      this.onSaveBest?.(this.bestScore);
    }
  }

  private moveReticle(dx: number, dy: number): void {
    const curr = this.nodes[this.selectedNodeIndex];
    if (!curr) return;
    let bestIdx = this.selectedNodeIndex;
    let bestScore = Infinity;

    for (let i = 0; i < this.nodes.length; i++) {
      if (i === this.selectedNodeIndex) continue;
      const n = this.nodes[i];
      const vx = n.x - curr.x;
      const vy = n.y - curr.y;
      const dot = vx * dx + vy * dy;
      if (dot <= 12) continue;
      const perp = Math.abs(vx * dy - vy * dx);
      const metric = dot + perp * 1.9;
      if (metric < bestScore) {
        bestScore = metric;
        bestIdx = i;
      }
    }
    this.selectedNodeIndex = bestIdx;
  }

  private activateSelectedNode(): void {
    // If any rogue enzyme is currently active, allow quick purge if it's close to selected node
    const node = this.nodes[this.selectedNodeIndex];
    if (!node) return;
    for (let i = 0; i < this.enzymes.length; i++) {
      const pos = this.getEdgePoint(this.enzymes[i].fromId, this.enzymes[i].toId, this.enzymes[i].progress);
      if (Phaser.Math.Distance.Between(node.x, node.y, pos.x, pos.y) <= this.nodeDisplaySize * 1.25) {
        this.purgeEnzyme(i, pos.x, pos.y);
        return;
      }
    }
    this.interactWithNode(node);
  }

  private pollGamepad(dt: number): void {
    if (this.gamepadCooldown > 0) this.gamepadCooldown -= dt;
    const pads = navigator.getGamepads?.();
    if (!pads) return;
    const pad = pads[0];
    if (!pad || this.gamepadCooldown > 0) return;

    const ax = pad.axes[0] ?? 0;
    const ay = pad.axes[1] ?? 0;
    const dLeft = pad.buttons[14]?.pressed || ax < -0.5;
    const dRight = pad.buttons[15]?.pressed || ax > 0.5;
    const dUp = pad.buttons[12]?.pressed || ay < -0.5;
    const dDown = pad.buttons[13]?.pressed || ay > 0.5;

    if (this.screen === 'playing') {
      if (dLeft) {
        this.moveReticle(-1, 0);
        this.gamepadCooldown = 0.2;
      } else if (dRight) {
        this.moveReticle(1, 0);
        this.gamepadCooldown = 0.2;
      } else if (dUp) {
        this.moveReticle(0, -1);
        this.gamepadCooldown = 0.2;
      } else if (dDown) {
        this.moveReticle(0, 1);
        this.gamepadCooldown = 0.2;
      } else if (pad.buttons[0]?.pressed) {
        this.activateSelectedNode();
        this.gamepadCooldown = 0.25;
      } else if (pad.buttons[2]?.pressed || pad.buttons[3]?.pressed) {
        this.triggerOverdriveAlarm();
        this.gamepadCooldown = 0.35;
      }
    } else if (this.screen === 'title' && pad.buttons[0]?.pressed) {
      this.startMission();
      this.gamepadCooldown = 0.4;
    }
  }

  private getEdgePoint(fromId: string, toId: string, progress: number): { x: number; y: number; angle: number } {
    const a = this.nodeMap.get(fromId);
    const b = this.nodeMap.get(toId);
    if (!a || !b) return { x: 0, y: 0, angle: 0 };
    return {
      x: Phaser.Math.Linear(a.x, b.x, progress),
      y: Phaser.Math.Linear(a.y, b.y, progress),
      angle: Math.atan2(b.y - a.y, b.x - a.x),
    };
  }

  private renderFrame(): void {
    this.conveyorGfx.clear();
    this.overlayGfx.clear();
    this.fxGfx.clear();

    // 1. Draw Protein-Synthesis Conveyor Tracks
    for (const e of this.edges) {
      const a = this.nodeMap.get(e.from);
      const b = this.nodeMap.get(e.to);
      if (!a || !b) continue;

      const isLysed = a.state === 'lysed' || b.state === 'lysed';
      const isHijacked = a.state === 'hijacked' || b.state === 'hijacked';
      const isLocked = a.state === 'locked' || b.state === 'locked';

      const trackColor = isLysed
        ? 0x3b4457
        : isHijacked
          ? 0xff2e88
          : isLocked
            ? 0xffb830
            : 0x26d8ff;

      // Outer industrial conduit bed
      this.conveyorGfx.lineStyle(10, 0x0b1628, 0.88);
      this.conveyorGfx.beginPath();
      this.conveyorGfx.moveTo(a.x, a.y);
      this.conveyorGfx.lineTo(b.x, b.y);
      this.conveyorGfx.strokePath();

      // Glowing neon core rail
      this.conveyorGfx.lineStyle(2.5, trackColor, isLysed ? 0.25 : 0.65);
      this.conveyorGfx.beginPath();
      this.conveyorGfx.moveTo(a.x, a.y);
      this.conveyorGfx.lineTo(b.x, b.y);
      this.conveyorGfx.strokePath();

      // Pulsing ribosome conveyor beads moving along track
      if (!isLysed) {
        const speed = isLocked ? 0.12 : isHijacked ? 0.55 : 0.3;
        const beadCount = 3;
        for (let k = 0; k < beadCount; k++) {
          const t = (this.elapsedTime * speed + k / beadCount) % 1;
          const bx = Phaser.Math.Linear(a.x, b.x, t);
          const by = Phaser.Math.Linear(a.y, b.y, t);
          this.conveyorGfx.fillStyle(trackColor, 0.85);
          this.conveyorGfx.fillCircle(bx, by, 3.2);
        }
      }
    }

    // 2. Sync Node Sprites & Draw Status Arcs / Labels
    const rOuter = this.nodeDisplaySize * 0.53;
    for (let i = 0; i < this.nodes.length; i++) {
      const node = this.nodes[i];
      const sprite = this.nodeSprites.get(node.id);
      const label = this.nodeLabels.get(node.id);

      if (sprite) {
        if (node.kind === 'cell') {
          const frame =
            node.state === 'healthy'
              ? 0
              : node.state === 'hijacked'
                ? 1
                : node.state === 'locked'
                  ? 2
                  : 3;
          sprite.setFrame(frame);
          const pulse =
            node.state === 'hijacked'
              ? 1 + Math.sin(this.elapsedTime * 7 + node.pulsePhase) * 0.055
              : 1 + Math.sin(this.elapsedTime * 2.2 + node.pulsePhase) * 0.02;
          const baseSize = this.nodeDisplaySize * 1.92 * pulse;
          sprite.setDisplaySize(baseSize, baseSize);
        } else if (node.kind === 'security') {
          sprite.setFrame(node.jammed ? 1 : 0);
          sprite.setRotation(node.jammed ? 0 : this.elapsedTime * 0.28);
        } else if (node.kind === 'receptor') {
          sprite.setRotation(node.sealTimer > 0 ? 0 : -this.elapsedTime * 0.45);
          if (node.sealTimer > 0) {
            sprite.setTint(0x64f0ff);
          } else {
            sprite.clearTint();
          }
        }
      }

      // Draw crisp circular meters around nodes
      if (node.kind === 'cell') {
        if (node.state === 'hijacked' && node.viralLoad > 0) {
          const frac = Phaser.Math.Clamp(node.viralLoad / 100, 0, 1);
          this.overlayGfx.lineStyle(4.5, 0xff2e88, 0.95);
          this.overlayGfx.beginPath();
          this.overlayGfx.arc(
            node.x,
            node.y,
            rOuter,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * frac,
            false,
          );
          this.overlayGfx.strokePath();

          if (node.viralLoad >= 65) {
            const warnAlpha = 0.35 + 0.55 * Math.abs(Math.sin(this.elapsedTime * 9));
            this.overlayGfx.lineStyle(2.5, 0xff5a8f, warnAlpha);
            this.overlayGfx.strokeCircle(node.x, node.y, rOuter + 6);
          }
          label?.setText(`${Math.round(node.viralLoad)}%`).setColor('#ff7bb4');
        } else if (node.state === 'locked') {
          const frac = Phaser.Math.Clamp(node.lockTimer / node.lockDuration, 0, 1);
          this.overlayGfx.lineStyle(4.5, 0xffb830, 0.95);
          this.overlayGfx.beginPath();
          this.overlayGfx.arc(
            node.x,
            node.y,
            rOuter,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * frac,
            false,
          );
          this.overlayGfx.strokePath();
          label
            ?.setText(node.viralLoad > 0.5 ? `STARVING ${Math.round(node.viralLoad)}%` : 'LOCKED')
            .setColor('#ffd466');
        } else if (node.state === 'lysed') {
          label?.setText('LYSED').setColor('#7b889e');
        } else {
          label?.setText('');
        }
      } else if (node.kind === 'security') {
        if (node.jammed) {
          const a = 0.45 + 0.5 * Math.abs(Math.sin(this.elapsedTime * 8));
          this.overlayGfx.lineStyle(3.5, 0x7bff3a, a);
          this.overlayGfx.strokeCircle(node.x, node.y, rOuter + 3);
          label?.setText('JAMMED!').setColor('#a6ff6b');
        } else {
          this.overlayGfx.lineStyle(1.8, 0xffb830, 0.45);
          this.overlayGfx.strokeCircle(node.x, node.y, rOuter + 2);
          label?.setText('RELAY').setColor('#ffd466');
        }
      } else if (node.kind === 'receptor') {
        if (node.sealTimer > 0) {
          const frac = Phaser.Math.Clamp(node.sealTimer / node.sealDuration, 0, 1);
          this.overlayGfx.lineStyle(4, 0x38e8ff, 0.95);
          this.overlayGfx.beginPath();
          this.overlayGfx.arc(
            node.x,
            node.y,
            rOuter * 0.92,
            -Math.PI / 2,
            -Math.PI / 2 + Math.PI * 2 * frac,
            false,
          );
          this.overlayGfx.strokePath();
          label?.setText('SEALED').setColor('#6cf2ff');
        } else {
          const a = 0.35 + 0.4 * Math.abs(Math.sin(this.elapsedTime * 4));
          this.overlayGfx.lineStyle(2, 0xff2e88, a);
          this.overlayGfx.strokeCircle(node.x, node.y, rOuter * 0.92);
          label?.setText('RECEPTOR').setColor('#ff8ec0');
        }
      }

      // Keyboard/Gamepad Tactical Reticle
      if (this.screen === 'playing' && i === this.selectedNodeIndex) {
        const pad = rOuter + 8 + Math.sin(this.reticlePulse) * 2.5;
        this.overlayGfx.lineStyle(2, 0x38e8ff, 0.55);
        this.overlayGfx.strokeCircle(node.x, node.y, pad);
      }
    }

    // 3. Position RNA Packets & Rogue Enzymes
    for (const pkt of this.rnaPackets) {
      const sprite = this.rnaSprites.get(pkt.id);
      if (!sprite) continue;
      const pos = this.getEdgePoint(pkt.fromId, pkt.toId, pkt.progress);
      const perp = Math.sin(this.elapsedTime * 14 + pkt.id) * 4.5;
      const nx = -Math.sin(pos.angle) * perp;
      const ny = Math.cos(pos.angle) * perp;
      sprite.setPosition(pos.x + nx, pos.y + ny).setRotation(pos.angle);

      // Neon magenta aura behind RNA strand
      this.fxGfx.fillStyle(0xff2e88, 0.25);
      this.fxGfx.fillCircle(pos.x + nx, pos.y + ny, 14);
    }

    for (const enz of this.enzymes) {
      const sprite = this.enzymeSprites.get(enz.id);
      if (!sprite) continue;
      const pos = this.getEdgePoint(enz.fromId, enz.toId, enz.progress);
      const jitter = Math.sin(enz.wobblePhase) * 0.14;
      sprite.setPosition(pos.x, pos.y).setRotation(pos.angle + jitter);

      // Toxic lime glitch halo
      this.fxGfx.lineStyle(2, 0x7bff3a, 0.72);
      this.fxGfx.strokeCircle(pos.x, pos.y, this.nodeDisplaySize * 0.34);
    }

    // 4. Draw Interferon Beams & Shockwave Rings
    for (const b of this.beams) {
      const alpha = Phaser.Math.Clamp(b.life / b.maxLife, 0, 1);
      this.fxGfx.lineStyle(12 * alpha, b.color, alpha * 0.28);
      this.fxGfx.beginPath();
      this.fxGfx.moveTo(b.x1, b.y1);
      this.fxGfx.lineTo(b.x2, b.y2);
      this.fxGfx.strokePath();

      this.fxGfx.lineStyle(4 * alpha, 0xffffff, alpha * 0.95);
      this.fxGfx.beginPath();
      this.fxGfx.moveTo(b.x1, b.y1);
      this.fxGfx.lineTo(b.x2, b.y2);
      this.fxGfx.strokePath();
    }

    for (const ring of this.rings) {
      const alpha = Phaser.Math.Clamp(ring.life / ring.maxLife, 0, 1);
      this.fxGfx.lineStyle(3.5 * alpha, ring.color, alpha * 0.9);
      this.fxGfx.strokeCircle(ring.x, ring.y, ring.radius);
    }
  }

  private emitHud(): void {
    if (!this.bus || !this.sector) return;
    const cells = this.nodes.filter((n) => n.kind === 'cell');
    let peakViral = 0;
    let hijackedCount = 0;
    let lockedCount = 0;
    let lysedCount = 0;

    for (const c of cells) {
      if (c.state === 'hijacked') {
        hijackedCount++;
        if (c.viralLoad > peakViral) peakViral = c.viralLoad;
      } else if (c.state === 'locked') {
        lockedCount++;
        if (c.viralLoad > peakViral) peakViral = c.viralLoad;
      } else if (c.state === 'lysed') {
        lysedCount++;
      }
    }

    const snap: HudSnapshot = {
      screen: this.screen,
      sectorIndex: this.sectorIndex,
      totalSectors: SECTORS.length,
      sectorName: this.sector.name,
      score: this.score,
      bestScore: this.bestScore,
      ifnEnergy: this.ifnEnergy,
      maxIfnEnergy: MAX_IFN,
      peakViralLoad: peakViral,
      hijackedCount,
      lockedCount,
      lysedCount,
      maxLysisAllowed: this.sector.maxLysisAllowed,
      intactCells: cells.length - lysedCount,
      totalCells: cells.length,
      breachesRemaining: this.breachesRemaining,
      activeThreats: hijackedCount + this.rnaPackets.length + this.enzymes.length,
      alarmReady: this.ifnEnergy >= ALARM_COST && this.alarmActiveSec <= 0,
      alarmActiveSec: this.alarmActiveSec,
      muted: this.audio?.isMuted() ?? false,
    };

    this.bus.emit('hud', snap);
  }
}
