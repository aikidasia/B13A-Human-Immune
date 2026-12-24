import type { AboGroup, BloodProfile, BloodType, PatientOrder, RhFactor } from './types';

export const ALL_BLOOD_TYPES: readonly BloodType[] = [
  'O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+',
] as const;

export const BLOOD_PROFILES: Record<BloodType, BloodProfile> = {
  'O-':  { type: 'O-',  abo: 'O',  rh: '-', hasA: false, hasB: false, hasRh: false, accentColor: 0xe2eef8, accentHex: '#e2eef8' },
  'O+':  { type: 'O+',  abo: 'O',  rh: '+', hasA: false, hasB: false, hasRh: true,  accentColor: 0xf8fafc, accentHex: '#f8fafc' },
  'A-':  { type: 'A-',  abo: 'A',  rh: '-', hasA: true,  hasB: false, hasRh: false, accentColor: 0xff4d6d, accentHex: '#ff4d6d' },
  'A+':  { type: 'A+',  abo: 'A',  rh: '+', hasA: true,  hasB: false, hasRh: true,  accentColor: 0xff4d6d, accentHex: '#ff4d6d' },
  'B-':  { type: 'B-',  abo: 'B',  rh: '-', hasA: false, hasB: true,  hasRh: false, accentColor: 0x2ec4b6, accentHex: '#2ec4b6' },
  'B+':  { type: 'B+',  abo: 'B',  rh: '+', hasA: false, hasB: true,  hasRh: true,  accentColor: 0x2ec4b6, accentHex: '#2ec4b6' },
  'AB-': { type: 'AB-', abo: 'AB', rh: '-', hasA: true,  hasB: true,  hasRh: false, accentColor: 0x9b5de5, accentHex: '#9b5de5' },
  'AB+': { type: 'AB+', abo: 'AB', rh: '+', hasA: true,  hasB: true,  hasRh: true,  accentColor: 0x9b5de5, accentHex: '#9b5de5' },
};

/**
 * Real red-cell ABO + Rh compatibility:
 * Donor is safe if and only if donor carries NO antigen flag (A, B, or Rh+)
 * that the recipient lacks.
 */
export function isCompatible(donor: BloodType, recipient: BloodType): boolean {
  const d = BLOOD_PROFILES[donor];
  const r = BLOOD_PROFILES[recipient];
  if (d.hasA && !r.hasA) return false;
  if (d.hasB && !r.hasB) return false;
  if (d.hasRh && !r.hasRh) return false;
  return true;
}

export function getIncompatibilityReason(donor: BloodType, recipient: BloodType): string {
  const d = BLOOD_PROFILES[donor];
  const r = BLOOD_PROFILES[recipient];
  const foreign: string[] = [];
  if (d.hasA && !r.hasA) foreign.push('▲A');
  if (d.hasB && !r.hasB) foreign.push('◆B');
  if (d.hasRh && !r.hasRh) foreign.push('+Rh');
  if (foreign.length === 0) return 'COMPATIBLE';
  return `CLUMP! Foreign ${foreign.join(' ')} flag`;
}

export function getCompatibleDonors(recipient: BloodType): BloodType[] {
  return ALL_BLOOD_TYPES.filter((donor) => isCompatible(donor, recipient));
}

export function getIncompatibleDonors(recipient: BloodType): BloodType[] {
  return ALL_BLOOD_TYPES.filter((donor) => !isCompatible(donor, recipient));
}

export function formatShortAcceptsHint(recipient: BloodType): string {
  if (recipient === 'AB+') return 'UNIVERSAL RECIPIENT (ALL)';
  if (recipient === 'O-') return 'ONLY O− SAFE';
  const r = BLOOD_PROFILES[recipient];
  const aboText =
    r.abo === 'AB' ? 'A/B/AB/O' :
    r.abo === 'O' ? 'O' : `${r.abo}/O`;
  const rhText = r.rh === '+' ? '±' : '− only';
  return `Accepts: ${aboText} (${rhText})`;
}

const WARD_CODES = [
  'TRAUMA-01', 'ER-BAY 2', 'OR-ALPHA', 'ICU-WEST', 'MEDEVAC-4', 'SHOCK-03', 'CARDIO-7', 'SURG-09',
];

export function createPatientOrder(patientNumber: number, rng: () => number): PatientOrder {
  // Progressive difficulty curve:
  // Patient 1-2: approachable Rh+ types (A+, B+, AB+)
  // Patient 3-4: introduce O+ and Rh- types (A-, B-, O-)
  // Patient 5+: full 8 blood types
  let pool: BloodType[];
  if (patientNumber === 1) {
    pool = ['A+', 'B+'];
  } else if (patientNumber === 2) {
    pool = ['AB+', 'A+', 'B+'];
  } else if (patientNumber === 3) {
    pool = ['O+', 'A-', 'B-'];
  } else if (patientNumber === 4) {
    pool = ['O-', 'A-', 'B-', 'AB-'];
  } else {
    pool = [...ALL_BLOOD_TYPES];
  }

  const bloodType = pool[Math.floor(rng() * pool.length)];
  const unitsNeeded = patientNumber <= 2 ? 2 : patientNumber <= 6 ? 3 : 4;
  // Tighter timer on higher shifts, scaled by units needed
  const basePerUnit = Math.max(5.2, 8.8 - (patientNumber - 1) * 0.35);
  const maxTimer = Math.round((unitsNeeded * basePerUnit + 3.0) * 10) / 10;
  const codeName = WARD_CODES[(patientNumber - 1) % WARD_CODES.length];

  return {
    id: patientNumber,
    bloodType,
    unitsNeeded,
    unitsDelivered: 0,
    maxTimer,
    timer: maxTimer,
    inOvertime: false,
    codeName,
  };
}

/**
 * Pick the next donor bag blood type with smart fairness:
 * guarantees compatible bags arrive regularly while mixing educational distractors.
 */
export function pickNextDonorBag(
  recipient: BloodType,
  consecutiveIncompatible: number,
  rng: () => number,
): BloodType {
  const compatible = getCompatibleDonors(recipient);
  const incompatible = getIncompatibleDonors(recipient);

  // If recipient is AB+, all types are compatible!
  if (incompatible.length === 0) {
    return compatible[Math.floor(rng() * compatible.length)];
  }

  // Guarantee a compatible bag after at most 2 incompatible bags in a row
  const wantCompatible = consecutiveIncompatible >= 2 || rng() < 0.54;
  if (wantCompatible) {
    // Give O- a nice chance to appear as the prized universal donor
    if (recipient !== 'O-' && rng() < 0.24) {
      return 'O-';
    }
    return compatible[Math.floor(rng() * compatible.length)];
  }

  // Pick a clever distractor (e.g., same ABO but wrong Rh, or opposite ABO)
  return incompatible[Math.floor(rng() * incompatible.length)];
}

export function getAboColor(abo: AboGroup): number {
  switch (abo) {
    case 'A': return 0xff4d6d;
    case 'B': return 0x2ec4b6;
    case 'AB': return 0x9b5de5;
    case 'O': return 0xf1f5f9;
  }
}

export function getRhColor(rh: RhFactor): number {
  return rh === '+' ? 0xffb703 : 0x7bdff2;
}
