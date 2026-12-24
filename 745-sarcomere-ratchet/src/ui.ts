import { CHALLENGES, MAX_UPGRADE_LEVEL, UPGRADE_DEFS, computeFiberStats, getUpgradeCost } from './config';
import type { ChallengeId, HudSnapshot, RunSummary, SaveData, UpgradeLevels } from './types';

export interface UiCallbacks {
  onStartTrial: () => void;
  onSelectChallenge: (id: ChallengeId) => void;
  onChangeFiberMix: (fastPct: number) => void;
  onBuyUpgrade: (key: keyof UpgradeLevels) => void;
  onReturnToSetup: () => void;
  onRetryTrial: () => void;
  onToggleMute: () => boolean;
  onPull: () => void;
  onFlush: () => void;
  onStabilize: () => void;
}

export class GameUI {
  private cb: UiCallbacks;
  private save: SaveData;

  private hudEl = document.getElementById('hud')!;
  private overlayTitle = document.getElementById('overlay-title')!;
  private overlaySummary = document.getElementById('overlay-summary')!;
  private fatigueTint = document.getElementById('fatigue-tint')!;

  private sliderEl = document.getElementById('fiber-slider') as HTMLInputElement;
  private mixSlowEl = document.getElementById('mix-slow-pct')!;
  private mixFastEl = document.getElementById('mix-fast-pct')!;
  private titleBioEl = document.getElementById('title-biopoints')!;
  private summaryBioEl = document.getElementById('summary-biopoints')!;
  private challengeGrid = document.getElementById('challenge-grid')!;
  private upgradeGrid = document.getElementById('upgrade-grid')!;

  // Stat bars on title screen
  private statPowerVal = document.getElementById('stat-power-val')!;
  private statPowerBar = document.getElementById('stat-power-bar')!;
  private statEndurVal = document.getElementById('stat-endur-val')!;
  private statEndurBar = document.getElementById('stat-endur-bar')!;
  private statAtpVal = document.getElementById('stat-atp-val')!;
  private statAtpBar = document.getElementById('stat-atp-bar')!;
  private statPrecVal = document.getElementById('stat-prec-val')!;
  private statPrecBar = document.getElementById('stat-prec-bar')!;

  // HUD elements
  private hudAtpVal = document.getElementById('hud-atp-val')!;
  private hudAtpFill = document.getElementById('hud-atp-fill')!;
  private hudLacVal = document.getElementById('hud-lactate-val')!;
  private hudLacFill = document.getElementById('hud-lactate-fill')!;
  private hudProgLabel = document.getElementById('hud-prog-label')!;
  private hudProgVal = document.getElementById('hud-prog-val')!;
  private hudProgFill = document.getElementById('hud-prog-fill')!;
  private hudMixVal = document.getElementById('hud-mix-val')!;
  private hudComboVal = document.getElementById('hud-combo-val')!;
  private hudScoreVal = document.getElementById('hud-score-val')!;
  private hudAlert = document.getElementById('hud-alert')!;
  private hudHint = document.getElementById('hud-hint')!;

  private btnMute = document.getElementById('btn-mute')!;
  private btnFlush = document.getElementById('btn-flush')!;
  private btnStabilize = document.getElementById('btn-stabilize')!;
  private btnPull = document.getElementById('btn-pull')!;
  private subFlush = document.getElementById('sub-flush')!;
  private subStabilize = document.getElementById('sub-stabilize')!;
  private subPull = document.getElementById('sub-pull')!;

  // Summary elements
  private summaryHeading = document.getElementById('summary-heading')!;
  private summarySub = document.getElementById('summary-sub')!;
  private summaryStats = document.getElementById('summary-stats')!;
  private sumProgress = document.getElementById('sum-progress')!;
  private sumSyncs = document.getElementById('sum-syncs')!;
  private sumLactate = document.getElementById('sum-lactate')!;
  private sumEarned = document.getElementById('sum-earned')!;

  private alertTimer: number | null = null;
  private isTouchDevice = false;

  constructor(initialSave: SaveData, cb: UiCallbacks) {
    this.save = initialSave;
    this.cb = cb;
    this.isTouchDevice = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    this.bindEvents();
    this.updateControlCopy();
    this.syncSetupFromSave();
  }

  private bindEvents(): void {
    this.sliderEl.addEventListener('input', () => {
      const val = Number(this.sliderEl.value);
      this.cb.onChangeFiberMix(val);
    });

    document.getElementById('btn-start')!.addEventListener('click', () => {
      this.cb.onStartTrial();
    });

    document.getElementById('btn-open-upgrades')!.addEventListener('click', () => {
      this.showUpgradeLabOnly();
    });

    document.getElementById('btn-menu')!.addEventListener('click', () => {
      this.cb.onReturnToSetup();
    });

    document.getElementById('btn-back-setup')!.addEventListener('click', () => {
      this.cb.onReturnToSetup();
    });

    document.getElementById('btn-retry')!.addEventListener('click', () => {
      this.cb.onRetryTrial();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.cb.onToggleMute();
      this.setMuteLabel(muted);
    });

    // Pointerdown for crisp zero-latency touch & mouse action buttons
    const bindAction = (el: HTMLElement, fn: () => void) => {
      el.addEventListener('pointerdown', (e) => {
        e.stopPropagation();
        e.preventDefault();
        fn();
      });
    };
    bindAction(this.btnPull, () => this.cb.onPull());
    bindAction(this.btnFlush, () => this.cb.onFlush());
    bindAction(this.btnStabilize, () => this.cb.onStabilize());
  }

  private updateControlCopy(): void {
    if (this.isTouchDevice) {
      this.subPull.textContent = 'TAP';
      this.subFlush.textContent = 'CLEAR FATIGUE';
      this.subStabilize.textContent = 'FIX ATP DROP';
      this.hudHint.textContent = 'Tap CALCIUM PULL on cyan pulse ring';
    } else {
      this.subPull.textContent = '[SPACE / CLICK]';
      this.subFlush.textContent = '[E / D]';
      this.subStabilize.textContent = '[Q / A]';
      this.hudHint.textContent = 'SPACE / CLICK on cyan pulse ring to ratchet forward';
    }
  }

  setMuteLabel(muted: boolean): void {
    this.btnMute.textContent = muted ? 'SFX OFF' : 'SFX ON';
  }

  updateSave(save: SaveData): void {
    this.save = save;
    this.syncSetupFromSave();
    this.renderUpgrades();
  }

  private syncSetupFromSave(): void {
    this.sliderEl.value = String(this.save.fastTwitchPct);
    const stats = computeFiberStats(this.save.fastTwitchPct, this.save.upgrades);

    this.mixSlowEl.textContent = `${stats.slowTwitchPct}%`;
    this.mixFastEl.textContent = `${stats.fastTwitchPct}%`;
    this.titleBioEl.textContent = String(this.save.bioPoints);
    this.summaryBioEl.textContent = String(this.save.bioPoints);

    this.statPowerVal.textContent = String(stats.powerRating);
    this.statPowerBar.style.width = `${stats.powerRating}%`;
    this.statEndurVal.textContent = String(stats.enduranceRating);
    this.statEndurBar.style.width = `${stats.enduranceRating}%`;
    this.statAtpVal.textContent = String(stats.atpRegenRating);
    this.statAtpBar.style.width = `${stats.atpRegenRating}%`;
    this.statPrecVal.textContent = String(stats.precisionRating);
    this.statPrecBar.style.width = `${stats.precisionRating}%`;

    this.renderChallenges();
  }

  private renderChallenges(): void {
    const ids: ChallengeId[] = ['marathon', 'sprint', 'precision'];
    this.challengeGrid.innerHTML = '';
    for (const id of ids) {
      const cfg = CHALLENGES[id];
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `challenge-card${this.save.selectedChallenge === id ? ' selected' : ''}`;
      const best = this.save.bestScores[id] || 0;
      const done = this.save.completedChallenges.includes(id);
      btn.innerHTML = `
        <span class="challenge-tag">${cfg.tag}</span>
        <span class="challenge-name">${cfg.name}${done ? ' ✓' : ''}</span>
        <span class="challenge-desc">${cfg.description}</span>
        <span class="challenge-rec">${cfg.recommendedMix}${best > 0 ? ` • Best ${best}` : ''}</span>
      `;
      btn.addEventListener('click', () => {
        this.cb.onSelectChallenge(id);
      });
      this.challengeGrid.appendChild(btn);
    }
  }

  private renderUpgrades(): void {
    this.upgradeGrid.innerHTML = '';
    this.summaryBioEl.textContent = String(this.save.bioPoints);
    this.titleBioEl.textContent = String(this.save.bioPoints);

    for (const def of UPGRADE_DEFS) {
      const lvl = this.save.upgrades[def.key];
      const maxed = lvl >= MAX_UPGRADE_LEVEL;
      const cost = getUpgradeCost(def, lvl);
      const canBuy = !maxed && this.save.bioPoints >= cost;

      const card = document.createElement('div');
      card.className = 'upgrade-card';
      card.innerHTML = `
        <div class="upgrade-title">${def.name}</div>
        <div class="upgrade-level">Level ${lvl} / ${MAX_UPGRADE_LEVEL}</div>
        <div class="upgrade-desc">${def.description}</div>
      `;

      const buyBtn = document.createElement('button');
      buyBtn.type = 'button';
      buyBtn.className = 'upgrade-buy';
      buyBtn.disabled = !canBuy;
      buyBtn.textContent = maxed ? 'MAXED OUT' : `UPGRADE (${cost} BIO-PTS)`;
      buyBtn.addEventListener('click', () => {
        this.cb.onBuyUpgrade(def.key);
      });
      card.appendChild(buyBtn);
      this.upgradeGrid.appendChild(card);
    }
  }

  showTitle(): void {
    this.hudEl.classList.add('hidden');
    this.overlaySummary.classList.add('hidden');
    this.overlayTitle.classList.remove('hidden');
    this.setFatigueVisual(0);
    this.syncSetupFromSave();
  }

  showPlaying(challengeId: ChallengeId): void {
    this.overlayTitle.classList.add('hidden');
    this.overlaySummary.classList.add('hidden');
    this.hudEl.classList.remove('hidden');
    if (challengeId === 'precision') {
      this.hudHint.textContent = this.isTouchDevice
        ? 'Tap CALCIUM PULL inside the green tension zone'
        : 'SPACE / CLICK inside the green micro-tension zone';
    } else {
      this.updateControlCopy();
    }
  }

  showUpgradeLabOnly(): void {
    this.overlayTitle.classList.add('hidden');
    this.hudEl.classList.add('hidden');
    this.overlaySummary.classList.remove('hidden');
    this.summaryHeading.textContent = 'Cellular Upgrade Lab';
    this.summarySub.textContent = 'Invest Bio-Points in ATP Boosters, Capillary Networks, and Calcium Channels.';
    this.summaryStats.classList.add('hidden');
    this.renderUpgrades();
  }

  showSummary(summary: RunSummary): void {
    this.hudEl.classList.add('hidden');
    this.overlayTitle.classList.add('hidden');
    this.overlaySummary.classList.remove('hidden');
    this.summaryStats.classList.remove('hidden');
    this.setFatigueVisual(0);

    const cfg = CHALLENGES[summary.challengeId];
    this.summaryHeading.textContent = summary.victory ? `${cfg.shortLabel} Cleared!` : 'Muscle Fiber Stalled';
    this.summarySub.textContent = summary.reason;
    this.sumProgress.textContent = summary.progressText;
    this.sumSyncs.textContent = String(summary.perfectSyncs);
    this.sumLactate.textContent = `${Math.round(summary.peakLactate)}%`;
    this.sumEarned.textContent = `+${summary.earnedBioPoints}`;

    this.renderUpgrades();
  }

  showAlert(text: string, kind: 'normal' | 'lactate' | 'atp' | 'good' = 'normal', durationMs = 2100): void {
    this.hudAlert.textContent = text;
    this.hudAlert.classList.remove('alert-lactate', 'alert-atp', 'alert-good');
    if (kind === 'lactate') this.hudAlert.classList.add('alert-lactate');
    if (kind === 'atp') this.hudAlert.classList.add('alert-atp');
    if (kind === 'good') this.hudAlert.classList.add('alert-good');
    this.hudAlert.classList.add('visible');

    if (this.alertTimer !== null) {
      window.clearTimeout(this.alertTimer);
    }
    this.alertTimer = window.setTimeout(() => {
      this.hudAlert.classList.remove('visible');
      this.alertTimer = null;
    }, durationMs);
  }

  updateHud(snap: HudSnapshot): void {
    const atp = Math.max(0, Math.min(100, snap.atp));
    const lac = Math.max(0, Math.min(100, snap.lactate));
    const prog = Math.max(0, Math.min(100, snap.progressPct));

    this.hudAtpVal.textContent = `${Math.round(atp)}%`;
    this.hudAtpFill.style.width = `${atp}%`;

    this.hudLacVal.textContent = `${Math.round(lac)}%`;
    this.hudLacFill.style.width = `${lac}%`;

    this.hudProgLabel.textContent = snap.progressLabel;
    this.hudProgVal.textContent = snap.progressText;
    this.hudProgFill.style.width = `${prog}%`;

    const slow = 100 - snap.fastTwitchPct;
    this.hudMixVal.textContent = `${slow}S/${snap.fastTwitchPct}F`;
    this.hudComboVal.textContent = `x${snap.combo}`;
    this.hudScoreVal.textContent = String(Math.round(snap.score));

    // Action button states
    this.btnFlush.classList.toggle('cooldown', snap.flushCooldownPct > 0.01);
    this.btnFlush.classList.toggle('urgent', snap.lactateSurgeActive && snap.flushCooldownPct <= 0.01);
    this.btnStabilize.classList.toggle('urgent', snap.atpDropActive);

    this.setFatigueVisual(lac / 100);
  }

  setFatigueVisual(ratio: number): void {
    const clamped = Math.max(0, Math.min(1, ratio));
    // Smoothly creep a desaturated tint + subtle fatigue vignette as lactic acid rises
    const sat = 1 - clamped * 0.72;
    const contrast = 1 - clamped * 0.08;
    const vigAlpha = clamped * 0.42;
    this.fatigueTint.style.backdropFilter = `saturate(${sat.toFixed(2)}) contrast(${contrast.toFixed(2)})`;
    (this.fatigueTint.style as CSSStyleDeclaration & { webkitBackdropFilter?: string }).webkitBackdropFilter =
      `saturate(${sat.toFixed(2)}) contrast(${contrast.toFixed(2)})`;
    this.fatigueTint.style.background =
      `radial-gradient(circle at 50% 50%, transparent 38%, rgba(44, 38, 62, ${vigAlpha.toFixed(2)}) 100%)`;
  }
}
