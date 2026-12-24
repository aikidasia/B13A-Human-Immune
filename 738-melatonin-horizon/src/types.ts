export type GameScreen = 'title' | 'playing' | 'summary' | 'victory' | 'gameover';

export type TokenId = 'light' | 'meal' | 'caffeine' | 'phone';

export interface DailySchedule {
  /** Morning blue-sky light exposure hour in [0, 24) */
  lightHour: number;
  /** Last meal timing hour in [0, 24) */
  mealHour: number;
  /** Caffeine intake hour in [0, 24) */
  caffeineHour: number;
  /** Whether caffeine is consumed today */
  caffeineEnabled: boolean;
  /** Midnight / late-night phone screen exposure hour in [0, 24) */
  phoneHour: number;
  /** Whether night phone screen hazard is active today */
  phoneEnabled: boolean;
}

export interface ScenarioConfig {
  id: string;
  index: number;
  title: string;
  subtitle: string;
  briefing: string;
  /** Initial internal SCN phase offset in hours (+ delayed, - advanced) */
  initialPhaseOffset: number;
  /** Initial social jet lag (0..100) */
  initialSocialJetLag: number;
  /** Number of days allowed to reach target alignment */
  maxDays: number;
  /** External sunrise & sunset hours for the local daylight arc */
  sunriseHour: number;
  sunsetHour: number;
  /** Target cognitive peak window [start, end] in hours */
  targetPeakStart: number;
  targetPeakEnd: number;
  /** Target sleep window [start, end] (wraps midnight, e.g. 22.5 -> 6.5) */
  targetSleepStart: number;
  targetSleepEnd: number;
  /** Win thresholds */
  goalAlignment: number;
  goalSleepQuality: number;
  goalCognitive: number;
  /** Starting schedule tokens */
  defaultSchedule: DailySchedule;
  /** If true, night phone starts active and is highlighted as a habit hazard */
  phoneHazardWarning: boolean;
}

export interface HourlySample {
  hour: number;
  /** 0..1 Cortisol alertness level */
  cortisol: number;
  /** 0..1 Melatonin sleep signal */
  melatonin: number;
  /** 0..1 Adenosine sleep pressure */
  adenosine: number;
  /** 0..1 Remaining caffeine concentration (5.5h half-life) */
  caffeine: number;
  /** 0..1 Effective cognitive readiness at this hour */
  cognitive: number;
}

export interface DayMetrics {
  /** Internal SCN phase offset BEFORE this day's shift */
  startPhaseOffset: number;
  /** Internal SCN phase offset AFTER this day's shift */
  nextPhaseOffset: number;
  /** Hours shifted by light + meals + phone */
  phaseShiftDelta: number;
  /** Expected melatonin onset hour (0..24, ~14h after morning light reset + delays) */
  melatoninOnsetHour: number;
  /** Peak cortisol hour (0..24) */
  cortisolPeakHour: number;
  /** Residual caffeine % at melatonin onset (0..100) */
  caffeineAtMelatoninPct: number;
  /** Melatonin delay caused by night phone in hours */
  phoneMelatoninDelay: number;
  /** 0..100 alignment with local daylight arc */
  alignmentPct: number;
  /** 0..100 cognitive performance during target window */
  cognitivePct: number;
  /** 0..100 sleep quality */
  sleepQualityPct: number;
  /** 0..100 overall day score */
  dayScore: number;
  /** Updated social jet lag penalty (0..100) */
  nextSocialJetLag: number;
  /** Change in social jet lag (- recovers, + worsens) */
  socialJetLagDelta: number;
  /** Effectiveness multiplier (0.55..1.0) after social jet lag dampening */
  scheduleEffectiveness: number;
  /** Hourly curve samples (96 points, every 15 mins) */
  samples: HourlySample[];
  /** Concise diagnostic notes for the player */
  insights: { tone: 'good' | 'warn' | 'bad'; text: string }[];
}

export interface SavedProgress {
  schemaVersion: number;
  unlockedScenarioIndex: number;
  bestScores: Record<string, number>;
  bestStars: Record<string, number>;
  totalScore: number;
  muted: boolean;
}

export interface GameSnapshotState {
  screen: GameScreen;
  score: number;
  lives: number;
  scenarioId: string;
  scenarioIndex: number;
  day: number;
  maxDays: number;
  phaseOffset: number;
  socialJetLag: number;
  alignmentPct: number;
  cognitivePct: number;
  sleepQualityPct: number;
  simulating: boolean;
  simHour: number;
  selectedToken: TokenId;
  schedule: DailySchedule;
  player: {
    x: number;
    y: number;
    phaseOffset: number;
    socialJetLag: number;
  };
}

export interface GameHandle {
  state: GameSnapshotState;
  sim(seconds: number): void;
  pause(): void;
  resume(): void;
  startScenario(index?: number): void;
  runDay(): void;
  nextDay(): void;
  setTokenHour(token: TokenId, hour: number): void;
  toggleToken(token: 'caffeine' | 'phone'): void;
}

declare global {
  interface Window {
    game?: GameHandle;
  }
}
