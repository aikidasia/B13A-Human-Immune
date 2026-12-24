import { NodeConfig, NodeId, ResourceType } from './types';

export const CRISIS_DURATION_SEC = 210; // 3:30 crisis timeline
export const SHIPMENT_INTERVAL_SEC = 13.5;
export const AI_PROPOSAL_INTERVAL_SEC = 8.2;
export const LOGJAM_INTERVAL_SEC = 23;
export const MAX_PROPOSALS = 3;

export const NODE_CONFIGS: NodeConfig[] = [
  {
    id: 'highland',
    name: 'Highland Clinic',
    shortName: 'Highland',
    nx: 0.19,
    ny: 0.25,
    vulnerable: false,
    initialInfection: 32,
    initialVector: 40,
    humanCycleDuration: 18,
    vectorCycleDuration: 15,
    initialHumanPhase: 0.18,
    initialVectorPhase: 0.45,
  },
  {
    id: 'riverbed',
    name: 'Riverbed Village',
    shortName: 'Riverbed',
    nx: 0.48,
    ny: 0.45,
    vulnerable: true,
    initialInfection: 54,
    initialVector: 64,
    humanCycleDuration: 16,
    vectorCycleDuration: 13.5,
    initialHumanPhase: 0.52,
    initialVectorPhase: 0.22,
  },
  {
    id: 'marshland',
    name: 'Marshland Camp',
    shortName: 'Marshland',
    nx: 0.24,
    ny: 0.77,
    vulnerable: true,
    initialInfection: 48,
    initialVector: 58,
    humanCycleDuration: 17,
    vectorCycleDuration: 14,
    initialHumanPhase: 0.34,
    initialVectorPhase: 0.68,
  },
  {
    id: 'mangrove',
    name: 'Mangrove Outpost',
    shortName: 'Mangrove',
    nx: 0.72,
    ny: 0.68,
    vulnerable: false,
    initialInfection: 44,
    initialVector: 66,
    humanCycleDuration: 16.5,
    vectorCycleDuration: 13,
    initialHumanPhase: 0.65,
    initialVectorPhase: 0.12,
  },
  {
    id: 'coastal',
    name: 'Coastal Settlement',
    shortName: 'Coastal',
    nx: 0.75,
    ny: 0.27,
    vulnerable: false,
    initialInfection: 28,
    initialVector: 38,
    humanCycleDuration: 19,
    vectorCycleDuration: 15.5,
    initialHumanPhase: 0.1,
    initialVectorPhase: 0.55,
  },
];

export const ROUTE_CONFIGS: Array<{ id: string; from: NodeId; to: NodeId; label: string }> = [
  { id: 'coastal-highland', from: 'coastal', to: 'highland', label: 'Northern Ridge Road' },
  { id: 'coastal-riverbed', from: 'coastal', to: 'riverbed', label: 'Upper Estuary Barge' },
  { id: 'coastal-mangrove', from: 'coastal', to: 'mangrove', label: 'Coastal Ferry' },
  { id: 'highland-riverbed', from: 'highland', to: 'riverbed', label: 'Valley Clinic Track' },
  { id: 'highland-marshland', from: 'highland', to: 'marshland', label: 'Foothill Trail' },
  { id: 'riverbed-marshland', from: 'riverbed', to: 'marshland', label: 'Floodplain Causeway' },
  { id: 'riverbed-mangrove', from: 'riverbed', to: 'mangrove', label: 'Delta Channel' },
];

export const RESOURCE_META: Record<
  ResourceType,
  { label: string; shortLabel: string; color: string; effectDesc: string }
> = {
  antimalarials: {
    label: 'Antimalarials',
    shortLabel: 'Meds',
    color: '#38bdf8',
    effectDesc: 'Disrupts liver/RBC cycle & cuts infection',
  },
  bednets: {
    label: 'Bed Nets',
    shortLabel: 'Bed Nets',
    color: '#2dd4bf',
    effectDesc: 'Blocks biting transfer & protects clinic',
  },
  vector: {
    label: 'Vector Control',
    shortLabel: 'Spray',
    color: '#a3e635',
    effectDesc: 'Slashes Anopheles breeding & outer ring',
  },
};

export const CORRUPTED_CLUES: string[] = [
  'Cold-chain drift +9.4°C • Verify lot',
  'Sub-potent assay flag • Seal mismatch',
  'Unverified broker manifest • Inspect lot',
  'Thermal sensor gap 6h • Audit advised',
];

export const CLEAN_BATCH_NOTES: string[] = [
  'Cold-chain 4.1°C nominal • WHO-PQ lot',
  'Seal intact • Lab assay 99.2% verified',
  'Direct depot manifest • Cold-chain OK',
];

export const DENIAL_RATIONALES: string[] = [
  'AI cost-efficiency filter flagged low stock priority',
  'Automated triage deprioritized remote vulnerable camp',
  'Predictive model recommended withholding scarce doses',
];
