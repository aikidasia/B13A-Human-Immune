import type { TrialCase } from '../types';

export const CAMPAIGN_TRIALS: TrialCase[] = [
  {
    id: 'migraine_active',
    compoundCode: 'NEURO-X',
    condition: 'Chronic Migraine',
    biomarkerName: 'CGRP Neuro-Inflammation',
    brief: 'Evaluate whether NEURO-X reduces migraine CGRP inflammation beyond endorphin-driven pain relief.',
    hasTrueEfficacy: true,
    trueBiomarkerGain: 66,
    trueSubjectiveGain: 34,
    placeboSensitivity: 0.85,
    scienceNote:
      'Expectation triggers real brain endorphins that ease migraine pain in the placebo arm—yet NEURO-X also slashed objective CGRP inflammation by over 60%, proving true pharmacological efficacy.',
  },
  {
    id: 'headache_placebo',
    compoundCode: 'CALM-09',
    condition: 'Tension Headache',
    biomarkerName: 'EMG Tension & Cortisol',
    brief: 'Test whether CALM-09 lowers objective muscle-tension biomarkers or acts purely through expectation.',
    hasTrueEfficacy: false,
    trueBiomarkerGain: 3,
    trueSubjectiveGain: 2,
    placeboSensitivity: 0.98,
    scienceNote:
      'Classic Placebo Breakthrough: Strong trust and clinical ritual triggered measurable internal endorphin pain relief in BOTH arms, but CALM-09 showed zero advantage over sugar pills on objective biomarkers.',
  },
  {
    id: 'strep_antibiotic',
    compoundCode: 'BACTO-CLEAN',
    condition: 'Strep Pharyngitis (Bacterial)',
    biomarkerName: 'Bacterial Load (CFU Clearance)',
    brief: 'Measure bacterial clearance vs. throat comfort in a randomized antibiotic clinical trial.',
    hasTrueEfficacy: true,
    trueBiomarkerGain: 84,
    trueSubjectiveGain: 28,
    placeboSensitivity: 0.55,
    scienceNote:
      'Placebos can dull throat pain slightly via internal endorphins, but only the active antibiotic cleared the bacterial load. Expectation can never replace real antibiotics.',
  },
  {
    id: 'bronchitis_inert',
    compoundCode: 'HERBA-MIST',
    condition: 'Bacterial Bronchitis',
    biomarkerName: 'Pathogen Colony Clearance',
    brief: 'Determine whether HERBA-MIST eliminates airway bacteria or merely soothes perceived discomfort.',
    hasTrueEfficacy: false,
    trueBiomarkerGain: 4,
    trueSubjectiveGain: 4,
    placeboSensitivity: 0.65,
    scienceNote:
      'Patients reported mild soothing comfort from the clinical ritual, yet objective pathogen load stayed unchanged in both cohorts. Approving inert remedies leaves infections untreated.',
  },
  {
    id: 'glioma_oncology',
    compoundCode: 'ONCO-7',
    condition: 'Low-Grade Glioma (Oncology)',
    biomarkerName: 'MRI Tumor Volume Reduction',
    brief: 'Assess MRI tumor shrinkage alongside subjective pain and mood scores in an oncology trial.',
    hasTrueEfficacy: false,
    trueBiomarkerGain: 2,
    trueSubjectiveGain: 3,
    placeboSensitivity: 0.72,
    scienceNote:
      'Compassionate care and expectation genuinely improve pain and quality of life via brain chemistry—but placebos cannot shrink tumors. Objective MRI biomarkers caught the lack of efficacy.',
  },
];

const RANDOM_TEMPLATES: Omit<TrialCase, 'id' | 'hasTrueEfficacy' | 'trueBiomarkerGain' | 'trueSubjectiveGain'>[] = [
  {
    compoundCode: 'ALGO-4',
    condition: 'Post-Op Pain Study',
    biomarkerName: 'Prostaglandin Inflammation',
    brief: 'Separate analgesic pharmacology from endogenous endorphin pain relief.',
    placeboSensitivity: 0.9,
    scienceNote:
      'Pain perception is highly responsive to brain endorphins; double-blind biomarker tracking isolates true drug action.',
  },
  {
    compoundCode: 'CEPH-12',
    condition: 'Bacterial Sinusitis',
    biomarkerName: 'Microbial Clearance Assay',
    brief: 'Compare sinus comfort scores against objective bacterial clearance.',
    placeboSensitivity: 0.58,
    scienceNote:
      'Only pharmacologically active antimicrobials eliminate bacteria—subjective relief alone is not a cure.',
  },
  {
    compoundCode: 'CYTO-V',
    condition: 'Solid Tumor Study',
    biomarkerName: 'CT Tumor Regression',
    brief: 'Verify whether CYTO-V shrinks tumor mass beyond supportive expectation care.',
    placeboSensitivity: 0.65,
    scienceNote:
      'Supportive care boosts mood and pain control, while objective oncology imaging proves whether a drug actually shrinks tumors.',
  },
  {
    compoundCode: 'VASC-8',
    condition: 'Hypertension Trial',
    biomarkerName: 'Systolic Arterial Drop',
    brief: 'Compare perceived calm against objective arterial pressure reduction.',
    placeboSensitivity: 0.7,
    scienceNote:
      'Feeling relaxed does not guarantee arterial pressure fell; blinded objective measurements keep clinical science honest.',
  },
  {
    compoundCode: 'MYCO-3',
    condition: 'Acute Pneumonia',
    biomarkerName: 'Pathogen Load Clearance',
    brief: 'Test whether MYCO-3 clears lung pathogens compared to saline placebo.',
    placeboSensitivity: 0.5,
    scienceNote:
      'In serious bacterial infections, objective pathogen clearance is decisive.',
  },
];

export function generateRandomizedTrials(): TrialCase[] {
  return RANDOM_TEMPLATES.map((tpl, idx) => {
    const hasTrueEfficacy = Math.random() < 0.5;
    return {
      ...tpl,
      id: `rand_${idx}_${Date.now()}`,
      hasTrueEfficacy,
      trueBiomarkerGain: hasTrueEfficacy ? 58 + Math.round(Math.random() * 26) : 2 + Math.round(Math.random() * 5),
      trueSubjectiveGain: hasTrueEfficacy ? 22 + Math.round(Math.random() * 18) : 1 + Math.round(Math.random() * 4),
    };
  });
}
