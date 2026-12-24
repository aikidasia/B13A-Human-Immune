import type { LabAudio } from '../audio/LabAudio';
import type { TrialEngine } from '../simulation/TrialEngine';
import type { EngineSnapshot } from '../types';

function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing DOM element #${id}`);
  return node as T;
}

export class LabUI {
  private engine: TrialEngine;
  private audio: LabAudio;

  // Top HUD
  private valCase = el<HTMLSpanElement>('val-case');
  private valScore = el<HTMLSpanElement>('val-score');
  private valAccuracy = el<HTMLSpanElement>('val-accuracy');
  private btnMute = el<HTMLButtonElement>('btn-mute');
  private btnHelp = el<HTMLButtonElement>('btn-help');

  // Case Banner
  private caseBanner = el<HTMLDivElement>('case-banner');
  private bannerCode = el<HTMLSpanElement>('banner-code');
  private bannerTitle = el<HTMLSpanElement>('banner-title');
  private bannerMarker = el<HTMLSpanElement>('banner-marker');

  // Title Overlay
  private titleOverlay = el<HTMLDivElement>('title-overlay');
  private btnStart = el<HTMLButtonElement>('btn-start');

  // Setup Dock
  private setupDock = el<HTMLDivElement>('setup-dock');
  private optTrustStd = el<HTMLButtonElement>('opt-trust-std');
  private optTrustWarm = el<HTMLButtonElement>('opt-trust-warm');
  private optRitualCap = el<HTMLButtonElement>('opt-ritual-cap');
  private optRitualBrand = el<HTMLButtonElement>('opt-ritual-brand');
  private optBlindStrict = el<HTMLButtonElement>('opt-blind-strict');
  private optBlindLoose = el<HTMLButtonElement>('opt-blind-loose');
  private btnSeal = el<HTMLButtonElement>('btn-seal');
  private btnRun = el<HTMLButtonElement>('btn-run');

  // Running Dock
  private runningDock = el<HTMLDivElement>('running-dock');
  private valProgress = el<HTMLSpanElement>('val-progress');
  private barProgress = el<HTMLDivElement>('bar-progress');
  private liveASubj = el<HTMLSpanElement>('live-a-subj');
  private liveAObj = el<HTMLSpanElement>('live-a-obj');
  private liveBSubj = el<HTMLSpanElement>('live-b-subj');
  private liveBObj = el<HTMLSpanElement>('live-b-obj');

  // Event Banner
  private eventBanner = el<HTMLDivElement>('event-banner');
  private eventTitle = el<HTMLDivElement>('event-title');
  private eventDesc = el<HTMLDivElement>('event-desc');
  private eventTimerFill = el<HTMLDivElement>('event-timer-fill');
  private btnEventAction = el<HTMLButtonElement>('btn-event-action');

  // Verdict Modal
  private verdictModal = el<HTMLDivElement>('verdict-modal');
  private verdictHeading = el<HTMLHeadingElement>('verdict-heading');
  private unblindGate = el<HTMLDivElement>('unblind-gate');
  private btnUnblind = el<HTMLButtonElement>('btn-unblind');
  private verdictDataWrap = el<HTMLDivElement>('verdict-data-wrap');
  private resActiveCode = el<HTMLSpanElement>('res-active-code');
  private resActiveSubj = el<HTMLSpanElement>('res-active-subj');
  private barActiveSubj = el<HTMLDivElement>('bar-active-subj');
  private lblActiveObj = el<HTMLSpanElement>('lbl-active-obj');
  private resActiveObj = el<HTMLSpanElement>('res-active-obj');
  private barActiveObj = el<HTMLDivElement>('bar-active-obj');
  private resPlaceboCode = el<HTMLSpanElement>('res-placebo-code');
  private resPlaceboSubj = el<HTMLSpanElement>('res-placebo-subj');
  private barPlaceboSubj = el<HTMLDivElement>('bar-placebo-subj');
  private lblPlaceboObj = el<HTMLSpanElement>('lbl-placebo-obj');
  private resPlaceboObj = el<HTMLSpanElement>('res-placebo-obj');
  private barPlaceboObj = el<HTMLDivElement>('bar-placebo-obj');
  private btnApprove = el<HTMLButtonElement>('btn-approve');
  private btnReject = el<HTMLButtonElement>('btn-reject');

  // Feedback Modal
  private feedbackModal = el<HTMLDivElement>('feedback-modal');
  private feedbackTitle = el<HTMLHeadingElement>('feedback-title');
  private feedbackPoints = el<HTMLSpanElement>('feedback-points');
  private feedbackBody = el<HTMLDivElement>('feedback-body');
  private feedbackScience = el<HTMLDivElement>('feedback-science');
  private btnRerun = el<HTMLButtonElement>('btn-rerun');
  private btnNextTrial = el<HTMLButtonElement>('btn-next-trial');

  // Summary Modal
  private summaryModal = el<HTMLDivElement>('summary-modal');
  private summaryRank = el<HTMLSpanElement>('summary-rank');
  private sumScore = el<HTMLDivElement>('sum-score');
  private sumBest = el<HTMLDivElement>('sum-best');
  private sumAccuracy = el<HTMLDivElement>('sum-accuracy');
  private sumInsights = el<HTMLDivElement>('sum-insights');
  private btnReplayCampaign = el<HTMLButtonElement>('btn-replay-campaign');
  private btnRandomStudy = el<HTMLButtonElement>('btn-random-study');

  // Help Modal
  private helpModal = el<HTMLDivElement>('help-modal');
  private btnCloseHelp = el<HTMLButtonElement>('btn-close-help');

  constructor(engine: TrialEngine, audio: LabAudio) {
    this.engine = engine;
    this.audio = audio;
    this.bindEvents();
    this.render(this.engine.getSnapshot());
    this.engine.on('change', (snap) => this.render(snap));
  }

  private bindEvents(): void {
    const unlock = () => this.audio.unlockAndStartBgm();

    this.btnStart.addEventListener('click', () => {
      unlock();
      this.engine.startCampaign();
    });

    this.btnMute.addEventListener('click', () => {
      const muted = this.audio.toggleMute();
      this.btnMute.textContent = muted ? 'SFX OFF' : 'SFX ON';
    });

    this.btnHelp.addEventListener('click', () => {
      unlock();
      this.audio.playClick();
      this.helpModal.classList.toggle('hidden');
    });

    this.btnCloseHelp.addEventListener('click', () => {
      this.audio.playClick();
      this.helpModal.classList.add('hidden');
    });

    // Context toggles
    this.optTrustStd.addEventListener('click', () => {
      unlock();
      this.engine.setBedsideTrust('standard');
    });
    this.optTrustWarm.addEventListener('click', () => {
      unlock();
      this.engine.setBedsideTrust('warm');
    });
    this.optRitualCap.addEventListener('click', () => {
      unlock();
      this.engine.setClinicalRitual('capsule');
    });
    this.optRitualBrand.addEventListener('click', () => {
      unlock();
      this.engine.setClinicalRitual('branded_iv');
    });
    this.optBlindStrict.addEventListener('click', () => {
      unlock();
      this.engine.setBlindProtocol('strict');
    });
    this.optBlindLoose.addEventListener('click', () => {
      unlock();
      this.engine.setBlindProtocol('loose');
    });

    // Trial actions
    this.btnSeal.addEventListener('click', () => {
      unlock();
      this.engine.sealAndRandomize();
    });
    this.btnRun.addEventListener('click', () => {
      unlock();
      this.engine.runTrial();
    });
    this.btnEventAction.addEventListener('click', () => {
      unlock();
      this.engine.resolveEvent();
    });
    this.btnUnblind.addEventListener('click', () => {
      unlock();
      this.engine.unblind();
    });
    this.btnApprove.addEventListener('click', () => {
      unlock();
      this.engine.submitVerdict(true);
    });
    this.btnReject.addEventListener('click', () => {
      unlock();
      this.engine.submitVerdict(false);
    });
    this.btnRerun.addEventListener('click', () => {
      unlock();
      this.engine.rerunTrial();
    });
    this.btnNextTrial.addEventListener('click', () => {
      unlock();
      this.engine.nextTrial();
    });
    this.btnReplayCampaign.addEventListener('click', () => {
      unlock();
      this.engine.startCampaign();
    });
    this.btnRandomStudy.addEventListener('click', () => {
      unlock();
      this.engine.startRandomizedMode();
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', (e) => {
      if (e.key === 'm' || e.key === 'M') {
        const muted = this.audio.toggleMute();
        this.btnMute.textContent = muted ? 'SFX OFF' : 'SFX ON';
        return;
      }
      if (e.key === 'Escape') {
        this.helpModal.classList.add('hidden');
        return;
      }
      const snap = this.engine.getSnapshot();
      if (e.key === 'Enter' || e.key === ' ') {
        if (snap.phase === 'title') {
          e.preventDefault();
          unlock();
          this.engine.startCampaign();
        } else if (snap.phase === 'running' && snap.activeEvent) {
          e.preventDefault();
          this.engine.resolveEvent();
        } else if (snap.phase === 'ready_to_unblind') {
          e.preventDefault();
          this.engine.unblind();
        } else if (snap.phase === 'feedback') {
          e.preventDefault();
          this.engine.nextTrial();
        } else if (snap.phase === 'compromised') {
          e.preventDefault();
          this.engine.rerunTrial();
        }
      }
    });
  }

  private render(s: EngineSnapshot): void {
    // Top HUD
    this.valCase.textContent = `${s.caseIndex + 1} / ${s.totalCases}`;
    this.valScore.textContent = String(s.score);
    this.valAccuracy.textContent =
      s.verdictsSubmitted > 0 ? `${Math.round((s.correctVerdicts / s.verdictsSubmitted) * 100)}%` : '--';
    this.btnMute.textContent = this.audio.isMuted() ? 'SFX OFF' : 'SFX ON';

    // Case Banner
    const showBanner = s.phase !== 'title' && s.phase !== 'summary';
    this.caseBanner.classList.toggle('hidden', !showBanner);
    if (showBanner) {
      this.bannerCode.textContent = s.currentCase.compoundCode;
      this.bannerTitle.textContent = s.currentCase.condition;
      this.bannerMarker.textContent = `Biomarker: ${s.currentCase.biomarkerName}`;
    }

    // Overlays visibility
    this.titleOverlay.classList.toggle('hidden', s.phase !== 'title');
    this.setupDock.classList.toggle('hidden', s.phase !== 'setup');
    this.runningDock.classList.toggle('hidden', s.phase !== 'running');
    this.verdictModal.classList.toggle('hidden', s.phase !== 'ready_to_unblind' && s.phase !== 'verdict');
    this.feedbackModal.classList.toggle('hidden', s.phase !== 'feedback' && s.phase !== 'compromised');
    this.summaryModal.classList.toggle('hidden', s.phase !== 'summary');

    // Setup controls state
    if (s.phase === 'setup') {
      this.optTrustStd.className = `seg-btn${s.context.bedsideTrust === 'standard' ? ' active' : ''}`;
      this.optTrustWarm.className = `seg-btn${s.context.bedsideTrust === 'warm' ? ' active violet' : ''}`;
      this.optRitualCap.className = `seg-btn${s.context.clinicalRitual === 'capsule' ? ' active' : ''}`;
      this.optRitualBrand.className = `seg-btn${s.context.clinicalRitual === 'branded_iv' ? ' active violet' : ''}`;
      this.optBlindStrict.className = `seg-btn${s.context.blindProtocol === 'strict' ? ' active' : ''}`;
      this.optBlindLoose.className = `seg-btn${s.context.blindProtocol === 'loose' ? ' active amber' : ''}`;

      this.btnSeal.textContent = s.isSealed ? '✓ Blind Sealed (Reshuffle)' : '1. Seal & Randomize';
      this.btnRun.disabled = !s.isSealed;
    }

    // Running Telemetry
    if (s.phase === 'running') {
      const pct = Math.round(s.progress * 100);
      this.valProgress.textContent = `${pct}%`;
      this.barProgress.style.width = `${pct}%`;

      const alpha = s.patients.filter((p) => p.arm === 'alpha');
      const beta = s.patients.filter((p) => p.arm === 'beta');
      const avg = (arr: typeof alpha, k: 'subjectiveRelief' | 'objectiveImprovement') =>
        Math.round(arr.reduce((sum, p) => sum + p[k], 0) / Math.max(1, arr.length));

      this.liveASubj.textContent = `${avg(alpha, 'subjectiveRelief')}%`;
      this.liveAObj.textContent = `${avg(alpha, 'objectiveImprovement')}%`;
      this.liveBSubj.textContent = `${avg(beta, 'subjectiveRelief')}%`;
      this.liveBObj.textContent = `${avg(beta, 'objectiveImprovement')}%`;
    }

    // Dynamic Event Banner
    if (s.phase === 'running' && s.activeEvent) {
      const ev = s.activeEvent;
      this.eventBanner.classList.remove('hidden', 'breakthrough', 'nocebo');
      if (ev.type === 'breakthrough') this.eventBanner.classList.add('breakthrough');
      if (ev.type === 'nocebo') this.eventBanner.classList.add('nocebo');
      this.eventTitle.textContent = ev.title;
      this.eventDesc.textContent = ev.description;
      this.btnEventAction.textContent = ev.actionLabel;
      this.btnEventAction.className =
        ev.type === 'breakthrough'
          ? 'btn btn-violet'
          : ev.type === 'nocebo'
            ? 'btn btn-coral'
            : 'btn btn-amber';
      const pctLeft = Math.max(0, Math.min(100, (ev.timeRemaining / ev.duration) * 100));
      this.eventTimerFill.style.width = `${pctLeft}%`;
    } else {
      this.eventBanner.classList.add('hidden');
    }

    // Verdict Modal
    if ((s.phase === 'ready_to_unblind' || s.phase === 'verdict') && s.results) {
      const revealed = s.phase === 'verdict';
      this.verdictHeading.textContent = revealed
        ? `Unblinded Analysis: ${s.currentCase.compoundCode}`
        : `Data Complete: ${s.currentCase.compoundCode}`;
      this.unblindGate.classList.toggle('hidden', revealed);
      this.verdictDataWrap.classList.toggle('hidden', !revealed);

      if (revealed) {
        this.resActiveCode.textContent = `ARM ${s.results.active.code}`;
        this.resActiveSubj.textContent = `${s.results.active.subjectiveRelief}%`;
        this.barActiveSubj.style.width = `${s.results.active.subjectiveRelief}%`;
        this.lblActiveObj.textContent = s.currentCase.biomarkerName;
        this.resActiveObj.textContent = `${s.results.active.objectiveImprovement}%`;
        this.barActiveObj.style.width = `${s.results.active.objectiveImprovement}%`;

        this.resPlaceboCode.textContent = `ARM ${s.results.placebo.code}`;
        this.resPlaceboSubj.textContent = `${s.results.placebo.subjectiveRelief}%`;
        this.barPlaceboSubj.style.width = `${s.results.placebo.subjectiveRelief}%`;
        this.lblPlaceboObj.textContent = s.currentCase.biomarkerName;
        this.resPlaceboObj.textContent = `${s.results.placebo.objectiveImprovement}%`;
        this.barPlaceboObj.style.width = `${s.results.placebo.objectiveImprovement}%`;
      }
    }

    // Feedback / Compromised Modal
    if ((s.phase === 'feedback' || s.phase === 'compromised') && s.lastFeedback) {
      const fb = s.lastFeedback;
      this.feedbackTitle.textContent = fb.headline;
      this.feedbackPoints.textContent = fb.compromised
        ? 'RERUN REQUIRED'
        : fb.pointsAwarded > 0
          ? `+${fb.pointsAwarded} PTS`
          : '+0 PTS';
      this.feedbackPoints.className = `mini-badge ${fb.compromised ? 'amber' : fb.correct ? 'teal' : 'violet'}`;
      this.feedbackBody.textContent = fb.explanation;
      this.feedbackBody.className = `feedback-box${fb.compromised ? ' compromised' : fb.correct ? '' : ' wrong'}`;
      this.feedbackScience.textContent = fb.scienceNote;

      this.btnRerun.classList.toggle('hidden', !fb.compromised);
      this.btnNextTrial.classList.toggle('hidden', fb.compromised);
      this.btnNextTrial.textContent =
        s.caseIndex + 1 >= s.totalCases ? 'View Final Report' : 'Next Trial Case';
    }

    // Summary Modal
    if (s.phase === 'summary') {
      const acc =
        s.verdictsSubmitted > 0 ? Math.round((s.correctVerdicts / s.verdictsSubmitted) * 100) : 0;
      this.sumScore.textContent = String(s.score);
      this.sumBest.textContent = `Best Score: ${s.bestScore}`;
      this.sumAccuracy.textContent = `${acc}%`;
      this.sumInsights.textContent = `Placebo Breakthroughs Logged: ${s.placeboInsights}`;
      this.summaryRank.textContent =
        acc >= 80 ? 'CHIEF INVESTIGATOR' : acc >= 60 ? 'SENIOR RESEARCHER' : 'LAB FELLOW';
    }
  }
}
