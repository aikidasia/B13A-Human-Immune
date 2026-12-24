export type GameScreen = 'title' | 'playing' | 'gameover';

export type TrialPhase =
  | 'title'
  | 'setup'
  | 'running'
  | 'compromised'
  | 'ready_to_unblind'
  | 'verdict'
  | 'feedback'
  | 'summary';

export type BedsideTrust = 'standard' | 'warm';
export type ClinicalRitual = 'capsule' | 'branded_iv';
export type BlindProtocol = 'strict' | 'loose';

export interface ContextSettings {
  bedsideTrust: BedsideTrust;
  clinicalRitual: ClinicalRitual;
  blindProtocol: BlindProtocol;
}

export interface TrialCase {
  id: string;
  compoundCode: string;
  condition: string;
  biomarkerName: string;
  brief: string;
  hasTrueEfficacy: boolean;
  /** True pharmacological improvement on objective biomarker (0..100) when active */
  trueBiomarkerGain: number;
  /** True pharmacological relief boost on subjective symptoms (0..100) when active */
  trueSubjectiveGain: number;
  /** How strongly expectation/endorphins influence subjective symptoms in this condition (0.3..1.0) */
  placeboSensitivity: number;
  /** Scientific takeaway shown after verdict */
  scienceNote: string;
}

export interface CohortPatient {
  id: number;
  arm: 'alpha' | 'beta';
  isActive: boolean;
  subjectiveRelief: number; // 0..100
  objectiveImprovement: number; // 0..100
  endorphinLevel: number; // 0..100
  anxietyLevel: number; // 0..100
  highlighted: boolean;
}

export type LabEventType = 'unblinding' | 'breakthrough' | 'nocebo';

export interface ActiveLabEvent {
  type: LabEventType;
  title: string;
  description: string;
  actionLabel: string;
  targetPodId: number;
  timeRemaining: number;
  duration: number;
}

export interface ArmSummary {
  code: 'α' | 'β';
  subjectiveRelief: number;
  objectiveImprovement: number;
  endorphinIndex: number;
}

export interface TrialResults {
  active: ArmSummary;
  placebo: ArmSummary;
  unblindedByPlayer: boolean;
  compromised: boolean;
}

export interface FeedbackData {
  correct: boolean;
  compromised: boolean;
  pointsAwarded: number;
  headline: string;
  explanation: string;
  scienceNote: string;
}

export interface SaveData {
  schemaVersion: number;
  bestScore: number;
  trialsCompleted: number;
  placeboInsights: number;
}

export interface EngineSnapshot {
  screen: GameScreen;
  phase: TrialPhase;
  score: number;
  bestScore: number;
  caseIndex: number;
  totalCases: number;
  correctVerdicts: number;
  verdictsSubmitted: number;
  placeboInsights: number;
  randomizedMode: boolean;
  currentCase: TrialCase;
  context: ContextSettings;
  isSealed: boolean;
  alphaIsActive: boolean;
  progress: number; // 0..1
  patients: CohortPatient[];
  activeEvent: ActiveLabEvent | null;
  results: TrialResults | null;
  lastFeedback: FeedbackData | null;
  endorphinAverage: number;
  paused: boolean;
}

export interface GameHandle {
  state: {
    screen: GameScreen;
    phase: TrialPhase;
    score: number;
    lives: number;
    caseIndex: number;
    isSealed: boolean;
    progress: number;
    player: { x: number; y: number };
    [key: string]: unknown;
  };
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startCampaign(): void;
  sealAndRandomize(): void;
  runTrial(): void;
  resolveEvent(): void;
  unblind(): void;
  submitVerdict(approve: boolean): void;
  nextTrial(): void;
  rerunTrial(): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
