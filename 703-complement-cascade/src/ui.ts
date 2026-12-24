import { NODE_CONFIGS, OVERLOAD_MAX_CHARGE, PASSIVE_TRICKLE_PER_SEC } from './config';
import { isMuted, toggleMute } from './audio';
import { ScreenState, ToolType } from './types';

export interface UIHandlers {
  onStart: () => void;
  onRestart: () => void;
  onSelectTool: (tool: ToolType) => void;
  onTriggerOverload: () => void;
  onTogglePause: () => void;
}

export class GameUI {
  private hudTop: HTMLElement;
  private hudBottom: HTMLElement;
  private titleModal: HTMLElement;
  private endModal: HTMLElement;
  private plasmaEl: HTMLElement;
  private trickleEl: HTMLElement;
  private waveEl: HTMLElement;
  private livesEl: HTMLElement;
  private scoreEl: HTMLElement;
  private muteBtn: HTMLButtonElement;
  private pauseBtn: HTMLButtonElement;
  private overloadBtn: HTMLButtonElement;
  private overloadLabel: HTMLElement;
  private overloadMeter: HTMLElement;
  private bossBarWrap: HTMLElement;
  private bossNameEl: HTMLElement;
  private bossFillEl: HTMLElement;
  private toastEl: HTMLElement;
  private endEyebrow: HTMLElement;
  private endTitle: HTMLElement;
  private endDesc: HTMLElement;
  private endScore: HTMLElement;
  private endPops: HTMLElement;
  private endBest: HTMLElement;
  private hintEl: HTMLElement;
  private toolBtns: Map<ToolType, HTMLButtonElement> = new Map();
  private toastTimeout: number | null = null;

  constructor(handlers: UIHandlers) {
    this.hudTop = document.getElementById('hud-top')!;
    this.hudBottom = document.getElementById('hud-bottom')!;
    this.titleModal = document.getElementById('title-modal')!;
    this.endModal = document.getElementById('end-modal')!;
    this.plasmaEl = document.getElementById('hud-plasma')!;
    this.trickleEl = document.getElementById('hud-trickle')!;
    this.waveEl = document.getElementById('hud-wave')!;
    this.livesEl = document.getElementById('hud-lives')!;
    this.scoreEl = document.getElementById('hud-score')!;
    this.muteBtn = document.getElementById('btn-mute') as HTMLButtonElement;
    this.pauseBtn = document.getElementById('btn-pause') as HTMLButtonElement;
    this.overloadBtn = document.getElementById('btn-overload') as HTMLButtonElement;
    this.overloadLabel = document.getElementById('overload-label')!;
    this.overloadMeter = document.getElementById('overload-meter')!;
    this.bossBarWrap = document.getElementById('boss-bar-wrap')!;
    this.bossNameEl = document.getElementById('boss-name')!;
    this.bossFillEl = document.getElementById('boss-fill')!;
    this.toastEl = document.getElementById('toast-banner')!;
    this.endEyebrow = document.getElementById('end-eyebrow')!;
    this.endTitle = document.getElementById('end-title')!;
    this.endDesc = document.getElementById('end-desc')!;
    this.endScore = document.getElementById('end-score')!;
    this.endPops = document.getElementById('end-pops')!;
    this.endBest = document.getElementById('end-best')!;
    this.hintEl = document.getElementById('control-hint')!;

    const isCoarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (isCoarse) {
      this.hintEl.textContent =
        'Tap hex socket to place • Drag between nodes to wire • Tap node near Boss to Flip & Siphon';
    }

    const startBtn = document.getElementById('btn-start') as HTMLButtonElement;
    const restartBtn = document.getElementById('btn-restart') as HTMLButtonElement;
    startBtn.addEventListener('click', () => handlers.onStart());
    restartBtn.addEventListener('click', () => handlers.onRestart());

    const tools: ToolType[] = ['c3b', 'mac', 'snare', 'flip'];
    for (const t of tools) {
      const btn = document.getElementById(`tool-${t}`) as HTMLButtonElement;
      if (btn) {
        this.toolBtns.set(t, btn);
        btn.addEventListener('click', () => handlers.onSelectTool(t));
      }
    }

    this.overloadBtn.addEventListener('click', () => handlers.onTriggerOverload());
    this.pauseBtn.addEventListener('click', () => handlers.onTogglePause());
    this.muteBtn.addEventListener('click', () => {
      toggleMute();
      this.syncMuteButton();
    });
    this.syncMuteButton();
  }

  public syncMuteButton(): void {
    this.muteBtn.textContent = isMuted() ? 'SFX OFF' : 'SFX ON';
  }

  public setScreen(screen: ScreenState): void {
    const playing = screen === 'playing';
    this.hudTop.classList.toggle('visible', playing);
    this.hudBottom.classList.toggle('visible', playing);
    this.titleModal.classList.toggle('visible', screen === 'title');
    this.endModal.classList.toggle('visible', screen === 'gameover' || screen === 'victory');
    if (!playing) {
      this.bossBarWrap.classList.remove('visible');
    }
  }

  public showEndModal(
    victory: boolean,
    score: number,
    pops: number,
    bestScore: number,
    wave: number,
    totalWaves: number
  ): void {
    this.endEyebrow.textContent = victory ? 'Bloodstream Sterilized' : 'Tissue Barrier Breached';
    this.endTitle.textContent = victory ? 'STERILE CLEARANCE' : 'CASCADE OVERRUN';
    this.endDesc.textContent = victory
      ? `All ${totalWaves} waves neutralized! Your molecular circuit popped the Apex Biofilm Leviathan cleanly.`
      : `Pathogens breached vital tissue on Wave ${wave}. Rewire your C3b cascades and MAC rings to hold the vessel.`;
    this.endScore.textContent = String(Math.floor(score));
    this.endPops.textContent = String(pops);
    this.endBest.textContent = String(Math.floor(bestScore));
    this.setScreen(victory ? 'victory' : 'gameover');
  }

  public updateHud(data: {
    plasma: number;
    trickleRate: number;
    wave: number;
    totalWaves: number;
    lives: number;
    score: number;
    overloadCharge: number;
    selectedTool: ToolType;
    paused: boolean;
    boss: { name: string; hp: number; maxHp: number } | null;
  }): void {
    this.plasmaEl.textContent = String(Math.floor(data.plasma));
    const rate = Math.round(data.trickleRate * 10) / 10;
    this.trickleEl.textContent = `+${rate.toFixed(rate % 1 === 0 ? 0 : 1)}/s`;
    this.waveEl.textContent = `${data.wave} / ${data.totalWaves}`;
    this.livesEl.textContent = String(Math.max(0, data.lives));
    this.scoreEl.textContent = String(Math.floor(data.score));
    this.pauseBtn.textContent = data.paused ? 'RESUME' : 'PAUSE';

    // Tool selection & affordability
    for (const [tool, btn] of this.toolBtns.entries()) {
      btn.classList.toggle('active', tool === data.selectedTool);
      if (tool !== 'flip') {
        const cost = NODE_CONFIGS[tool].cost;
        btn.classList.toggle('cant-afford', data.plasma < cost);
      } else {
        btn.classList.toggle('boss-pulse', Boolean(data.boss));
      }
    }

    // Overload meter
    const pct = Math.min(100, Math.floor((data.overloadCharge / OVERLOAD_MAX_CHARGE) * 100));
    const ready = data.overloadCharge >= OVERLOAD_MAX_CHARGE;
    this.overloadBtn.classList.toggle('ready', ready);
    this.overloadLabel.textContent = ready ? 'FIRE PULSE!' : `${pct}%`;
    this.overloadMeter.style.width = `${pct}%`;

    // Boss bar
    if (data.boss) {
      this.bossBarWrap.classList.add('visible');
      this.bossNameEl.textContent = data.boss.name.toUpperCase();
      const ratio = Math.max(0, Math.min(1, data.boss.hp / Math.max(1, data.boss.maxHp)));
      this.bossFillEl.style.width = `${ratio * 100}%`;
    } else {
      this.bossBarWrap.classList.remove('visible');
    }
  }

  public showToast(message: string, durationMs = 2800): void {
    this.toastEl.textContent = message;
    this.toastEl.classList.add('visible');
    if (this.toastTimeout !== null) {
      window.clearTimeout(this.toastTimeout);
    }
    this.toastTimeout = window.setTimeout(() => {
      this.toastEl.classList.remove('visible');
      this.toastTimeout = null;
    }, durationMs);
  }
}

export { PASSIVE_TRICKLE_PER_SEC };
