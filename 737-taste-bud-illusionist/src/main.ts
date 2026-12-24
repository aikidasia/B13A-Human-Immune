import Phaser from 'phaser';
import {
  AROMA_BY_ID,
  FLASKS,
  FLAVOR_ORDERS,
  GEAR_ITEMS,
  emptyTastes,
  evaluateMix,
} from './data/chemistry';
import { LabScene } from './scenes/LabScene';
import { LabAudio } from './systems/audio';
import { DEFAULT_SAVE, attachAutoSave, loadLabSave, persistLabSave } from './systems/storage';
import {
  AromaId,
  FlaskId,
  GameHandle,
  GameStateSnapshot,
  GearId,
  SaveData,
  TasteKey,
  TasteProfile,
} from './types';
import { HudController } from './ui/HudController';

class TasteBudIllusionistApp {
  private phaserGame!: Phaser.Game;
  private labScene = new LabScene();
  private audio = new LabAudio();
  private hud!: HudController;

  private screen: 'title' | 'playing' | 'gameover' = 'title';
  private mode: 'orders' | 'sandbox' = 'orders';
  private tastes: TasteProfile = emptyTastes();
  private aromas: AromaId[] = [];
  private stuffyNose = false;
  private save: SaveData = structuredClone(DEFAULT_SAVE);
  private sceneReady = false;

  async boot(): Promise<void> {
    this.save = await loadLabSave();

    this.hud = new HudController({
      onStart: () => this.startGame(),
      onTasteChange: (key, val) => this.setTaste(key, val),
      onToggleAroma: (id) => this.toggleAroma(id),
      onDropAromaOnCanvas: (x, y, id) => this.labScene.handleExternalDrop(x, y, id),
      onToggleStuffy: () => this.setStuffyNose(!this.stuffyNose),
      onClearAirway: () => this.setStuffyNose(false),
      onResetMix: () => this.resetMix(),
      onServe: () => this.serveOrder(),
      onNextOrder: () => this.nextOrder(),
      onToggleSandbox: () => this.toggleMode(),
      onToggleMute: () => {
        this.audio.toggleMute();
        this.syncAll();
      },
      onBuyOrEquipFlask: (id) => this.buyOrEquipFlask(id),
      onBuyOrEquipGear: (id) => this.buyOrEquipGear(id),
    });

    this.labScene.setCallbacks(
      () => {
        this.sceneReady = true;
        this.hud.markReady();
        // Pre-seed title screen with a lively strawberry demo swirl!
        this.tastes = { sweet: 70, salty: 5, sour: 35, bitter: 5, umami: 5 };
        this.aromas = ['ester_berry'];
        this.syncAll();
      },
      (aromaId) => {
        if (!this.aromas.includes(aromaId)) {
          this.toggleAroma(aromaId);
        } else {
          this.audio.playPlop();
          this.labScene.triggerSplash(AROMA_BY_ID[aromaId].hex, 12);
        }
      }
    );

    const config: Phaser.Types.Core.GameConfig = {
      type: Phaser.AUTO,
      parent: 'game-container',
      width: window.innerWidth,
      height: window.innerHeight,
      backgroundColor: '#87b5a8',
      scale: {
        mode: Phaser.Scale.RESIZE,
        autoCenter: Phaser.Scale.NO_CENTER,
      },
      render: {
        antialias: true,
        mipmapFilter: 'LINEAR_MIPMAP_LINEAR',
      },
      scene: [this.labScene],
    };

    this.phaserGame = new Phaser.Game(config);

    // Handle WebGL context loss gracefully
    this.phaserGame.canvas?.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
    });

    attachAutoSave(() => this.save);
    this.registerWindowHandle();
  }

  private getCurrentOrder() {
    if (this.mode === 'sandbox') return null;
    return FLAVOR_ORDERS[this.save.orderIndex % FLAVOR_ORDERS.length];
  }

  startGame(): void {
    if (!this.sceneReady) return;
    void this.audio.unlockAndStart();
    this.audio.playClick();
    this.screen = 'playing';
    this.loadOrderState(this.save.orderIndex);
  }

  private loadOrderState(index: number): void {
    this.save.orderIndex = ((index % FLAVOR_ORDERS.length) + FLAVOR_ORDERS.length) % FLAVOR_ORDERS.length;
    const order = this.getCurrentOrder();
    this.tastes = emptyTastes();
    this.aromas = [];
    this.stuffyNose = Boolean(order?.stuffyChallenge);
    this.syncAll();
  }

  setTaste(key: TasteKey, value: number): void {
    const clamped = Math.max(0, Math.min(100, Math.round(value)));
    if (this.tastes[key] === clamped) return;
    this.tastes[key] = clamped;
    this.audio.playTick(clamped / 100);
    this.syncAll();
  }

  toggleAroma(id: AromaId): void {
    const idx = this.aromas.indexOf(id);
    if (idx >= 0) {
      this.aromas.splice(idx, 1);
      this.audio.playRemove();
    } else {
      if (this.aromas.length >= 3) {
        this.aromas.shift();
      }
      this.aromas.push(id);
      this.audio.playPlop();
      this.labScene.triggerSplash(AROMA_BY_ID[id].hex, 14);
    }
    this.syncAll();
  }

  setStuffyNose(blocked: boolean): void {
    if (this.stuffyNose === blocked) return;
    this.stuffyNose = blocked;
    this.audio.playAirway(blocked);
    this.syncAll();
  }

  resetMix(): void {
    this.tastes = emptyTastes();
    this.aromas = [];
    this.audio.playRemove();
    this.syncAll();
  }

  toggleMode(): void {
    this.audio.playClick();
    this.mode = this.mode === 'orders' ? 'sandbox' : 'orders';
    if (this.mode === 'orders') {
      const order = this.getCurrentOrder();
      this.stuffyNose = Boolean(order?.stuffyChallenge);
    }
    this.syncAll();
  }

  serveOrder(): boolean {
    const order = this.getCurrentOrder();
    if (!order || this.stuffyNose) return false;
    const perception = evaluateMix(
      this.tastes,
      this.aromas,
      order,
      this.stuffyNose,
      this.save.equippedFlask,
      this.save.equippedGear
    );
    if (perception.matchPercent < 75) return false;

    const flaskMeta = FLASKS.find((f) => f.id === this.save.equippedFlask) ?? FLASKS[0];
    let rpMult = flaskMeta.rpBonus;
    if (this.save.equippedGear.includes('stirrer')) rpMult += 0.15;
    if (this.save.equippedGear.includes('prism')) rpMult += 0.2;

    const stars = Math.max(1, perception.starsEarned);
    const rpAwarded = Math.round(order.rewardRp * rpMult * (0.85 + stars * 0.15));

    this.save.researchPoints += rpAwarded;
    this.save.totalStars += stars;
    if (!this.save.completedOrders.includes(order.id)) {
      this.save.completedOrders.push(order.id);
    }

    this.audio.playComplete();
    this.labScene.triggerCelebration();
    void persistLabSave(this.save);
    this.syncAll();

    const isFinal = this.save.orderIndex >= FLAVOR_ORDERS.length - 1;
    this.hud.showCompleteModal(order, stars, rpAwarded, isFinal);
    return true;
  }

  nextOrder(): void {
    this.audio.playClick();
    this.loadOrderState(this.save.orderIndex + 1);
    void persistLabSave(this.save);
  }

  buyOrEquipFlask(id: FlaskId): boolean {
    const meta = FLASKS.find((f) => f.id === id);
    if (!meta) return false;
    if (!this.save.unlockedFlasks.includes(id)) {
      if (this.save.researchPoints < meta.cost) return false;
      this.save.researchPoints -= meta.cost;
      this.save.unlockedFlasks.push(id);
      this.audio.playUnlock();
    } else {
      this.audio.playClick();
    }
    this.save.equippedFlask = id;
    void persistLabSave(this.save);
    this.syncAll();
    return true;
  }

  buyOrEquipGear(id: GearId): boolean {
    const meta = GEAR_ITEMS.find((g) => g.id === id);
    if (!meta) return false;
    if (!this.save.unlockedGear.includes(id)) {
      if (this.save.researchPoints < meta.cost) return false;
      this.save.researchPoints -= meta.cost;
      this.save.unlockedGear.push(id);
      this.save.equippedGear.push(id);
      this.audio.playUnlock();
    } else {
      const eqIdx = this.save.equippedGear.indexOf(id);
      if (eqIdx >= 0) this.save.equippedGear.splice(eqIdx, 1);
      else this.save.equippedGear.push(id);
      this.audio.playClick();
    }
    void persistLabSave(this.save);
    this.syncAll();
    return true;
  }

  private syncAll(): void {
    const order = this.getCurrentOrder();
    const perception = evaluateMix(
      this.tastes,
      this.aromas,
      order,
      this.stuffyNose,
      this.save.equippedFlask,
      this.save.equippedGear
    );

    if (this.sceneReady) {
      this.labScene.applyState({
        tastes: this.tastes,
        aromas: this.aromas,
        liquidColorHex: perception.liquidColorHex,
        stuffyNose: this.stuffyNose,
        equippedFlask: this.save.equippedFlask,
        equippedGear: this.save.equippedGear,
        matchPercent: perception.matchPercent,
      });
    }

    this.hud.render({
      screen: this.screen,
      mode: this.mode,
      order,
      orderIndex: this.save.orderIndex,
      tastes: this.tastes,
      aromas: this.aromas,
      stuffyNose: this.stuffyNose,
      perception,
      save: this.save,
      muted: this.audio.isMuted(),
    });
  }

  private getSnapshot(): GameStateSnapshot {
    const order = this.getCurrentOrder();
    const perception = evaluateMix(
      this.tastes,
      this.aromas,
      order,
      this.stuffyNose,
      this.save.equippedFlask,
      this.save.equippedGear
    );
    const bounds = this.sceneReady ? this.labScene.getFlaskBounds() : { x: 640, y: 360 };
    return {
      screen: this.screen,
      mode: this.mode,
      score: this.save.researchPoints,
      lives: 3,
      orderIndex: this.save.orderIndex,
      orderName: order ? order.name : 'Sandbox',
      researchPoints: this.save.researchPoints,
      totalStars: this.save.totalStars,
      stuffyNose: this.stuffyNose,
      tastes: { ...this.tastes },
      aromas: [...this.aromas],
      matchPercent: perception.matchPercent,
      equippedFlask: this.save.equippedFlask,
      equippedGear: [...this.save.equippedGear],
      player: { x: Math.round(bounds.x), y: Math.round(bounds.y) },
    };
  }

  private registerWindowHandle(): void {
    const self = this;
    const handle: GameHandle = {
      get state(): GameStateSnapshot {
        return self.getSnapshot();
      },
      sim(seconds: number): void {
        const steps = Math.max(1, Math.ceil(seconds * 60));
        const dt = seconds / steps;
        for (let i = 0; i < steps; i++) {
          if (self.sceneReady) self.labScene.stepSimulation(dt);
        }
      },
      pause(): void {
        self.phaserGame.scene.pause('LabScene');
      },
      resume(): void {
        self.phaserGame.scene.resume('LabScene');
      },
      startGame: () => self.startGame(),
      setTaste: (k, v) => self.setTaste(k, v),
      toggleAroma: (id) => self.toggleAroma(id),
      setStuffyNose: (b) => self.setStuffyNose(b),
      serveOrder: () => self.serveOrder(),
      nextOrder: () => self.nextOrder(),
      buyOrEquipFlask: (id) => self.buyOrEquipFlask(id),
      buyOrEquipGear: (id) => self.buyOrEquipGear(id),
    };
    window.game = handle;
  }
}

async function main(): Promise<void> {
  try {
    await document.fonts.ready;
  } catch {
    // Continue even if font readiness rejects
  }
  const app = new TasteBudIllusionistApp();
  await app.boot();
}

void main();
