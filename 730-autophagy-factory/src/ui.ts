import type { HudSnapshot, ToolType, UpgradeId } from './types';

export interface UiCallbacks {
  onStart: () => void;
  onReplay: () => void;
  onSelectTool: (tool: ToolType) => void;
  onBuyUpgrade: (id: UpgradeId) => void;
  onToggleMute: () => boolean;
}

export const UPGRADE_COSTS: Record<UpgradeId, number[]> = {
  arms: [25, 50, 85],
  acid: [35, 65],
  scanner: [40, 75],
  repair: [30],
};

export class FactoryUI {
  private hudLayer: HTMLElement;
  private titleOverlay: HTMLElement;
  private gameoverOverlay: HTMLElement;

  private effVal: HTMLElement;
  private effFill: HTMLElement;
  private aaVal: HTMLElement;
  private waveVal: HTMLElement;
  private scoreVal: HTMLElement;
  private fastingBanner: HTMLElement;
  private muteBtn: HTMLButtonElement;

  private titleHighScore: HTMLElement;
  private goScore: HTMLElement;
  private goBest: HTMLElement;
  private goRecycled: HTMLElement;
  private goViruses: HTMLElement;

  private toolButtons: NodeListOf<HTMLButtonElement>;
  private upgButtons: Record<UpgradeId, HTMLButtonElement>;

  private callbacks: UiCallbacks;
  private currentScreen: HudSnapshot['screen'] = 'title';

  constructor(callbacks: UiCallbacks) {
    this.callbacks = callbacks;

    this.hudLayer = document.getElementById('hud-layer')!;
    this.titleOverlay = document.getElementById('title-overlay')!;
    this.gameoverOverlay = document.getElementById('gameover-overlay')!;

    this.effVal = document.getElementById('hud-eff-val')!;
    this.effFill = document.getElementById('hud-eff-fill')!;
    this.aaVal = document.getElementById('hud-aa-val')!;
    this.waveVal = document.getElementById('hud-wave-val')!;
    this.scoreVal = document.getElementById('hud-score-val')!;
    this.fastingBanner = document.getElementById('fasting-banner')!;
    this.muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;

    this.titleHighScore = document.getElementById('title-highscore')!;
    this.goScore = document.getElementById('go-score')!;
    this.goBest = document.getElementById('go-best')!;
    this.goRecycled = document.getElementById('go-recycled')!;
    this.goViruses = document.getElementById('go-viruses')!;

    this.toolButtons = document.querySelectorAll<HTMLButtonElement>('.tool-btn');
    this.upgButtons = {
      arms: document.getElementById('upg-arms') as HTMLButtonElement,
      acid: document.getElementById('upg-acid') as HTMLButtonElement,
      scanner: document.getElementById('upg-scanner') as HTMLButtonElement,
      repair: document.getElementById('upg-repair') as HTMLButtonElement,
    };

    this.bindEvents();
  }

  private bindEvents(): void {
    const startBtn = document.getElementById('btn-start') as HTMLButtonElement;
    const replayBtn = document.getElementById('btn-replay') as HTMLButtonElement;

    startBtn.addEventListener('click', () => this.callbacks.onStart());
    replayBtn.addEventListener('click', () => this.callbacks.onReplay());

    this.muteBtn.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.setMuteIcon(muted);
    });

    this.toolButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        const tool = btn.dataset.tool as ToolType;
        if (tool) this.callbacks.onSelectTool(tool);
      });
    });

    (Object.keys(this.upgButtons) as UpgradeId[]).forEach((id) => {
      this.upgButtons[id].addEventListener('click', () => {
        this.callbacks.onBuyUpgrade(id);
      });
    });

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.key === '1') this.callbacks.onSelectTool('tag');
      else if (e.key === '2') this.callbacks.onSelectTool('shield');
      else if (e.key === '3') this.callbacks.onSelectTool('pulse');
      else if (e.key === 'm' || e.key === 'M') {
        const muted = this.callbacks.onToggleMute();
        this.setMuteIcon(muted);
      } else if (e.key === 'Enter' || e.key === ' ') {
        if (this.currentScreen === 'title') {
          e.preventDefault();
          this.callbacks.onStart();
        } else if (this.currentScreen === 'gameover') {
          e.preventDefault();
          this.callbacks.onReplay();
        }
      }
    });
  }

  public setMuteIcon(muted: boolean): void {
    this.muteBtn.innerHTML = muted
      ? '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#ff5d6c" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><line x1="23" y1="9" x2="17" y2="15"></line><line x1="17" y1="9" x2="23" y2="15"></line></svg>'
      : '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4af2c8" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M15.54 8.46a5 5 0 0 1 0 7.07"></path><path d="M19.07 4.93a10 10 0 0 1 0 14.14"></path></svg>';
  }

  public update(snap: HudSnapshot): void {
    this.currentScreen = snap.screen;

    this.hudLayer.classList.toggle('hidden', snap.screen !== 'playing');
    this.titleOverlay.classList.toggle('hidden', snap.screen !== 'title');
    this.gameoverOverlay.classList.toggle('hidden', snap.screen !== 'gameover');

    const eff = Math.max(0, Math.min(100, Math.round(snap.efficiency)));
    this.effVal.textContent = `${eff}%`;
    this.effFill.style.width = `${eff}%`;
    this.effFill.classList.toggle('warn', eff <= 55 && eff > 28);
    this.effFill.classList.toggle('crit', eff <= 28);

    this.aaVal.textContent = `${Math.floor(snap.aminoAcids)}`;
    this.waveVal.textContent = `${snap.wave}`;
    this.scoreVal.textContent = `${Math.floor(snap.score)}`;

    if (snap.fastingActive) {
      this.fastingBanner.classList.add('active');
      this.fastingBanner.textContent = `FASTING 2× AA • ${Math.ceil(snap.fastingRemaining)}s`;
    } else {
      this.fastingBanner.classList.remove('active');
    }

    this.toolButtons.forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.tool === snap.activeTool);
    });

    this.updateUpgradeButton('arms', snap.upgrades.arms, UPGRADE_COSTS.arms, snap.aminoAcids, false);
    this.updateUpgradeButton('acid', snap.upgrades.acid, UPGRADE_COSTS.acid, snap.aminoAcids, false);
    this.updateUpgradeButton('scanner', snap.upgrades.scanner, UPGRADE_COSTS.scanner, snap.aminoAcids, false);
    this.updateUpgradeButton('repair', 0, UPGRADE_COSTS.repair, snap.aminoAcids, snap.efficiency >= 99);

    this.titleHighScore.textContent = `BEST SCORE: ${Math.floor(snap.bestScore)}`;

    if (snap.screen === 'gameover') {
      this.goScore.textContent = `${Math.floor(snap.score)}`;
      this.goBest.textContent = `${Math.floor(snap.bestScore)}`;
      this.goRecycled.textContent = `${snap.recycledCount}`;
      this.goViruses.textContent = `${snap.virusesNeutralized}`;
    }
  }

  private updateUpgradeButton(
    id: UpgradeId,
    level: number,
    costs: number[],
    aa: number,
    fullBlock: boolean,
  ): void {
    const btn = this.upgButtons[id];
    const costEl = btn.querySelector('.upgrade-cost')!;
    const lvlEl = btn.querySelector('.upgrade-lvl')!;

    if (id === 'repair') {
      const cost = costs[0];
      costEl.textContent = `${cost} AA`;
      lvlEl.textContent = fullBlock ? 'FULL' : '+18% EFF';
      const canBuy = !fullBlock && aa >= cost;
      btn.disabled = !canBuy;
      btn.classList.toggle('affordable', canBuy);
      return;
    }

    const maxLvl = costs.length;
    if (level >= maxLvl) {
      costEl.textContent = 'MAX';
      lvlEl.textContent = `LVL ${maxLvl}/${maxLvl}`;
      btn.disabled = true;
      btn.classList.remove('affordable');
    } else {
      const cost = costs[level];
      costEl.textContent = `${cost} AA`;
      lvlEl.textContent = `LVL ${level}/${maxLvl}`;
      const canBuy = aa >= cost;
      btn.disabled = !canBuy;
      btn.classList.toggle('affordable', canBuy);
    }
  }
}
