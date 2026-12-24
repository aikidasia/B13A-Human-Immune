import { SECTORS } from './levels';
import { GameStateSnapshot, TOOL_COSTS, TOOL_HINTS, ToolType } from './types';

export interface HudCallbacks {
  onStartSector: (sectorIndex: number) => void;
  onSelectTool: (tool: ToolType) => void;
  onStepCycle: () => void;
  onRestart: () => void;
  onToggleMute: () => boolean;
}

export class HudController {
  private callbacks: HudCallbacks;
  private selectedTitleSector = 0;
  private alertTimer: number | null = null;

  private hudTop = document.getElementById('hud-top')!;
  private hudBottom = document.getElementById('hud-bottom')!;
  private hudAlert = document.getElementById('hud-alert')!;
  private overlayTitle = document.getElementById('overlay-title')!;
  private overlayEnd = document.getElementById('overlay-end')!;

  private elSectorLabel = document.getElementById('hud-sector-label')!;
  private elSectorName = document.getElementById('hud-sector-name')!;
  private elTokens = document.getElementById('hud-tokens')!;
  private elRegen = document.getElementById('hud-regen')!;
  private elRegenFill = document.getElementById('hud-regen-fill')!;
  private elRegenTarget = document.getElementById('hud-regen-target')!;
  private elScar = document.getElementById('hud-scar')!;
  private elNecrosis = document.getElementById('hud-necrosis')!;
  private elCycle = document.getElementById('hud-cycle')!;
  private elCycleFill = document.getElementById('hud-cycle-fill')!;
  private elToolHint = document.getElementById('tool-hint')!;
  private btnMute = document.getElementById('btn-mute')!;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;

  private elEndKicker = document.getElementById('end-kicker')!;
  private elEndTitle = document.getElementById('end-title')!;
  private elEndDesc = document.getElementById('end-desc')!;
  private elEndRegen = document.getElementById('end-regen')!;
  private elEndCleared = document.getElementById('end-cleared')!;
  private elEndScore = document.getElementById('end-score')!;
  private btnNextSector = document.getElementById('btn-next-sector') as HTMLButtonElement;
  private btnRetryEnd = document.getElementById('btn-retry-end') as HTMLButtonElement;

  private toolButtons: Record<ToolType, HTMLButtonElement>;

  constructor(callbacks: HudCallbacks) {
    this.callbacks = callbacks;
    this.toolButtons = {
      vessel: document.getElementById('tool-vessel') as HTMLButtonElement,
      nutrient: document.getElementById('tool-nutrient') as HTMLButtonElement,
      hepatocyte: document.getElementById('tool-hepatocyte') as HTMLButtonElement,
    };

    this.buildSectorPills();
    this.bindEvents();
  }

  private buildSectorPills(): void {
    const container = document.getElementById('title-sector-pills')!;
    container.innerHTML = '';
    SECTORS.forEach((sec, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `sector-pill${idx === this.selectedTitleSector ? ' selected' : ''}`;
      btn.textContent = `${idx + 1}. ${sec.name}`;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.selectedTitleSector = idx;
        Array.from(container.children).forEach((el, i) => {
          el.classList.toggle('selected', i === idx);
        });
      });
      container.appendChild(btn);
    });
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => {
      this.callbacks.onStartSector(this.selectedTitleSector);
    });

    (['vessel', 'nutrient', 'hepatocyte'] as ToolType[]).forEach((tool) => {
      this.toolButtons[tool].addEventListener('click', () => {
        this.callbacks.onSelectTool(tool);
      });
    });

    document.getElementById('btn-step')!.addEventListener('click', () => {
      this.callbacks.onStepCycle();
    });

    document.getElementById('btn-restart')!.addEventListener('click', () => {
      this.callbacks.onRestart();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.setMuteLabel(muted);
    });

    this.btnNextSector.addEventListener('click', () => {
      const nextIdx = (this.lastSectorIndex + 1) % SECTORS.length;
      this.callbacks.onStartSector(nextIdx);
    });

    this.btnRetryEnd.addEventListener('click', () => {
      this.callbacks.onRestart();
    });
  }

  private lastSectorIndex = 0;

  public setReady(ready: boolean): void {
    this.btnStart.disabled = !ready;
  }

  public setMuteLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'MUTED' : 'SFX ON';
  }

  public showAlert(message: string, tone: 'warn' | 'good' = 'warn', durationMs = 2400): void {
    this.hudAlert.textContent = message;
    this.hudAlert.classList.toggle('good', tone === 'good');
    this.hudAlert.classList.add('visible');
    if (this.alertTimer !== null) {
      window.clearTimeout(this.alertTimer);
    }
    this.alertTimer = window.setTimeout(() => {
      this.hudAlert.classList.remove('visible');
      this.alertTimer = null;
    }, durationMs);
  }

  public sync(snap: GameStateSnapshot, loseReason = ''): void {
    this.lastSectorIndex = snap.sectorIndex;
    const sec = SECTORS[snap.sectorIndex] ?? SECTORS[0];

    const isTitle = snap.screen === 'title';
    const isPlaying = snap.screen === 'playing';
    const isEnd = snap.screen === 'victory' || snap.screen === 'gameover';

    this.overlayTitle.classList.toggle('hidden', !isTitle);
    this.overlayEnd.classList.toggle('hidden', !isEnd);
    this.hudTop.classList.toggle('hidden', isTitle);
    this.hudBottom.classList.toggle('hidden', !isPlaying);

    this.elSectorLabel.textContent = sec.label;
    this.elSectorName.textContent = sec.name;
    this.elTokens.textContent = String(snap.tokens);
    this.elRegen.textContent = `${snap.regenPct}% / ${snap.targetRegenPct}%`;
    this.elRegenFill.style.width = `${Math.min(100, snap.regenPct)}%`;
    this.elRegenTarget.style.left = `${snap.targetRegenPct}%`;
    this.elScar.textContent = `${snap.scarPct}%`;
    this.elNecrosis.textContent = `${snap.necrosisCount}/${snap.maxNecrosis}`;
    this.elCycle.textContent = `#${snap.cycleCount}`;
    this.elCycleFill.style.width = `${Math.round(snap.cycleProgress * 100)}%`;

    this.elToolHint.textContent = TOOL_HINTS[snap.selectedTool];

    (['vessel', 'nutrient', 'hepatocyte'] as ToolType[]).forEach((tool) => {
      const btn = this.toolButtons[tool];
      btn.classList.toggle('active', snap.selectedTool === tool);
      btn.classList.toggle('cant-afford', snap.tokens < TOOL_COSTS[tool]);
    });

    if (isEnd) {
      if (snap.screen === 'victory') {
        const hasNext = snap.sectorIndex < SECTORS.length - 1;
        this.elEndKicker.textContent = `${sec.label} · REGENERATION COMPLETE`;
        this.elEndTitle.textContent = 'LIVER TISSUE RESTORED';
        this.elEndDesc.textContent = hasNext
          ? `Vascularized hepatocytes reached ${snap.regenPct}% and outpaced fibrosis. Ready for the next hepatic sector.`
          : `All hepatic sectors regenerated! Vascularized hepatocytes reached ${snap.regenPct}% across the core lobule.`;
        this.btnNextSector.textContent = hasNext ? 'NEXT SECTOR' : 'PLAY SECTOR 01';
        this.btnNextSector.classList.remove('hidden');
      } else {
        this.elEndKicker.textContent = `${sec.label} · FIBROSIS OVERLOAD`;
        this.elEndTitle.textContent = 'SECTOR NECROSIS';
        this.elEndDesc.textContent =
          loseReason || 'Inflammatory scarring and necrosis overtook critical working tissue.';
        this.btnNextSector.classList.add('hidden');
      }
      this.elEndRegen.textContent = `${snap.regenPct}%`;
      this.elEndCleared.textContent = String(snap.scarsCleared);
      this.elEndScore.textContent = String(snap.score);
    }
  }
}
