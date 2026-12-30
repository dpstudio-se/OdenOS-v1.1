import { InvariantMetrics, PipelineStageId } from '../../types/omega7834';
import { SI_CONSTANTS } from './constants';

export const G_NEWTON = 6.6743e-11;
export const PLANCK_LENGTH = 1.616255e-35;

export type EpistemicBadge = 'EST' | 'DER' | 'HYP' | 'SYM' | 'STOP';

export interface EpistemicCheck {
  id: string;
  label: string;
  status: EpistemicBadge;
  detail: string;
}

export type LegalLayer = 'HIST' | 'CURRENT' | 'PREPARATORY_WORK';
export type ShieldStatus = 'PASS' | 'UPI_FLAG' | 'STOP' | 'ERR';

export interface CurrentRule {
  id: string;
  instrument: 'RF' | 'TF' | 'YGL';
  provision: string;
  topic: string;
  layer: LegalLayer;
}

export const CURRENT_LAWS: readonly CurrentRule[] = [
  { id: 'rf-1-1', instrument: 'RF', provision: '1 kap. 1 §', topic: 'Folkstyre & offentlig makt', layer: 'CURRENT' },
  { id: 'rf-1-3', instrument: 'RF', provision: '1 kap. 3 §', topic: 'Grundlagarna', layer: 'CURRENT' },
  { id: 'rf-10-6', instrument: 'RF', provision: '10 kap. 6 §', topic: 'EU-överlåtelse / statsskick', layer: 'CURRENT' },
  { id: 'tf-1-8', instrument: 'TF', provision: '1 kap. 8 §', topic: 'Förbud mot förhandsgranskning', layer: 'CURRENT' },
  { id: 'ygl-1-11', instrument: 'YGL', provision: '1 kap. 11 §', topic: 'Censurförbud', layer: 'CURRENT' },
];

export const DNA_AUDIO_NOTES: Record<'A' | 'C' | 'G' | 'T', { note: string; hz: number }> = {
  A: { note: 'A4', hz: 440.0 },
  C: { note: 'C4', hz: 261.6256 },
  G: { note: 'G4', hz: 392.0 },
  T: { note: 'E4', hz: 329.6276 },
};

export interface UpiMirrorState {
  n8Index: number; // f / 8.0
  schwarzschildRadiusM: number; // 2Gm / c²
  bekensteinHawkingRatio: number | null; // null if R_s < ℓ_P (STOP)
  subPlanckianStop: boolean;
  shieldStatus: ShieldStatus;
  shieldReason: string;
  mirrorResidual: number;
  dnaStatus: 'SYNCED_MAIN' | 'RNA_PENDING_REVIEW' | 'QUARANTINED';
  epistemicChecks: EpistemicCheck[];
}

export function evaluateUpiMirror(
  meanFreqHz: number,
  carrierFreqHz: number,
  meanMassEqKg: number,
  metrics: InvariantMetrics,
  stage: PipelineStageId,
  golayDistance: number
): UpiMirrorState {
  const n8Index = meanFreqHz / 8.0;
  const schwarzschildRadiusM = (2 * G_NEWTON * meanMassEqKg) / (SI_CONSTANTS.c * SI_CONSTANTS.c);
  const subPlanckianStop = schwarzschildRadiusM < PLANCK_LENGTH;

  const bekensteinHawkingRatio = subPlanckianStop
    ? null
    : (4 * Math.PI * schwarzschildRadiusM * schwarzschildRadiusM) / (4 * PLANCK_LENGTH * PLANCK_LENGTH);

  const mirrorResidual = Math.abs(metrics.invariantResidualK);
  const mirrorIdentity = Math.abs(carrierFreqHz - 8.0) < 0.5 && metrics.orderParameterR >= 0.72;
  const mirrorInverse = golayDistance <= 3;

  let shieldStatus: ShieldStatus = 'PASS';
  let shieldReason = 'Inga symmetriavvikelser detekterade i UPI-spegeln.';

  if (golayDistance > 3) {
    shieldStatus = 'STOP';
    shieldReason = `Golay G24-avstånd (${golayDistance} > 3) överskrider felrättningsgränsen t=3; Shadow-karantän aktiv.`;
  } else if (!mirrorIdentity || mirrorResidual > 0.14) {
    shieldStatus = 'UPI_FLAG';
    shieldReason =
      'UPI-symmetriavvikelse detekterad; rättslig och empirisk kompatibilitet bedöms separat från operativ lag.';
  }

  const dnaStatus: UpiMirrorState['dnaStatus'] =
    golayDistance > 3
      ? 'QUARANTINED'
      : stage === 'coherent' && shieldStatus === 'PASS'
        ? 'SYNCED_MAIN'
        : 'RNA_PENDING_REVIEW';

  const epistemicChecks: EpistemicCheck[] = [
    {
      id: 'planck-einstein',
      label: 'm_eq = h·f / c²',
      status: 'DER',
      detail: 'Härledd SI-ekvivalens för energi-frekvens-massa',
    },
    {
      id: 'bekenstein-stop',
      label: 'Bekenstein–Hawking R_s < ℓ_P',
      status: subPlanckianStop ? 'STOP' : 'DER',
      detail: subPlanckianStop
        ? `STOP: R_s = ${schwarzschildRadiusM.toExponential(2)} m < ℓ_P (${PLANCK_LENGTH.toExponential(2)} m)`
        : 'Semiklassisk gräns uppfylld',
    },
    {
      id: 'golay-g24',
      label: 'Golay G24 = [24, 12, 8]',
      status: 'EST',
      detail: `Matematiskt verifierad kod (t = 3 bitfel rättas, aktuell d = ${golayDistance})`,
    },
    {
      id: 'dilaton-bridge',
      label: 'Dilaton-skärmning (UPI-GR)',
      status: 'HYP',
      detail: 'Arbetshypotes under PPN-granskning i spegelloopen',
    },
    {
      id: 'omega-contour',
      label: 'Sluten holon Ω = ∮(hf/c²)dt',
      status: 'SYM',
      detail: 'Symbolisk invariansmodell som kräver explicit mått och rymdtidsmetrik',
    },
  ];

  return {
    n8Index,
    schwarzschildRadiusM,
    bekensteinHawkingRatio,
    subPlanckianStop,
    shieldStatus,
    shieldReason,
    mirrorResidual,
    dnaStatus,
    epistemicChecks,
  };
}
