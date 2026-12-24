import { LEVELS, UPGRADE_META } from '../levels';
import type { LungSim } from '../sim/LungSim';
import type { SaveProgress, ToolId, UpgradeId } from '../types';

export interface HudCallbacks {
  onStart: () => void;
  onSelectLevel: (idx: number) => void;
  onSelectTool: (tool: ToolId) => void;
  onBuyUpgrade: (id: UpgradeId) => void;
  onToggleMute: () => boolean;
  onReset: () => void;
  onClickSound: () => void;
}

export class HudController {
  private sim: LungSim;
  private cb: HudCallbacks;
  private alertTimeout: number | null = null;

  private hudTop: HTMLElement;
  private hudBottom: HTMLElement;
  private titleOverlay: HTMLElement;
  private helpModal: HTMLElement;
  private winModal: HTMLElement;
  private lossModal: HTMLElement;
  private alertBanner: HTMLElement;
  private zoneStrip: HTMLElement;

  private o2Val: HTMLElement;
  private o2Target: HTMLElement;
  private o2BarFill: HTMLElement;
  private o2TargetMarker: HTMLElement;
  private sustainFill: HTMLElement;
  private metricSa: HTMLElement;
  private metricVol: HTMLElement;
  private metricRatio: HTMLElement;
  private metricAtp: HTMLElement;
  private btnMute: HTMLButtonElement;

  private toolButtons: HTMLButtonElement[];
  private upgradeButtons: HTMLButtonElement[];
  private unlockedLevel = 0;

  constructor(sim: LungSim, callbacks: HudCallbacks) {
    this.sim = sim;
    this.cb = callbacks;

    this.hudTop = document.getElementById('hud-top')!;
    this.hudBottom = document.getElementById('hud-bottom')!;
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.helpModal = document.getElementById('help-modal')!;
    this.winModal = document.getElementById('win-modal')!;
    this.lossModal = document.getElementById('loss-modal')!;
    this.alertBanner = document.getElementById('alert-banner')!;
    this.zoneStrip = document.getElementById('zone-strip')!;

    this.o2Val = document.getElementById('o2-val')!;
    this.o2Target = document.getElementById('o2-target')!;
    this.o2BarFill = document.getElementById('o2-bar-fill')!;
    this.o2TargetMarker = document.getElementById('o2-target-marker')!;
    this.sustainFill = document.getElementById('sustain-fill')!;
    this.metricSa = document.getElementById('metric-sa')!;
    this.metricVol = document.getElementById('metric-vol')!;
    this.metricRatio = document.getElementById('metric-ratio')!;
    this.metricAtp = document.getElementById('metric-atp')!;
    this.btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

    this.toolButtons = Array.from(document.querySelectorAll('#tool-dock .tool-btn'));
    this.upgradeButtons = Array.from(document.querySelectorAll('#upgrade-dock .upg-btn'));

    this.adaptControlCopy();
    this.buildZoneButtons();
    this.bindControls();
    this.sync();
  }

  private adaptControlCopy(): void {
    const hint = document.getElementById('control-hint');
    if (!hint) return;
    const isCoarse = window.matchMedia?.('(pointer: coarse)')?.matches;
    if (isCoarse) {
      hint.textContent = 'Tap adjacent cells to build • Select Prune to reclaim space';
    }
  }

  private buildZoneButtons(): void {
    this.zoneStrip.innerHTML = '';
    LEVELS.forEach((lvl, idx) => {
      const btn = document.createElement('button');
      btn.className = 'zone-btn';
      btn.dataset.level = String(idx);
      btn.textContent = lvl.shortName;
      btn.addEventListener('click', () => {
        this.cb.onClickSound();
        this.cb.onSelectLevel(idx);
      });
      this.zoneStrip.appendChild(btn);
    });
  }

  private bindControls(): void {
    document.getElementById('btn-start')?.addEventListener('click', () => {
      this.cb.onClickSound();
      this.cb.onStart();
    });

    document.getElementById('btn-help')?.addEventListener('click', () => {
      this.cb.onClickSound();
      this.helpModal.classList.remove('hidden');
    });

    document.getElementById('btn-close-help')?.addEventListener('click', () => {
      this.cb.onClickSound();
      this.helpModal.classList.add('hidden');
    });

    document.getElementById('btn-reset')?.addEventListener('click', () => {
      this.cb.onClickSound();
      this.cb.onReset();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.setMutedVisual(muted);
    });

    document.getElementById('btn-win-replay')?.addEventListener('click', () => {
      this.cb.onClickSound();
      this.winModal.classList.add('hidden');
      this.cb.onSelectLevel(this.sim.levelIndex);
    });

    document.getElementById('btn-win-next')?.addEventListener('click', () => {
      this.cb.onClickSound();
      this.winModal.classList.add('hidden');
      const nextIdx = (this.sim.levelIndex + 1) % LEVELS.length;
      this.cb.onSelectLevel(nextIdx);
    });

    document.getElementById('btn-loss-retry')?.addEventListener('click', () => {
      this.cb.onClickSound();
      this.lossModal.classList.add('hidden');
      this.cb.onReset();
    });

    this.toolButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const tool = btn.dataset.tool as ToolId;
        if (!tool) return;
        this.cb.onClickSound();
        this.cb.onSelectTool(tool);
      });
    });

    this.upgradeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.upgrade as UpgradeId;
        if (!id) return;
        this.cb.onBuyUpgrade(id);
      });
    });
  }

  public setUnlockedLevel(level: number): void {
    this.unlockedLevel = Math.max(this.unlockedLevel, level);
    this.syncZoneButtons();
  }

  public hydrateProgress(progress: SaveProgress): void {
    this.unlockedLevel = Math.max(0, Math.min(LEVELS.length - 1, progress.unlockedLevel));
    this.syncZoneButtons();
  }

  public setMutedVisual(muted: boolean): void {
    this.btnMute.textContent = muted ? 'MUTE' : 'SFX';
    this.btnMute.style.opacity = muted ? '0.6' : '1';
  }

  public showAlert(text: string, tone: 'info' | 'warn' | 'danger' = 'info'): void {
    this.alertBanner.textContent = text;
    this.alertBanner.className = `visible ${tone}`;
    if (this.alertTimeout !== null) {
      window.clearTimeout(this.alertTimeout);
    }
    this.alertTimeout = window.setTimeout(() => {
      this.alertBanner.classList.remove('visible');
    }, 3400);
  }

  public showWinModal(): void {
    const lvl = this.sim.level;
    const isFinal = this.sim.levelIndex >= LEVELS.length - 1;
    document.getElementById('win-eyebrow')!.textContent = lvl.name;
    document.getElementById('win-title')!.textContent = isFinal
      ? 'Master Bio-Engineer!'
      : 'Oxygenation Sustained!';
    document.getElementById('win-desc')!.textContent = isFinal
      ? 'You conquered Sea Level, High-Altitude Peak, and Deep-Sea Dive pressure!'
      : `${lvl.name} stabilized for ${lvl.sustainSeconds.toFixed(0)}s. Ready for the next environment!`;

    document.getElementById('win-sa')!.textContent = `${Math.round(this.sim.surfaceArea)} m²`;
    document.getElementById('win-ratio')!.textContent = `${this.sim.saToVRatio.toFixed(1)}`;
    document.getElementById('win-o2')!.textContent = `${Math.round(this.sim.peakOxygenation)}%`;

    const nextBtn = document.getElementById('btn-win-next') as HTMLButtonElement;
    nextBtn.textContent = isFinal ? 'Play Zone 1 Again' : 'Next Zone →';
    this.winModal.classList.remove('hidden');
  }

  public showLossModal(): void {
    this.lossModal.classList.remove('hidden');
  }

  public hideAllModals(): void {
    this.helpModal.classList.add('hidden');
    this.winModal.classList.add('hidden');
    this.lossModal.classList.add('hidden');
  }

  public toggleHelp(): void {
    this.helpModal.classList.toggle('hidden');
  }

  private syncZoneButtons(): void {
    const btns = Array.from(this.zoneStrip.querySelectorAll('.zone-btn')) as HTMLButtonElement[];
    btns.forEach((btn) => {
      const idx = Number(btn.dataset.level);
      btn.classList.toggle('active', idx === this.sim.levelIndex);
      // Allow jumping to unlocked zones (Zone 1 always unlocked; also unlock sequentially)
      btn.disabled = idx > this.unlockedLevel;
    });
  }

  public sync(): void {
    const screen = this.sim.screen;
    const isTitle = screen === 'title';

    this.titleOverlay.classList.toggle('hidden', !isTitle);
    this.hudTop.classList.toggle('hidden', isTitle);
    this.hudBottom.classList.toggle('hidden', isTitle);

    const lvl = this.sim.level;
    const o2 = Math.round(this.sim.oxygenation);
    const onTarget = this.sim.oxygenation >= lvl.targetO2 - 0.1;

    this.o2Val.textContent = `${o2}%`;
    this.o2Val.classList.toggle('on-target', onTarget);
    this.o2Target.textContent = `${lvl.targetO2}%`;
    this.o2BarFill.style.width = `${Math.max(0, Math.min(100, this.sim.oxygenation))}%`;
    this.o2TargetMarker.style.left = `${lvl.targetO2}%`;

    const sustainPct = Math.min(100, (this.sim.sustainTimer / lvl.sustainSeconds) * 100);
    this.sustainFill.style.width = `${sustainPct}%`;

    this.metricSa.textContent = `${Math.round(this.sim.surfaceArea)} m²`;
    this.metricVol.textContent = `${this.sim.volumeUsed}/${this.sim.volumeAvailable}`;
    this.metricRatio.textContent = this.sim.saToVRatio.toFixed(1);
    this.metricAtp.textContent = `${Math.floor(this.sim.atp)}`;

    this.syncZoneButtons();

    this.toolButtons.forEach((btn) => {
      const tool = btn.dataset.tool as ToolId;
      btn.classList.toggle('active', tool === this.sim.selectedTool);
    });

    (['elastic', 'enzyme', 'scaffolding'] as UpgradeId[]).forEach((id) => {
      const cur = this.sim.upgrades[id];
      const meta = UPGRADE_META[id];
      const cost = this.sim.getUpgradeCost(id);
      const costEl = document.getElementById(`cost-${id}`);
      const pipsEl = document.getElementById(`pips-${id}`);
      const btn = this.upgradeButtons.find((b) => b.dataset.upgrade === id);

      if (costEl) {
        costEl.textContent = cur >= meta.maxLevel ? 'MAX' : `${cost} ATP`;
      }
      if (pipsEl) {
        const pips = Array.from(pipsEl.querySelectorAll('.upg-pip'));
        pips.forEach((pip, i) => pip.classList.toggle('filled', i < cur));
      }
      if (btn) {
        btn.disabled = cur >= meta.maxLevel || this.sim.atp < cost;
      }
    });
  }
}
