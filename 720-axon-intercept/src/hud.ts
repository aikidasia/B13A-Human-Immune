import { BestRecord, GameStateSnapshot, TreatmentId } from './types';

export interface HudCallbacks {
  onStart: () => void;
  onRestart: () => void;
  onPauseToggle: () => void;
  onMuteToggle: () => boolean;
  onTreatmentPress: (id: TreatmentId) => void;
}

export class HudController {
  private readonly hudRoot = document.getElementById('hud-root')!;
  private readonly titleOverlay = document.getElementById('title-overlay')!;
  private readonly pauseOverlay = document.getElementById('pause-overlay')!;
  private readonly resultOverlay = document.getElementById('result-overlay')!;

  private readonly cardDistance = document.getElementById('card-distance')!;
  private readonly cardImmunity = document.getElementById('card-immunity')!;
  private readonly cardTissue = document.getElementById('card-tissue')!;

  private readonly valDistance = document.getElementById('val-distance')!;
  private readonly barDistance = document.getElementById('bar-distance')!;
  private readonly valSpeed = document.getElementById('val-speed')!;
  private readonly valDay = document.getElementById('val-day')!;

  private readonly valImmunity = document.getElementById('val-immunity')!;
  private readonly barImmunity = document.getElementById('bar-immunity')!;
  private readonly barImmunityTarget = document.getElementById('bar-immunity-target')!;
  private readonly valDoses = document.getElementById('val-doses')!;
  private readonly valImmState = document.getElementById('val-imm-state')!;

  private readonly valTissue = document.getElementById('val-tissue')!;
  private readonly barTissue = document.getElementById('bar-tissue')!;
  private readonly valHotspots = document.getElementById('val-hotspots')!;
  private readonly valTissueState = document.getElementById('val-tissue-state')!;

  private readonly eventBanner = document.getElementById('event-banner')!;
  private readonly actionHint = document.getElementById('action-hint')!;
  private readonly metaVaccine = document.getElementById('meta-vaccine')!;

  private readonly btnStart = document.getElementById('btn-start')!;
  private readonly btnResume = document.getElementById('btn-resume')!;
  private readonly btnRestart = document.getElementById('btn-restart')!;
  private readonly btnMute = document.getElementById('btn-mute')!;
  private readonly btnPause = document.getElementById('btn-pause')!;

  private readonly titleBest = document.getElementById('title-best')!;
  private readonly resultBest = document.getElementById('result-best')!;
  private readonly resultEyebrow = document.getElementById('result-eyebrow')!;
  private readonly resultTitle = document.getElementById('result-title')!;
  private readonly resultDesc = document.getElementById('result-desc')!;
  private readonly resDistance = document.getElementById('res-distance')!;
  private readonly resTissue = document.getElementById('res-tissue')!;
  private readonly resScore = document.getElementById('res-score')!;

  private readonly treatButtons = new Map<TreatmentId, HTMLButtonElement>();
  private readonly isCoarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  private lastNoticeId = -1;
  private lastScreen = '';
  private bestRecord: BestRecord = { bestScore: 0, wins: 0, runs: 0 };

  constructor(private readonly callbacks: HudCallbacks) {
    const buttons = document.querySelectorAll<HTMLButtonElement>('.treat-btn[data-treat]');
    buttons.forEach((btn) => {
      const id = btn.dataset.treat as TreatmentId;
      this.treatButtons.set(id, btn);
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.callbacks.onTreatmentPress(id);
      });
    });

    this.btnStart.addEventListener('click', () => this.callbacks.onStart());
    this.btnResume.addEventListener('click', () => this.callbacks.onPauseToggle());
    this.btnRestart.addEventListener('click', () => this.callbacks.onRestart());
    this.btnPause.addEventListener('click', () => this.callbacks.onPauseToggle());
    this.btnMute.addEventListener('click', () => {
      const muted = this.callbacks.onMuteToggle();
      this.syncMuteButton(muted);
    });

    // Keyboard shortcuts (1-5, Space, M, Enter)
    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      if (e.key === '1') this.callbacks.onTreatmentPress('immunoglobulin');
      else if (e.key === '2') this.callbacks.onTreatmentPress('vaccine');
      else if (e.key === '3') this.callbacks.onTreatmentPress('precision');
      else if (e.key === '4') this.callbacks.onTreatmentPress('suppress');
      else if (e.key === '5') this.callbacks.onTreatmentPress('glial');
      else if (e.key === 'm' || e.key === 'M') {
        const muted = this.callbacks.onMuteToggle();
        this.syncMuteButton(muted);
      } else if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
        if (this.lastScreen === 'playing' || this.lastScreen === 'paused') {
          e.preventDefault();
          this.callbacks.onPauseToggle();
        }
      } else if (e.key === 'Enter') {
        if (this.lastScreen === 'title') this.callbacks.onStart();
        else if (this.lastScreen === 'gameover') this.callbacks.onRestart();
      }
    });
  }

  public setBestRecord(record: BestRecord): void {
    this.bestRecord = record;
    const txt =
      record.bestScore > 0
        ? `Best Protocol Score: ${record.bestScore}  •  CNS Saved: ${record.wins}/${record.runs}`
        : '';
    this.titleBest.textContent = txt;
    this.resultBest.textContent = txt;
  }

  public syncMuteButton(muted: boolean): void {
    this.btnMute.textContent = muted ? 'OFF' : 'SFX';
    this.btnMute.style.opacity = muted ? '0.6' : '1';
  }

  public render(snap: GameStateSnapshot): void {
    // Screen visibility transitions
    if (snap.screen !== this.lastScreen) {
      this.lastScreen = snap.screen;
      this.titleOverlay.classList.toggle('hidden', snap.screen !== 'title');
      this.pauseOverlay.classList.toggle('hidden', snap.screen !== 'paused');
      this.resultOverlay.classList.toggle('hidden', snap.screen !== 'gameover');
      this.hudRoot.classList.toggle('hidden', snap.screen === 'title');

      if (snap.screen === 'gameover') {
        this.populateResult(snap);
      }
    }

    if (snap.screen === 'title') return;

    // 1. Axonal Distance telemetry
    this.valDistance.textContent = `${snap.distanceMm} mm`;
    const travelPct = Math.max(
      0,
      Math.min(100, ((snap.maxDistanceMm - snap.distanceMm) / snap.maxDistanceMm) * 100)
    );
    this.barDistance.style.width = `${travelPct.toFixed(1)}%`;
    this.valSpeed.textContent = `${snap.speedMmPerDay} mm/day`;
    this.valDay.textContent = `Day ${snap.day}`;
    this.cardDistance.classList.toggle('alert', snap.distanceMm <= 240);

    // 2. Adaptive Immunity telemetry
    this.valImmunity.textContent = `${snap.adaptiveImmunity}%`;
    this.barImmunity.style.width = `${snap.adaptiveImmunity}%`;
    this.barImmunityTarget.style.left = `${snap.immunityTarget}%`;
    this.valDoses.textContent = `Vaccine: ${Math.min(snap.vaccineDoses, snap.maxVaccineDoses)} / ${snap.maxVaccineDoses}`;
    this.valImmState.textContent =
      snap.suppressTimer > 0
        ? `Paused (${snap.suppressTimer.toFixed(1)}s)`
        : snap.adaptiveImmunity < snap.immunityTarget
          ? 'Ramping ↑'
          : snap.vaccineDoses === 0
            ? 'Unprimed'
            : 'Ready for Booster';
    this.cardImmunity.classList.toggle('suppressed', snap.suppressTimer > 0);

    // 3. Nerve Tissue telemetry
    this.valTissue.textContent = `${snap.tissueHealth}%`;
    this.barTissue.style.width = `${snap.tissueHealth}%`;
    this.barTissue.classList.toggle('low', snap.tissueHealth < 45);
    this.valHotspots.textContent = `Hotspots: ${snap.activeHotspots}`;
    this.valTissueState.textContent =
      snap.suppressTimer > 0
        ? 'Protected'
        : snap.overactiveImmunity
          ? 'OVERACTIVE!'
          : snap.activeHotspots > 0
            ? 'Inflamed'
            : 'Stable';
    this.cardTissue.classList.toggle(
      'alert',
      snap.overactiveImmunity || snap.tissueHealth < 40
    );
    this.cardTissue.classList.toggle('suppressed', snap.suppressTimer > 0);

    // 4. Clinical Event Banner
    if (snap.notice.id !== this.lastNoticeId) {
      this.lastNoticeId = snap.notice.id;
      this.eventBanner.textContent = snap.notice.text;
      this.eventBanner.className = snap.notice.tone === 'info' ? '' : snap.notice.tone;
    }

    // 5. Treatment Buttons & Cooldowns
    const nextDose = Math.min(snap.vaccineDoses + 1, snap.maxVaccineDoses);
    this.metaVaccine.textContent =
      snap.vaccineDoses >= snap.maxVaccineDoses ? 'Top-up Booster' : `Dose ${nextDose} / ${snap.maxVaccineDoses}`;

    for (const [id, btn] of this.treatButtons.entries()) {
      const cd = snap.cooldowns[id];
      const maxCd = snap.maxCooldowns[id];
      const fill = btn.querySelector<HTMLElement>('.treat-cd-fill')!;
      const cdTxt = btn.querySelector<HTMLElement>('.treat-cd-text')!;

      const isSelected = snap.selectedTreatment === id;
      btn.classList.toggle('selected', isSelected);
      btn.classList.toggle('on-cooldown', cd > 0.05);

      const pulseVaccine =
        id === 'vaccine' && cd <= 0.05 && snap.immunityTarget < 100 && snap.adaptiveImmunity >= snap.immunityTarget - 5;
      btn.classList.toggle('pulse-ready', pulseVaccine);

      fill.style.width = cd > 0 ? `${Math.min(100, (cd / maxCd) * 100).toFixed(1)}%` : '0%';
      cdTxt.textContent = cd > 0.05 ? `${Math.ceil(cd)}s` : id === 'vaccine' || id === 'suppress' ? 'CAST' : 'READY';
    }

    // 6. Contextual Action Hint
    const verb = this.isCoarse ? 'Tap' : 'Click';
    switch (snap.selectedTreatment) {
      case 'immunoglobulin':
        this.actionHint.textContent = `${verb} any silver axon segment to deploy Immunoglobulin and slow the virus.`;
        break;
      case 'precision':
        this.actionHint.textContent = `${verb} an inflamed (red) or debris-jammed (amber) axon segment to clear it.`;
        break;
      case 'glial':
        this.actionHint.textContent = `${verb} any vulnerable axon segment to wrap it in protective Glial Coating.`;
        break;
      default:
        this.actionHint.textContent = `${verb} a silver axon segment to apply targeted treatments, or press Vaccine Booster [2].`;
        break;
    }
  }

  private populateResult(snap: GameStateSnapshot): void {
    this.resDistance.textContent = `${snap.distanceMm} mm`;
    this.resTissue.textContent = `${snap.tissueHealth}%`;
    this.resScore.textContent = `${snap.score}`;

    if (snap.outcome === 'win') {
      this.resultEyebrow.textContent = 'Central Nervous System Protected';
      this.resultTitle.className = 'result-title-win';
      this.resultTitle.textContent = 'VIRUS INTERCEPTED';
      this.resultDesc.textContent = `Adaptive immunity reached 100% on Day ${snap.day}, flooding the nerve pathway with neutralizing antibodies ${snap.distanceMm} mm before the Blood-Brain Barrier. Post-exposure prophylaxis succeeded!`;
    } else if (snap.outcome === 'breach') {
      this.resultEyebrow.textContent = 'Blood-Brain Barrier Breached';
      this.resultTitle.className = 'result-title-lose';
      this.resultTitle.textContent = 'CNS INFILTRATED';
      this.resultDesc.textContent = `The neurotropic virus completed its axonal journey on Day ${snap.day} with Adaptive Immunity at ${snap.adaptiveImmunity}%. Administer Vaccine Boosters earlier and slow the virus with Immunoglobulin along the nerve highway.`;
    } else {
      this.resultEyebrow.textContent = 'Severe Neuro-Inflammation';
      this.resultTitle.className = 'result-title-lose';
      this.resultTitle.textContent = 'NERVE TISSUE COLLAPSE';
      this.resultDesc.textContent = `Unchecked inflammation hotspots and overactive immunity degraded peripheral nerve integrity on Day ${snap.day}. Combine Precision Clear, Glial Coating, and temporary Immune Suppression to safeguard tissue.`;
    }

    this.setBestRecord(this.bestRecord);
  }
}
