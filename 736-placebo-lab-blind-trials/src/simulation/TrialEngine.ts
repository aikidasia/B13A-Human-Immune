import EventEmitter from 'eventemitter3';
import { CAMPAIGN_TRIALS, generateRandomizedTrials } from '../data/trials';
import type {
  ActiveLabEvent,
  BedsideTrust,
  BlindProtocol,
  ClinicalRitual,
  CohortPatient,
  ContextSettings,
  EngineSnapshot,
  FeedbackData,
  GameScreen,
  LabEventType,
  TrialCase,
  TrialPhase,
  TrialResults,
} from '../types';

export interface EngineEvents {
  change: (snapshot: EngineSnapshot) => void;
  sfx: (name: 'click' | 'vial' | 'chime' | 'breakthrough' | 'alert' | 'success' | 'error') => void;
  pulse: (kind: 'seal' | 'dose' | 'event_ok' | 'unblind', podId?: number) => void;
}

const TRIAL_DURATION_SEC = 9.5;

export class TrialEngine extends EventEmitter<EngineEvents> {
  private screen: GameScreen = 'title';
  private phase: TrialPhase = 'title';
  private trials: TrialCase[] = [...CAMPAIGN_TRIALS];
  private caseIndex = 0;
  private randomizedMode = false;

  private score = 0;
  private bestScore = 0;
  private correctVerdicts = 0;
  private verdictsSubmitted = 0;
  private placeboInsights = 0;

  private context: ContextSettings = {
    bedsideTrust: 'standard',
    clinicalRitual: 'capsule',
    blindProtocol: 'strict',
  };

  private isSealed = false;
  private alphaIsActive = true;
  private progress = 0;
  private elapsedInTrial = 0;
  private patients: CohortPatient[] = [];
  private activeEvent: ActiveLabEvent | null = null;
  private scheduledEvents: { atProgress: number; type: LabEventType; triggered: boolean }[] = [];
  private results: TrialResults | null = null;
  private lastFeedback: FeedbackData | null = null;
  private noceboPenalty = 0;
  private breakthroughBoost = 0;
  private paused = false;

  constructor(initialBestScore = 0) {
    super();
    this.bestScore = Number.isFinite(initialBestScore) ? initialBestScore : 0;
    this.initCohort();
  }

  setBestScore(best: number): void {
    if (Number.isFinite(best) && best > this.bestScore) {
      this.bestScore = best;
      this.emitChange();
    }
  }

  getBestScore(): number {
    return this.bestScore;
  }

  private getCurrentCase(): TrialCase {
    return this.trials[Math.min(this.caseIndex, this.trials.length - 1)] || CAMPAIGN_TRIALS[0];
  }

  private initCohort(): void {
    this.patients = [];
    for (let i = 0; i < 8; i++) {
      const arm: 'alpha' | 'beta' = i < 4 ? 'alpha' : 'beta';
      const isActive = arm === 'alpha' ? this.alphaIsActive : !this.alphaIsActive;
      this.patients.push({
        id: i,
        arm,
        isActive,
        subjectiveRelief: 0,
        objectiveImprovement: 0,
        endorphinLevel: 12,
        anxietyLevel: 8,
        highlighted: false,
      });
    }
  }

  startCampaign(): void {
    this.randomizedMode = false;
    this.trials = [...CAMPAIGN_TRIALS];
    this.beginNewRun();
  }

  startRandomizedMode(): void {
    this.randomizedMode = true;
    this.trials = generateRandomizedTrials();
    this.beginNewRun();
  }

  private beginNewRun(): void {
    this.screen = 'playing';
    this.caseIndex = 0;
    this.score = 0;
    this.correctVerdicts = 0;
    this.verdictsSubmitted = 0;
    this.placeboInsights = 0;
    this.setupCurrentCase();
    this.emit('sfx', 'chime');
    this.emitChange();
  }

  private setupCurrentCase(): void {
    this.phase = 'setup';
    this.isSealed = false;
    this.alphaIsActive = Math.random() < 0.5;
    this.progress = 0;
    this.elapsedInTrial = 0;
    this.activeEvent = null;
    this.results = null;
    this.lastFeedback = null;
    this.noceboPenalty = 0;
    this.breakthroughBoost = 0;
    this.initCohort();
  }

  setBedsideTrust(trust: BedsideTrust): void {
    if (this.phase !== 'setup') return;
    this.context.bedsideTrust = trust;
    this.emit('sfx', 'click');
    this.emitChange();
  }

  setClinicalRitual(ritual: ClinicalRitual): void {
    if (this.phase !== 'setup') return;
    this.context.clinicalRitual = ritual;
    this.emit('sfx', 'click');
    this.emitChange();
  }

  setBlindProtocol(protocol: BlindProtocol): void {
    if (this.phase !== 'setup') return;
    this.context.blindProtocol = protocol;
    this.emit('sfx', 'click');
    this.emitChange();
  }

  sealAndRandomize(): void {
    if (this.phase !== 'setup') return;
    this.isSealed = true;
    this.alphaIsActive = Math.random() < 0.5;
    this.initCohort();
    this.emit('sfx', 'vial');
    this.emit('pulse', 'seal');
    this.emitChange();
  }

  runTrial(): void {
    if (this.phase !== 'setup') return;
    if (!this.isSealed) {
      this.sealAndRandomize();
    }
    this.phase = 'running';
    this.progress = 0;
    this.elapsedInTrial = 0;
    this.activeEvent = null;
    this.noceboPenalty = 0;
    this.breakthroughBoost = 0;
    this.buildEventSchedule();
    this.emit('sfx', 'vial');
    this.emit('pulse', 'dose');
    this.emitChange();
  }

  private buildEventSchedule(): void {
    const c = this.getCurrentCase();
    const events: { atProgress: number; type: LabEventType; triggered: boolean }[] = [];

    // Loose blinding almost always triggers an active unblinding incident; strict mode triggers on later trials too
    const unblindLikely =
      this.context.blindProtocol === 'loose' || this.caseIndex === 2 || this.caseIndex === 4;

    if (this.caseIndex === 0) {
      events.push({ atProgress: 0.36, type: 'breakthrough', triggered: false });
      if (this.context.blindProtocol === 'loose') {
        events.push({ atProgress: 0.68, type: 'unblinding', triggered: false });
      }
    } else if (this.caseIndex === 1) {
      events.push({ atProgress: 0.3, type: 'breakthrough', triggered: false });
      events.push({ atProgress: 0.66, type: 'nocebo', triggered: false });
    } else if (this.caseIndex === 2) {
      events.push({ atProgress: 0.34, type: 'unblinding', triggered: false });
      events.push({ atProgress: 0.68, type: 'nocebo', triggered: false });
    } else if (this.caseIndex === 3) {
      events.push({ atProgress: 0.32, type: 'nocebo', triggered: false });
      if (this.context.blindProtocol === 'loose') {
        events.push({ atProgress: 0.66, type: 'unblinding', triggered: false });
      } else {
        events.push({ atProgress: 0.66, type: 'breakthrough', triggered: false });
      }
    } else {
      events.push({ atProgress: 0.3, type: unblindLikely ? 'unblinding' : 'nocebo', triggered: false });
      events.push({ atProgress: 0.65, type: c.placeboSensitivity > 0.6 ? 'breakthrough' : 'nocebo', triggered: false });
    }

    this.scheduledEvents = events;
  }

  private spawnEvent(type: LabEventType): void {
    const placeboPods = this.patients.filter((p) => !p.isActive);
    const targetPod =
      type === 'breakthrough' && placeboPods.length > 0
        ? placeboPods[Math.floor(Math.random() * placeboPods.length)].id
        : Math.floor(Math.random() * this.patients.length);

    this.patients.forEach((p) => {
      p.highlighted = p.id === targetPod;
    });

    if (type === 'unblinding') {
      this.activeEvent = {
        type,
        title: 'ACTIVE UNBLINDING ALERT',
        description: `Label smudge on Pod #${targetPod + 1} — staff spotted vial color! Re-seal before bias skews results.`,
        actionLabel: 'Re-Seal Blind',
        targetPodId: targetPod,
        timeRemaining: 5.5,
        duration: 5.5,
      };
      this.emit('sfx', 'alert');
    } else if (type === 'breakthrough') {
      this.breakthroughBoost = 16;
      this.activeEvent = {
        type,
        title: 'PLACEBO BREAKTHROUGH',
        description: `Pod #${targetPod + 1} triggered an internal endorphin surge on a sugar pill! Log this finding.`,
        actionLabel: 'Log Surge (+50)',
        targetPodId: targetPod,
        timeRemaining: 5.2,
        duration: 5.2,
      };
      this.emit('sfx', 'breakthrough');
    } else {
      this.noceboPenalty = 18;
      this.activeEvent = {
        type,
        title: 'NOCEBO PANIC DETECTED',
        description: `Anxiety spreading from Pod #${targetPod + 1} — mild side effects amplifying across cohort!`,
        actionLabel: 'Reassure Cohort',
        targetPodId: targetPod,
        timeRemaining: 5.2,
        duration: 5.2,
      };
      this.emit('sfx', 'alert');
    }
    this.emitChange();
  }

  resolveEvent(podId?: number): void {
    if (this.phase !== 'running' || !this.activeEvent) return;
    if (podId !== undefined && podId !== this.activeEvent.targetPodId) {
      // Allow clicking any pod or the action button to resolve gracefully
    }
    const ev = this.activeEvent;
    this.activeEvent = null;
    this.patients.forEach((p) => (p.highlighted = false));

    if (ev.type === 'unblinding') {
      this.score += 35;
      this.emit('sfx', 'vial');
    } else if (ev.type === 'breakthrough') {
      this.score += 50;
      this.placeboInsights += 1;
      this.emit('sfx', 'chime');
    } else if (ev.type === 'nocebo') {
      this.noceboPenalty = Math.max(0, this.noceboPenalty - 14);
      this.score += 35;
      this.emit('sfx', 'chime');
    }

    if (this.score > this.bestScore) this.bestScore = this.score;
    this.emit('pulse', 'event_ok', ev.targetPodId);
    this.emitChange();
  }

  step(dt: number): void {
    if (this.paused || this.phase !== 'running') return;
    const clampedDt = Math.min(Math.max(dt, 0), 0.1);
    this.elapsedInTrial += clampedDt;
    this.progress = Math.min(1, this.elapsedInTrial / TRIAL_DURATION_SEC);

    // Check scheduled events
    if (!this.activeEvent) {
      const nextEv = this.scheduledEvents.find((e) => !e.triggered && this.progress >= e.atProgress);
      if (nextEv) {
        nextEv.triggered = true;
        this.spawnEvent(nextEv.type);
      }
    } else {
      this.activeEvent.timeRemaining -= clampedDt;
      if (this.activeEvent.timeRemaining <= 0) {
        const expired = this.activeEvent;
        this.activeEvent = null;
        this.patients.forEach((p) => (p.highlighted = false));

        if (expired.type === 'unblinding') {
          // Study compromised! Force rerun!
          this.triggerCompromisedStudy();
          return;
        } else if (expired.type === 'nocebo') {
          this.noceboPenalty = 24;
        }
      }
    }

    this.updatePatientMetrics();

    if (this.progress >= 1) {
      // Clear any lingering non-unblinding event
      if (this.activeEvent?.type === 'unblinding') {
        this.activeEvent = null;
        this.triggerCompromisedStudy();
        return;
      }
      this.activeEvent = null;
      this.patients.forEach((p) => (p.highlighted = false));
      this.finalizeTrialResults();
      this.phase = 'ready_to_unblind';
      this.emit('sfx', 'chime');
      this.emitChange();
      return;
    }

    this.emitChange();
  }

  private getExpectationStrength(): number {
    let base = 24;
    if (this.context.bedsideTrust === 'warm') base += 22;
    if (this.context.clinicalRitual === 'branded_iv') base += 18;
    return base;
  }

  private updatePatientMetrics(): void {
    const c = this.getCurrentCase();
    const expectation = this.getExpectationStrength();
    const ease = 1 - Math.pow(1 - this.progress, 2.1);

    for (let i = 0; i < this.patients.length; i++) {
      const p = this.patients[i];
      // Deterministic per-patient natural variance
      const jitter = ((i * 17 + this.caseIndex * 7) % 11) - 5; // -5..+5

      const endorphinTarget = Math.min(
        96,
        Math.max(
          15,
          expectation * c.placeboSensitivity + (p.isActive ? 4 : this.breakthroughBoost * 0.5) + jitter
        )
      );
      const subjPlacebo = Math.max(
        6,
        expectation * c.placeboSensitivity * 0.92 + (p.isActive ? 0 : this.breakthroughBoost * 0.45) - this.noceboPenalty * 0.55 + jitter
      );
      const subjTarget = Math.min(
        96,
        Math.max(5, subjPlacebo + (p.isActive ? c.trueSubjectiveGain : 0))
      );

      const objTarget = Math.min(
        96,
        Math.max(
          2,
          (p.isActive ? c.trueBiomarkerGain : 4) + jitter * 0.65
        )
      );

      p.endorphinLevel = Math.round(12 + (endorphinTarget - 12) * ease);
      p.subjectiveRelief = Math.round(subjTarget * ease);
      p.objectiveImprovement = Math.round(objTarget * ease);
      p.anxietyLevel = Math.round(
        Math.min(95, Math.max(6, (this.noceboPenalty > 0 ? 45 + this.noceboPenalty : 14) + jitter))
      );
    }
  }

  private triggerCompromisedStudy(): void {
    this.phase = 'compromised';
    this.lastFeedback = {
      correct: false,
      compromised: true,
      pointsAwarded: 0,
      headline: 'Study Compromised: Active Unblinding!',
      explanation:
        'Unblinded staff and patients altered their expectations asymmetrically, skewing subjective relief and invalidating the clinical trial.',
      scienceNote:
        'In double-blind trials, even subtle cues about vial identity introduce observer and expectation bias. You must re-seal and rerun the trial.',
    };
    this.emit('sfx', 'error');
    this.emitChange();
  }

  private finalizeTrialResults(): void {
    const activePatients = this.patients.filter((p) => p.isActive);
    const placeboPatients = this.patients.filter((p) => !p.isActive);

    const avg = (arr: CohortPatient[], key: 'subjectiveRelief' | 'objectiveImprovement' | 'endorphinLevel') =>
      Math.round(arr.reduce((s, p) => s + p[key], 0) / Math.max(1, arr.length));

    this.results = {
      active: {
        code: this.alphaIsActive ? 'α' : 'β',
        subjectiveRelief: avg(activePatients, 'subjectiveRelief'),
        objectiveImprovement: avg(activePatients, 'objectiveImprovement'),
        endorphinIndex: avg(activePatients, 'endorphinLevel'),
      },
      placebo: {
        code: this.alphaIsActive ? 'β' : 'α',
        subjectiveRelief: avg(placeboPatients, 'subjectiveRelief'),
        objectiveImprovement: avg(placeboPatients, 'objectiveImprovement'),
        endorphinIndex: avg(placeboPatients, 'endorphinLevel'),
      },
      unblindedByPlayer: false,
      compromised: false,
    };
  }

  unblind(): void {
    if (this.phase !== 'ready_to_unblind' || !this.results) return;
    this.results.unblindedByPlayer = true;
    this.phase = 'verdict';
    this.emit('sfx', 'vial');
    this.emit('pulse', 'unblind');
    this.emitChange();
  }

  submitVerdict(approve: boolean): void {
    if (this.phase !== 'verdict' || !this.results) return;
    const c = this.getCurrentCase();
    const correct = approve === c.hasTrueEfficacy;
    this.verdictsSubmitted += 1;

    let points = 0;
    if (correct) {
      this.correctVerdicts += 1;
      points = 200 + (this.context.blindProtocol === 'strict' ? 25 : 0);
      this.score += points;
      if (this.score > this.bestScore) this.bestScore = this.score;
      this.emit('sfx', 'success');
    } else {
      this.emit('sfx', 'error');
    }

    const diffObj = this.results.active.objectiveImprovement - this.results.placebo.objectiveImprovement;
    this.lastFeedback = {
      correct,
      compromised: false,
      pointsAwarded: points,
      headline: correct ? 'Accurate Clinical Verdict!' : 'Diagnostic Misclassification',
      explanation: correct
        ? approve
          ? `Correct! ${c.compoundCode} outperformed placebo by +${diffObj}% on ${c.biomarkerName}, proving genuine pharmacological efficacy.`
          : `Correct! Despite ${this.results.placebo.subjectiveRelief}% subjective placebo relief, ${c.compoundCode} showed no meaningful advantage on ${c.biomarkerName}.`
        : approve
          ? `Watch out for expectation noise! ${c.compoundCode} only produced +${diffObj}% difference on ${c.biomarkerName} — subjective relief came from internal endorphins, not active pharmacology.`
          : `Missed real efficacy! ${c.compoundCode} outperformed placebo by +${diffObj}% on objective ${c.biomarkerName}.`,
      scienceNote: c.scienceNote,
    };

    this.phase = 'feedback';
    this.emitChange();
  }

  rerunTrial(): void {
    this.setupCurrentCase();
    this.emit('sfx', 'click');
    this.emitChange();
  }

  nextTrial(): void {
    if (this.phase !== 'feedback') return;
    if (this.caseIndex + 1 >= this.trials.length) {
      this.phase = 'summary';
      this.screen = 'gameover';
      this.emit('sfx', 'success');
      this.emitChange();
      return;
    }
    this.caseIndex += 1;
    this.setupCurrentCase();
    this.emit('sfx', 'click');
    this.emitChange();
  }

  pause(): void {
    this.paused = true;
    this.emitChange();
  }

  resume(): void {
    this.paused = false;
    this.emitChange();
  }

  sim(seconds: number): void {
    const steps = Math.max(1, Math.ceil(seconds / (1 / 60)));
    const stepDt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      this.step(stepDt);
    }
  }

  getSnapshot(): EngineSnapshot {
    const endorphinAverage = Math.round(
      this.patients.reduce((s, p) => s + p.endorphinLevel, 0) / Math.max(1, this.patients.length)
    );
    return {
      screen: this.screen,
      phase: this.phase,
      score: this.score,
      bestScore: this.bestScore,
      caseIndex: this.caseIndex,
      totalCases: this.trials.length,
      correctVerdicts: this.correctVerdicts,
      verdictsSubmitted: this.verdictsSubmitted,
      placeboInsights: this.placeboInsights,
      randomizedMode: this.randomizedMode,
      currentCase: this.getCurrentCase(),
      context: { ...this.context },
      isSealed: this.isSealed,
      alphaIsActive: this.alphaIsActive,
      progress: this.progress,
      patients: this.patients.map((p) => ({ ...p })),
      activeEvent: this.activeEvent ? { ...this.activeEvent } : null,
      results: this.results
        ? {
            active: { ...this.results.active },
            placebo: { ...this.results.placebo },
            unblindedByPlayer: this.results.unblindedByPlayer,
            compromised: this.results.compromised,
          }
        : null,
      lastFeedback: this.lastFeedback ? { ...this.lastFeedback } : null,
      endorphinAverage,
      paused: this.paused,
    };
  }

  private emitChange(): void {
    this.emit('change', this.getSnapshot());
  }
}
