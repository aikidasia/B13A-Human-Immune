import { UPGRADE_CATALOG } from './constants';
import type { GameStateSnapshot, UpgradeLevels } from './types';

export interface UIHandlers {
  onStart: () => void;
  onRetry: () => void;
  onNextBatch: () => void;
  onBuyUpgrade: (id: keyof UpgradeLevels) => void;
  onTogglePause: () => void;
  onToggleMute: () => boolean;
  onToggleSpeed: () => void;
}

export class LabUI {
  private hudTop = document.getElementById('hud-top')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private hudBatch = document.getElementById('hud-batch')!;
  private hudScore = document.getElementById('hud-score')!;
  private hudCredits = document.getElementById('hud-credits')!;
  private hudReservesTxt = document.getElementById('hud-reserves-txt')!;
  private hudReservesBar = document.getElementById('hud-reserves-bar')!;
  private hudTumorTxt = document.getElementById('hud-tumor-txt')!;
  private hudTumorBar = document.getElementById('hud-tumor-bar')!;

  private btnSpeed = document.getElementById('btn-speed') as HTMLButtonElement;
  private btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;

  private modalTitle = document.getElementById('modal-title')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private titleBest = document.getElementById('title-best')!;

  private modalShop = document.getElementById('modal-shop')!;
  private shopTitle = document.getElementById('shop-title')!;
  private shopCredits = document.getElementById('shop-credits')!;
  private shopTumor = document.getElementById('shop-tumor')!;
  private shopReserves = document.getElementById('shop-reserves')!;
  private upgradeList = document.getElementById('upgrade-list')!;
  private btnNextBatch = document.getElementById('btn-next-batch') as HTMLButtonElement;

  private modalGameOver = document.getElementById('modal-gameover')!;
  private gameoverTitle = document.getElementById('gameover-title')!;
  private gameoverReason = document.getElementById('gameover-reason')!;
  private goScore = document.getElementById('go-score')!;
  private goOrgans = document.getElementById('go-organs')!;
  private goBest = document.getElementById('go-best')!;
  private btnRetry = document.getElementById('btn-retry') as HTMLButtonElement;

  private toastEl = document.getElementById('toast-banner')!;
  private toastTimer: number | null = null;

  private handlers: UIHandlers;
  private lastScreen = '';
  private lastShopSignature = '';

  constructor(handlers: UIHandlers) {
    this.handlers = handlers;
    this.applyDeviceCopy();

    this.btnStart.addEventListener('click', () => {
      if (!this.btnStart.disabled) {
        this.handlers.onStart();
      }
    });

    this.btnRetry.addEventListener('click', () => {
      this.handlers.onRetry();
    });

    this.btnNextBatch.addEventListener('click', () => {
      this.handlers.onNextBatch();
    });

    this.btnPause.addEventListener('click', () => {
      this.handlers.onTogglePause();
    });

    this.btnSpeed.addEventListener('click', () => {
      this.handlers.onToggleSpeed();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.handlers.onToggleMute();
      this.updateMuteButton(muted);
    });
  }

  private applyDeviceCopy(): void {
    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const hint = document.getElementById('control-hint');
    const titlePipes = document.getElementById('title-hint-pipes');
    const titleValves = document.getElementById('title-hint-valves');
    if (isCoarse) {
      if (hint) hint.textContent = 'Tap pipes to rotate • Tap valves to switch Growth Factor';
      if (titlePipes) titlePipes.textContent = 'Tap pipes to rotate 90° and open branching conduits.';
      if (titleValves) titleValves.textContent = 'Tap valves to cycle Cardiac, Neural, or Blood factors.';
    }
  }

  setReady(highScore: number, bestBatch: number): void {
    this.btnStart.disabled = false;
    this.btnStart.textContent = 'Start Lab';
    if (highScore > 0) {
      this.titleBest.textContent = `Best Score: ${highScore.toLocaleString()} • Highest Batch: ${bestBatch}`;
    } else {
      this.titleBest.textContent = 'Click or tap Start Lab to begin differentiation';
    }
  }

  updateMuteButton(muted: boolean): void {
    this.btnMute.textContent = muted ? 'Muted' : 'SFX On';
  }

  showToast(message: string, tone: 'info' | 'warn' | 'good' = 'info'): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.remove('warn', 'good', 'show');
    if (tone === 'warn') this.toastEl.classList.add('warn');
    if (tone === 'good') this.toastEl.classList.add('good');
    // Force reflow for re-trigger
    void this.toastEl.offsetWidth;
    this.toastEl.classList.add('show');

    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
    }
    this.toastTimer = window.setTimeout(() => {
      this.toastEl.classList.remove('show');
    }, 2400);
  }

  sync(state: GameStateSnapshot): void {
    const showHud = state.screen === 'playing' || state.screen === 'shop';
    this.hudTop.classList.toggle('visible', showHud);
    this.hudBottom.classList.toggle('visible', state.screen === 'playing');

    this.hudBatch.textContent = `${state.batch}`;
    this.hudScore.textContent = `${Math.floor(state.score).toLocaleString()}`;
    this.hudCredits.textContent = `${state.credits}`;

    const resVal = Math.max(0, Math.round(state.reserves));
    const resMax = Math.max(1, Math.round(state.maxReserves));
    const resPct = Math.max(0, Math.min(100, (resVal / resMax) * 100));
    this.hudReservesTxt.textContent = `${resVal} / ${resMax}`;
    this.hudReservesBar.style.width = `${resPct}%`;

    const tumorPct = Math.max(0, Math.min(100, Math.round(state.tumorRisk)));
    this.hudTumorTxt.textContent = `${tumorPct}%`;
    this.hudTumorBar.style.width = `${tumorPct}%`;

    this.btnPause.textContent = state.paused ? 'Resume' : 'Pause';
    this.btnSpeed.textContent = state.fastMode ? '1.6x' : '1x';

    // Modal visibility
    if (state.screen !== this.lastScreen) {
      this.lastScreen = state.screen;
      this.modalTitle.classList.toggle('hidden', state.screen !== 'title');
      this.modalShop.classList.toggle('hidden', state.screen !== 'shop');
      this.modalGameOver.classList.toggle('hidden', state.screen !== 'gameover');

      if (state.screen === 'title' && state.highScore > 0) {
        this.titleBest.textContent = `Best Score: ${state.highScore.toLocaleString()}`;
      }

      if (state.screen === 'gameover') {
        const isReserves = state.reserves <= 0;
        this.gameoverTitle.textContent = isReserves
          ? 'Chemical Reserves Depleted'
          : 'Uncontrolled Tumor Growth';
        this.gameoverReason.textContent =
          state.gameOverReason ||
          'Cellular instability exceeded safe thresholds. Recalibrate and try again.';
        this.goScore.textContent = `${Math.floor(state.score).toLocaleString()}`;
        this.goOrgans.textContent = `${state.organsCompletedTotal}`;
        this.goBest.textContent = `${Math.floor(state.highScore).toLocaleString()}`;
      }
    }

    if (state.screen === 'shop') {
      const sig = `${state.batch}|${state.credits}|${Math.round(state.tumorRisk)}|${Math.round(state.reserves)}|${JSON.stringify(state.upgrades)}`;
      if (sig !== this.lastShopSignature) {
        this.lastShopSignature = sig;
        this.renderShop(state);
      }
    }
  }

  private renderShop(state: GameStateSnapshot): void {
    this.shopTitle.textContent = `Batch ${state.batch} Complete`;
    this.shopCredits.textContent = `${state.credits}`;
    this.shopTumor.textContent = `${Math.round(state.tumorRisk)}%`;
    this.shopReserves.textContent = `${Math.round(state.reserves)} / ${Math.round(state.maxReserves)}`;
    this.btnNextBatch.textContent = `Start Batch ${state.batch + 1}`;

    this.upgradeList.innerHTML = '';
    for (const def of UPGRADE_CATALOG) {
      const lvl = state.upgrades[def.id];
      const cost = def.baseCost + lvl * def.costStep;
      const isMax = !def.isConsumable && lvl >= def.maxLevel;
      const canAfford = state.credits >= cost && !isMax;

      const card = document.createElement('div');
      card.className = 'upgrade-card';
      card.innerHTML = `
        <div>
          <div class="upgrade-top">
            <span class="upgrade-name">${def.name}</span>
            <span class="upgrade-lvl">${def.isConsumable ? 'Consumable' : `Lv ${lvl}/${def.maxLevel}`}</span>
          </div>
          <div class="upgrade-desc">${def.desc}</div>
        </div>
      `;

      const btn = document.createElement('button');
      btn.className = 'buy-btn';
      btn.disabled = !canAfford;
      btn.textContent = isMax ? 'MAXED' : `Buy (${cost} Credits)`;
      btn.addEventListener('click', () => {
        this.handlers.onBuyUpgrade(def.id);
      });

      card.appendChild(btn);
      this.upgradeList.appendChild(card);
    }
  }
}
