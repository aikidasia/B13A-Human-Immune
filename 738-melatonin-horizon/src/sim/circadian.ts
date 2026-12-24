import type { DailySchedule, DayMetrics, HourlySample, ScenarioConfig } from '../types';

export const CAFFEINE_HALF_LIFE_HOURS = 5.5;
export const MELATONIN_OFFSET_FROM_MORNING_LIGHT = 14.0;

/** Wrap any hour value cleanly into [0, 24) */
export function wrapHour(h: number): number {
  const m = h % 24;
  return m < 0 ? m + 24 : m;
}

/** Shortest signed distance in hours from `from` to `to` in [-12, 12] */
export function signedHourDiff(to: number, from: number): number {
  let d = wrapHour(to) - wrapHour(from);
  if (d > 12) d -= 24;
  if (d < -12) d += 24;
  return d;
}

/** Forward elapsed hours from `start` to `current` in [0, 24) */
export function forwardHours(current: number, start: number): number {
  return wrapHour(current - start);
}

/** Snap hour to 15-minute increments */
export function snapQuarterHour(h: number): number {
  return wrapHour(Math.round(h * 4) / 4);
}

/** Format decimal hour as 24h HH:MM string */
export function formatHour24(h: number): string {
  const wrapped = wrapHour(h);
  const totalMins = Math.round(wrapped * 60) % (24 * 60);
  const hh = Math.floor(totalMins / 60);
  const mm = totalMins % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

/** Format signed phase offset (e.g. "+2.5h", "-1.0h", "Aligned") */
export function formatPhaseOffset(offset: number): string {
  if (Math.abs(offset) < 0.15) return 'Aligned';
  const sign = offset > 0 ? '+' : '−';
  return `${sign}${Math.abs(offset).toFixed(1)}h`;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function gaussian(dist: number, sigma: number): number {
  return Math.exp(-0.5 * (dist / sigma) * (dist / sigma));
}

/**
 * Evaluate a full 24-hour chronobiology cycle deterministically.
 * Used both for real-time live preview as tokens are dragged and for committing a simulated day.
 */
export function evaluateDay(
  scenario: ScenarioConfig,
  schedule: DailySchedule,
  currentPhaseOffset: number,
  currentSocialJetLag: number,
  previousLightHour: number | null,
): DayMetrics {
  // Social jet lag dampens how effectively the SCN responds to zeitgebers (light/meals).
  const scheduleEffectiveness = clamp(1.0 - currentSocialJetLag * 0.0042, 0.56, 1.0);

  // Target ideal morning light is roughly sunrise + 0.5h (when blue-sky photons hit ipRGCs cleanly).
  const idealMorningLight = wrapHour(scenario.sunriseHour + 0.5);

  // Determine how well the scheduled morning light aligns with the external daylight arc
  // and how it shifts the internal SCN clock via a physiological Phase Response Curve (PRC).
  // Internal biological dawn is roughly idealMorningLight + currentPhaseOffset.
  const biologicalDawn = wrapHour(idealMorningLight + currentPhaseOffset);
  const lightRelativeToBioDawn = signedHourDiff(schedule.lightHour, biologicalDawn);
  const lightRelativeToSolarDawn = signedHourDiff(schedule.lightHour, idealMorningLight);

  // Light during daytime solar arc (sunrise..sunset) is strong blue-sky daylight.
  const isDaylightExposure =
    schedule.lightHour >= scenario.sunriseHour - 0.5 &&
    schedule.lightHour <= scenario.sunsetHour - 0.5;
  const daylightStrength = isDaylightExposure ? 1.0 : 0.35;

  // Phase shift from morning light:
  // Pulling light earlier than biologicalDawn advances a delayed clock (negative delta),
  // while placing light later than biologicalDawn delays an advanced clock (positive delta).
  // Maximum healthy physiological phase shift per day is ~1.9h (dampened by social jet lag).
  let lightShift = 0;
  if (Math.abs(currentPhaseOffset) > 0.05) {
    const pullTowardSolar = clamp(lightRelativeToBioDawn * 0.65, -2.0, 2.0);
    const solarAnchorError = clamp(lightRelativeToSolarDawn * 0.25, -1.2, 1.2);
    lightShift = (pullTowardSolar + solarAnchorError * 0.35) * daylightStrength * scheduleEffectiveness;
  } else {
    // Already aligned: placing light far from solar dawn will drift the clock away.
    lightShift = clamp(lightRelativeToSolarDawn * 0.45, -1.6, 1.6) * daylightStrength * scheduleEffectiveness;
  }

  // Midnight phone screen hazard: blue light (460-480nm) at night suppresses melatonin
  // and sends a strong phase-delay signal to the SCN!
  let phoneMelatoninDelay = 0;
  let phonePhaseDelay = 0;
  let phoneInNightWindow = false;
  if (schedule.phoneEnabled) {
    // Check if phone time is in the sensitive evening/night window (20:30 to 04:00)
    const distFromMidnight = Math.abs(signedHourDiff(schedule.phoneHour, 0.0));
    phoneInNightWindow = distFromMidnight <= 4.0;
    if (phoneInNightWindow) {
      const severity = clamp(1.0 - distFromMidnight / 4.5, 0.35, 1.0);
      phoneMelatoninDelay = 1.4 + severity * 1.4; // +1.4h to +2.8h delay
      phonePhaseDelay = (0.75 + severity * 0.85) * (1.0 + currentSocialJetLag * 0.004);
    } else {
      // Daytime phone doesn't trick the midnight clock nearly as much
      phoneMelatoninDelay = 0.15;
      phonePhaseDelay = 0.05;
    }
  }

  // Meal timing anchors peripheral metabolic clocks.
  // Optimal last meal is 3-5 hours before target sleep onset (~17:30-19:30).
  const idealMealHour = wrapHour(scenario.targetSleepStart - 3.5);
  const mealRelativeToIdeal = signedHourDiff(schedule.mealHour, idealMealHour);
  const lateMealHours = Math.max(0, signedHourDiff(schedule.mealHour, wrapHour(scenario.targetSleepStart - 2.5)));
  const mealPhaseDrift = lateMealHours > 0 ? clamp(lateMealHours * 0.16, 0, 0.75) : 0;

  // Net phase shift for the day
  let totalShift = lightShift + phonePhaseDelay + mealPhaseDrift;
  // Clamp single-day physiological shift to [-2.1, +2.4]
  totalShift = clamp(totalShift, -2.1, 2.4);

  // Prevent overshooting zero cleanly when the player hits the sweet spot
  let nextPhaseOffset = currentPhaseOffset + totalShift;
  if (
    Math.abs(lightRelativeToSolarDawn) <= 0.75 &&
    !phoneInNightWindow &&
    lateMealHours <= 0.5 &&
    Math.sign(currentPhaseOffset) !== 0 &&
    Math.sign(nextPhaseOffset) !== Math.sign(currentPhaseOffset)
  ) {
    nextPhaseOffset = 0;
    totalShift = -currentPhaseOffset;
  }
  nextPhaseOffset = clamp(nextPhaseOffset, -8, 8);

  // Effective phase used for today's biological curves (midpoint between start and after morning reset)
  const effectivePhase = currentPhaseOffset + totalShift * 0.55;

  // Cortisol peaks ~1.75h after biological morning reset
  const effectiveWakeAnchor = wrapHour(
    schedule.lightHour * 0.55 + wrapHour(idealMorningLight + effectivePhase) * 0.45,
  );
  const cortisolPeakHour = wrapHour(effectiveWakeAnchor + 1.75);

  // Melatonin onset occurs ~14 hours after morning blue-sky light reset,
  // influenced by internal phase and delayed by midnight phone glare.
  const baseMelatoninOnset = wrapHour(
    schedule.lightHour + MELATONIN_OFFSET_FROM_MORNING_LIGHT + effectivePhase * 0.35 + phoneMelatoninDelay,
  );

  // Caffeine concentration at melatonin onset using exact 5.5-hour half-life
  let caffeineAtMelatonin = 0;
  if (schedule.caffeineEnabled) {
    const dt = forwardHours(baseMelatoninOnset, schedule.caffeineHour);
    // If caffeine was taken within 18 hours before melatonin onset
    if (dt >= 0 && dt <= 18) {
      caffeineAtMelatonin = Math.pow(0.5, dt / CAFFEINE_HALF_LIFE_HOURS);
    }
  }
  const caffeineAtMelatoninPct = Math.round(caffeineAtMelatonin * 100);

  // Build 96 hourly samples (every 15 minutes) for crisp vector polar curves
  const samples: HourlySample[] = [];
  const sampleCount = 96;
  const targetMidPeak = wrapHour((scenario.targetPeakStart + scenario.targetPeakEnd) / 2);

  for (let i = 0; i < sampleCount; i++) {
    const hour = (i / sampleCount) * 24;

    // Cortisol: rises sharply around morning reset, peaks ~1.75h after, tapers through afternoon
    const dCort = signedHourDiff(hour, cortisolPeakHour);
    const cortSigma = dCort >= 0 ? 4.2 : 2.1;
    const cortisol = clamp(
      0.12 + 0.88 * gaussian(dCort, cortSigma) * (1 - currentSocialJetLag * 0.0022),
      0.06,
      1.0,
    );

    // Melatonin: rises cleanly at baseMelatoninOnset, peaks ~4.5h into sleep, drops at dawn
    const melPeak = wrapHour(baseMelatoninOnset + 4.25);
    const dMel = signedHourDiff(hour, melPeak);
    const melAmplitude = clamp(
      1.0 - (phoneInNightWindow ? 0.34 : 0) - Math.max(0, caffeineAtMelatonin - 0.15) * 0.35,
      0.32,
      1.0,
    );
    let melatonin = gaussian(dMel, 3.1) * melAmplitude;
    // Suppress melatonin directly around midnight phone blast
    if (phoneInNightWindow) {
      const dPhone = Math.abs(signedHourDiff(hour, schedule.phoneHour));
      if (dPhone < 2.2) {
        melatonin *= clamp(0.28 + (dPhone / 2.2) * 0.72, 0.25, 1.0);
      }
    }
    melatonin = clamp(melatonin, 0.02, 1.0);

    // Caffeine half-life curve
    let caffeine = 0;
    if (schedule.caffeineEnabled) {
      const dtCaf = forwardHours(hour, schedule.caffeineHour);
      if (dtCaf < 18) {
        // Smooth 20-min absorption ramp then exponential 5.5h half-life decay
        const ramp = clamp(dtCaf / 0.35, 0, 1);
        caffeine = ramp * Math.pow(0.5, dtCaf / CAFFEINE_HALF_LIFE_HOURS);
      }
    }

    // Adenosine sleep pressure: builds steadily from wake anchor across 16h waking day, clears during sleep
    const sinceWake = forwardHours(hour, effectiveWakeAnchor);
    let adenosine = 0;
    if (sinceWake <= 16.5) {
      adenosine = clamp(0.12 + (sinceWake / 16.5) * 0.82, 0.1, 0.96);
    } else {
      const sleepProgress = (sinceWake - 16.5) / 7.5;
      adenosine = clamp(0.94 * (1 - sleepProgress * 0.86), 0.12, 0.94);
    }

    // Cognitive readiness: high cortisol + low melatonin + manageable adenosine + modest morning caffeine boost
    const cafBoost = caffeine * 0.18 * (1 - melatonin);
    const groggyPenalty = currentSocialJetLag * 0.0025;
    const cognitive = clamp(
      cortisol * 0.72 + (1 - melatonin) * 0.25 + cafBoost - adenosine * 0.22 - groggyPenalty,
      0.05,
      1.0,
    );

    samples.push({ hour, cortisol, melatonin, adenosine, caffeine, cognitive });
  }

  // Compute Alignment % (how closely SCN phase & melatonin horizon match local solar arc)
  const phaseError = Math.abs(nextPhaseOffset);
  const melTargetError = Math.abs(signedHourDiff(baseMelatoninOnset, wrapHour(scenario.targetSleepStart - 1.0)));
  const alignmentRaw = 100 - phaseError * 14.5 - melTargetError * 5.2 - (isDaylightExposure ? 0 : 12);
  const alignmentPct = Math.round(clamp(alignmentRaw, 8, 100));

  // Compute Peak Cognitive Performance % during scenario's targetPeakStart..targetPeakEnd
  let peakSum = 0;
  let peakCount = 0;
  for (const s of samples) {
    const inTarget =
      s.hour >= scenario.targetPeakStart && s.hour <= scenario.targetPeakEnd;
    if (inTarget) {
      peakSum += s.cognitive;
      peakCount++;
    }
  }
  const avgTargetCog = peakCount > 0 ? peakSum / peakCount : 0.5;
  const peakClockMatch = 1 - clamp(Math.abs(signedHourDiff(cortisolPeakHour, targetMidPeak)) / 7, 0, 1);
  const cognitiveRaw =
    avgTargetCog * 72 +
    peakClockMatch * 36 -
    currentSocialJetLag * 0.22 -
    (phoneInNightWindow ? 8 : 0);
  const cognitivePct = Math.round(clamp(cognitiveRaw, 10, 100));

  // Compute Sleep Quality %
  const caffeineSleepPenalty = Math.max(0, caffeineAtMelatonin - 0.14) * 58;
  const lateMealPenalty = lateMealHours * 7.5;
  const phoneSleepPenalty = phoneInNightWindow ? 24 + phoneMelatoninDelay * 4 : 0;
  const horizonDriftPenalty = Math.max(0, melTargetError - 0.75) * 8.5;
  const sleepRaw =
    100 - caffeineSleepPenalty - lateMealPenalty - phoneSleepPenalty - horizonDriftPenalty - currentSocialJetLag * 0.14;
  const sleepQualityPct = Math.round(clamp(sleepRaw, 10, 100));

  // Social Jet Lag dynamics:
  // Builds up when schedule is far from solar daylight arc, jumps erratically (>3.5h jump from previous day),
  // or when midnight phone tricks the clock. Recovers smoothly when alignment & light discipline are strong!
  let sjlDelta = 0;
  const scheduleDriftFromSolar = Math.abs(lightRelativeToSolarDawn);
  if (scheduleDriftFromSolar > 2.2) {
    sjlDelta += (scheduleDriftFromSolar - 2.0) * 4.2;
  }
  if (previousLightHour !== null) {
    const dayToDayJump = Math.abs(signedHourDiff(schedule.lightHour, previousLightHour));
    if (dayToDayJump > 3.25) {
      sjlDelta += (dayToDayJump - 3.0) * 3.8;
    }
  }
  if (phoneInNightWindow) {
    sjlDelta += 7.5;
  }
  if (lateMealHours > 1.5) {
    sjlDelta += 3.0;
  }

  // Recovery when practicing aligned habits
  if (scheduleDriftFromSolar <= 1.75 && !phoneInNightWindow) {
    sjlDelta -= 11.5;
  } else if (scheduleDriftFromSolar <= 2.5 && !phoneInNightWindow) {
    sjlDelta -= 5.0;
  }
  if (sleepQualityPct >= 80) {
    sjlDelta -= 4.5;
  }

  const nextSocialJetLag = Math.round(clamp(currentSocialJetLag + sjlDelta, 0, 100));
  const socialJetLagDelta = nextSocialJetLag - currentSocialJetLag;

  const dayScore = Math.round(
    alignmentPct * 0.38 + cognitivePct * 0.32 + sleepQualityPct * 0.30,
  );

  // Build concise, insightful chronobiology feedback notes
  const insights: { tone: 'good' | 'warn' | 'bad'; text: string }[] = [];

  if (Math.abs(lightRelativeToSolarDawn) <= 1.0 && isDaylightExposure) {
    insights.push({
      tone: 'good',
      text: `Morning photons at ${formatHour24(schedule.lightHour)} cleanly reset the SCN clock.`,
    });
  } else if (!isDaylightExposure) {
    insights.push({
      tone: 'bad',
      text: `Light at ${formatHour24(schedule.lightHour)} missed natural daylight; place near sunrise.`,
    });
  } else {
    insights.push({
      tone: 'warn',
      text: `Morning light (${formatHour24(schedule.lightHour)}) is ${Math.abs(lightRelativeToSolarDawn).toFixed(1)}h off solar dawn.`,
    });
  }

  if (phoneInNightWindow) {
    insights.push({
      tone: 'bad',
      text: `Midnight screen glare delayed melatonin by +${phoneMelatoninDelay.toFixed(1)}h and blunted sleep.`,
    });
  }

  if (schedule.caffeineEnabled && caffeineAtMelatoninPct >= 22) {
    insights.push({
      tone: 'warn',
      text: `${caffeineAtMelatoninPct}% caffeine lingered at melatonin onset (${formatHour24(baseMelatoninOnset)}). Shift earlier.`,
    });
  } else if (schedule.caffeineEnabled) {
    insights.push({
      tone: 'good',
      text: `Caffeine half-life cleared to ${caffeineAtMelatoninPct}% before melatonin horizon.`,
    });
  }

  if (lateMealHours > 0.75) {
    insights.push({
      tone: 'warn',
      text: `Late meal at ${formatHour24(schedule.mealHour)} caused peripheral clock drift.`,
    });
  } else if (Math.abs(mealRelativeToIdeal) <= 1.75) {
    insights.push({
      tone: 'good',
      text: `Dinner at ${formatHour24(schedule.mealHour)} anchored peripheral clocks cleanly.`,
    });
  }

  if (socialJetLagDelta > 3) {
    insights.push({
      tone: 'bad',
      text: `Social jet lag rose (+${socialJetLagDelta}%), dampening future phase shifts.`,
    });
  } else if (socialJetLagDelta <= -5 && currentSocialJetLag > 5) {
    insights.push({
      tone: 'good',
      text: `Consistent timing reduced social jet lag (${socialJetLagDelta}%).`,
    });
  }

  return {
    startPhaseOffset: currentPhaseOffset,
    nextPhaseOffset,
    phaseShiftDelta: totalShift,
    melatoninOnsetHour: baseMelatoninOnset,
    cortisolPeakHour,
    caffeineAtMelatoninPct,
    phoneMelatoninDelay,
    alignmentPct,
    cognitivePct,
    sleepQualityPct,
    dayScore,
    nextSocialJetLag,
    socialJetLagDelta,
    scheduleEffectiveness,
    samples,
    insights: insights.slice(0, 3),
  };
}

/** Descriptive biological phase label for any hour of the day */
export function getBiologicalPhaseLabel(sample: HourlySample): {
  label: string;
  color: string;
} {
  if (sample.melatonin >= 0.52) {
    return { label: 'Melatonin Horizon', color: '#A89BFF' };
  }
  if (sample.cortisol >= 0.68 && sample.cognitive >= 0.62) {
    return { label: 'Peak Cognitive Focus', color: '#FFD166' };
  }
  if (sample.cortisol >= 0.5) {
    return { label: 'Cortisol Awakening', color: '#FF9F43' };
  }
  if (sample.adenosine >= 0.72 && sample.melatonin < 0.4) {
    return { label: 'Evening Wind-Down', color: '#F48C5F' };
  }
  return { label: 'Daylight Cruise', color: '#7DD3FC' };
}
