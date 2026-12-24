import { ANTIBIOTIC_IDS, type AntibioticId, type UpgradeId } from './types';
import type { Simulation } from './simulation';

export interface UICallbacks {
  onStart: () => void;
  onRestart: () => void;
  onToggleAntibiotic: (id: AntibioticId) => void;
  onDeployPhages: () => void;
  onDeployFlush: () => void;
  onToggleMute: () => boolean;
  onTogglePause: () => void;
  onChooseUpgrade: (id: UpgradeId) => void;
}

export class UIController {
  private healthVal = document.getElementById('hud-health-val')!;
  private healthBar = document.getElementById('hud-health-bar')!;
  private resistVal = document.getElementById('hud-resist-val')!;
  private resistBar = document.getElementById('hud-resist-bar')!;
  private creditsVal = document.getElementById('hud-credits-val')!;
  private roundVal = document.getElementById('hud-round-val')!;
  private timerVal = document.getElementById('hud-timer-val')!;
  private envChip = document.getElementById('hud-env-chip')!;
  private alertBanner = document.getElementById('hud-alert-banner')!;
  private scoreVal = document.getElementById('hud-score-val')!;
  private tipStrip = document.getElementById('hud-tip-strip')!;

  private btnMute = document.getElementById('btn-mute') as HTMLButtonElement;
  private btnPause = document.getElementById('btn-pause') as HTMLButtonElement;
  private btnStart = document.getElementById('btn-start') as HTMLButtonElement;
  private btnRestart = document.getElementById('btn-restart') as HTMLButtonElement;
  private btnPhage = document.getElementById('btn-phage') as HTMLButtonElement;
  private btnFlush = document.getElementById('btn-flush') as HTMLButtonElement;

  private hudLayer = document.getElementById('hud-layer')!;
  private overlayTitle = document.getElementById('overlay-title')!;
  private overlayUpgrade = document.getElementById('overlay-upgrade')!;
  private overlayEnd = document.getElementById('overlay-end')!;

  private upgradeBadge = document.getElementById('upgrade-badge')!;
  private upgradeSummary = document.getElementById('upgrade-summary')!;
  private upgradeGrid = document.getElementById('upgrade-grid')!;

  private endBadge = document.getElementById('end-badge')!;
  private endTitle = document.getElementById('end-title')!;
  private endDesc = document.getElementById('end-desc')!;
  private endScore = document.getElementById('end-score')!;
  private endBest = document.getElementById('end-best')!;
  private endRound = document.getElementById('end-round')!;
  private endResist = document.getElementById('end-resist')!;

  private abButtons: Record<AntibioticId, HTMLButtonElement>;
  private abStatus: Record<AntibioticId, HTMLElement>;
  private abPct: Record<AntibioticId, HTMLElement>;
  private abProg: Record<AntibioticId, HTMLElement>;
  private phageProg = document.getElementById('prog-phage')!;
  private flushProg = document.getElementById('prog-flush')!;
  private phageStatus = document.getElementById('status-phage')!;
  private flushStatus = document.getElementById('status-flush')!;

  private callbacks: UICallbacks;
  private lastScreen = '';

  constructor(callbacks: UICallbacks) {
    this.callbacks = callbacks;

    this.abButtons = {
      amber: document.getElementById('btn-ab-amber') as HTMLButtonElement,
      magenta: document.getElementById('btn-ab-magenta') as HTMLButtonElement,
      violet: document.getElementById('btn-ab-violet') as HTMLButtonElement,
    };
    this.abStatus = {
      amber: document.getElementById('status-amber')!,
      magenta: document.getElementById('status-magenta')!,
      violet: document.getElementById('status-violet')!,
    };
    this.abPct = {
      amber: document.getElementById('pct-amber')!,
      magenta: document.getElementById('pct-magenta')!,
      violet: document.getElementById('pct-violet')!,
    };
    this.abProg = {
      amber: document.getElementById('prog-amber')!,
      magenta: document.getElementById('prog-magenta')!,
      violet: document.getElementById('prog-violet')!,
    };

    this.bindEvents();
    this.applyDeviceCopy();
  }

  private applyDeviceCopy(): void {
    const coarse = window.matchMedia?.('(pointer: coarse)').matches;
    if (coarse) {
      this.tipStrip.textContent = 'Tap any sector to deploy a Buffer Shield · Finish courses to avoid Evolution Trap';
    }
  }

  private bindEvents(): void {
    this.btnStart.addEventListener('click', () => this.callbacks.onStart());
    this.btnRestart.addEventListener('click', () => this.callbacks.onRestart());
    this.btnPhage.addEventListener('click', () => this.callbacks.onDeployPhages());
    this.btnFlush.addEventListener('click', () => this.callbacks.onDeployFlush());
    this.btnPause.addEventListener('click', () => this.callbacks.onTogglePause());
    this.btnMute.addEventListener('click', () => {
      const muted = this.callbacks.onToggleMute();
      this.updateMuteIcon(muted);
    });

    for (const id of ANTIBIOTIC_IDS) {
      this.abButtons[id].addEventListener('click', () => this.callbacks.onToggleAntibiotic(id));
    }
  }

  public updateMuteIcon(muted: boolean): void {
    this.btnMute.textContent = muted ? '🔇' : '🔊';
  }

  public sync(sim: Simulation): void {
    // Vitals
    const hp = Math.round(sim.health);
    this.healthVal.textContent = `${hp}%`;
    this.healthBar.style.width = `${hp}%`;
    this.healthBar.classList.toggle('low', hp <= 35);

    const resist = sim.getResistancePct();
    this.resistVal.textContent = `${resist}%`;
    this.resistBar.style.width = `${resist}%`;

    this.creditsVal.textContent = `${Math.floor(sim.credits)}`;
    this.scoreVal.textContent = `${Math.floor(sim.score)}`;
    this.roundVal.textContent = `Round ${sim.round}`;

    const secs = Math.max(0, Math.ceil(sim.roundTimer));
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');
    this.timerVal.textContent = `${mm}:${ss}`;

    // Environment Chip
    this.envChip.className = 'env-chip';
    if (sim.envState === 'nutrient_surge') {
      this.envChip.classList.add('nutrient');
      this.envChip.textContent = 'Nutrient Surge';
    } else if (sim.envState === 'temp_drop') {
      this.envChip.classList.add('cold');
      this.envChip.textContent = '28°C Temp Drop';
    } else {
      this.envChip.textContent = '37°C Stable';
    }

    // Alert Banner
    if (sim.alert.timer > 0 && sim.alert.text) {
      this.alertBanner.textContent = sim.alert.text;
      this.alertBanner.className = `alert-banner visible ${sim.alert.tone}`;
    } else {
      this.alertBanner.className = 'alert-banner';
    }

    // Pause icon
    this.btnPause.innerHTML =
      sim.screen === 'paused'
        ? '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>'
        : '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>';

    // Antibiotic Dock Buttons
    const keys: Record<AntibioticId, string> = { amber: '[Q]', magenta: '[W]', violet: '[E]' };
    for (const id of ANTIBIOTIC_IDS) {
      const c = sim.courses[id];
      const btn = this.abButtons[id];
      btn.classList.toggle('active', c.active);
      btn.disabled = sim.screen !== 'playing' || (!c.active && (c.cooldown > 0 || sim.credits < c.cost));

      if (c.active) {
        const pct = Math.round(c.progress * 100);
        this.abStatus[id].textContent = 'STOP = TRAP!';
        this.abPct[id].textContent = `${pct}%`;
        this.abProg[id].style.width = `${pct}%`;
      } else if (c.cooldown > 0) {
        const cdPct = Math.round((c.cooldown / c.maxCooldown) * 100);
        this.abStatus[id].textContent = `CD ${c.cooldown.toFixed(1)}s`;
        this.abPct[id].textContent = keys[id];
        this.abProg[id].style.width = `${cdPct}%`;
      } else {
        this.abStatus[id].textContent = 'Start Course';
        this.abPct[id].textContent = keys[id];
        this.abProg[id].style.width = '0%';
      }
    }

    // Phage & Flush Buttons
    this.btnPhage.disabled = sim.screen !== 'playing' || sim.phageCooldown > 0 || sim.credits < 24;
    if (sim.phageCooldown > 0) {
      this.phageStatus.textContent = `CD ${sim.phageCooldown.toFixed(1)}s`;
      this.phageProg.style.width = `${Math.round((sim.phageCooldown / sim.phageMaxCooldown) * 100)}%`;
    } else {
      this.phageStatus.textContent = 'Hunt Resistant';
      this.phageProg.style.width = '0%';
    }

    this.btnFlush.disabled = sim.screen !== 'playing' || sim.flushCooldown > 0 || sim.credits < 28;
    if (sim.flushCooldown > 0) {
      this.flushStatus.textContent = `CD ${sim.flushCooldown.toFixed(1)}s`;
      this.flushProg.style.width = `${Math.round((sim.flushCooldown / sim.flushMaxCooldown) * 100)}%`;
    } else {
      this.flushStatus.textContent = 'Clear Surface';
      this.flushProg.style.width = '0%';
    }

    // Screen Overlay Transitions
    if (this.lastScreen !== sim.screen) {
      this.lastScreen = sim.screen;
      this.hudLayer.classList.toggle('hidden', sim.screen !== 'playing');
      this.overlayTitle.classList.toggle('hidden', sim.screen !== 'title');
      this.overlayUpgrade.classList.toggle('hidden', sim.screen !== 'upgrade');
      this.overlayEnd.classList.toggle('hidden', sim.screen !== 'gameover' && sim.screen !== 'paused');

      if (sim.screen === 'upgrade') {
        this.renderUpgradeModal(sim);
      } else if (sim.screen === 'gameover') {
        this.endBadge.textContent = 'Critical Decline';
        this.endTitle.textContent = 'Superbug Takeover';
        this.endDesc.textContent =
          'Resistant plasmids overran the petri dish and patient vitals collapsed. Complete full courses and pair phages early!';
        this.endScore.textContent = `${Math.floor(sim.score)}`;
        this.endBest.textContent = `${Math.floor(sim.highScore)}`;
        this.endRound.textContent = `${sim.round}`;
        this.endResist.textContent = `${sim.peakResistancePct}%`;
        this.btnRestart.textContent = 'Retry Containment';
      } else if (sim.screen === 'paused') {
        this.endBadge.textContent = 'Simulation Paused';
        this.endTitle.textContent = 'Containment Hold';
        this.endDesc.textContent = 'Petri dish simulation is paused. Resume when ready to continue treatment.';
        this.endScore.textContent = `${Math.floor(sim.score)}`;
        this.endBest.textContent = `${Math.floor(sim.highScore)}`;
        this.endRound.textContent = `${sim.round}`;
        this.endResist.textContent = `${sim.peakResistancePct}%`;
        this.btnRestart.textContent = 'Resume Containment';
      }
    }
  }

  private renderUpgradeModal(sim: Simulation): void {
    const eradicated = sim.bacteria.length === 0;
    this.upgradeBadge.textContent = eradicated
      ? `Round ${sim.round} · Colony Eradicated!`
      : `Round ${sim.round} Stabilized`;
    this.upgradeSummary.textContent = eradicated
      ? `Total eradication bonus awarded! Choose an upgrade before Round ${sim.round + 1}.`
      : `Patient stable at ${Math.round(sim.health)}%. Choose one lab upgrade before Round ${sim.round + 1}.`;

    this.upgradeGrid.innerHTML = '';
    for (const upg of sim.offeredUpgrades) {
      const level = sim.upgrades[upg.id] || 0;
      const card = document.createElement('button');
      card.className = 'upgrade-card';
      card.innerHTML = `
        <div>
          <div class="upgrade-tag">${upg.tag}${level > 0 ? ` · LV ${level + 1}` : ''}</div>
          <div class="upgrade-title">${upg.title}</div>
        </div>
        <div class="upgrade-desc">${upg.description}</div>
        <div class="upgrade-pick">Install Upgrade →</div>
      `;
      card.addEventListener('click', () => this.callbacks.onChooseUpgrade(upg.id));
      this.upgradeGrid.appendChild(card);
    }
  }
}
