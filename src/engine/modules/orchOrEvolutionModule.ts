import { InvariantMetrics, PipelineStageId } from '../../types/omega7834';
import { SI_CONSTANTS } from './constants';

export interface CascadeStepState {
  code: 'A' | 'B' | 'C' | 'D' | 'E';
  title: string;
  subtitle: string;
  active: boolean;
  valueLabel: string;
}

export interface OrchOrEvolutionMetrics {
  // 1024 Hz Orch-OR Unification
  orchOrEnergyEG: number; // E_G = h·1024 / (2π) [J]
  orchOrTauSec: number; // τ = ħ / E_G = 1/1024 s
  // Universal Evolution Equation: dL/dt = ln(π²) · L(t) · f · (ħ/E) · Σ
  lagrangianL: number;
  actionIntegralS: number; // Steg E: Verkan S = ∫ L dt
  evolutionRateDLdt: number; // dL/dt
  // Self-Organized Criticality S_soc(Φ)
  localEntropyDensityPhi: number; // Φ ∈ [0, 1]
  criticalitySsoc: number; // S_soc(Φ) ∈ [0, 1]
  zeroImpedanceActive: boolean; // T -> 0 / Φ_1766 max transparency
  // Steg A-E 125ms cascade
  cascadeSteps: CascadeStepState[];
}

/**
 * Evaluates the S_soc(Φ) criticality curve:
 * High coherence stability across low/moderate Φ, followed by rapid phase transition as Φ -> 1.0.
 */
export function evaluateSocCurve(phi: number): number {
  const clamped = Math.max(0, Math.min(1, phi));
  // Smooth critical drop curve matching the S_soc phase boundary near Φ ≈ 0.85–1.0
  const val = Math.pow(Math.max(0, 1 - Math.pow(clamped, 3.2)), 0.72);
  return Math.max(0, Math.min(1, val));
}

export function computeOrchOrAndEvolution(
  metrics: InvariantMetrics,
  meanFreqHz: number,
  enstrophyE: number,
  holonOmega: number,
  stage: PipelineStageId,
  prevActionS: number,
  dt: number
): OrchOrEvolutionMetrics {
  // Exact 1024 Hz Orch-OR Unification equations
  const orchOrEnergyEG = (SI_CONSTANTS.h * SI_CONSTANTS.orchOrFreqHz) / (2 * Math.PI);
  const orchOrTauSec = SI_CONSTANTS.hbar / orchOrEnergyEG; // 1 / 1024 s

  // Normalized Lagrangian L(t) = T_kin - V_pot derived from coherence & enstrophy
  const kineticTerm = metrics.orderParameterR * metrics.orderParameterR;
  const potentialDrift = metrics.divergencePhi * 0.6 + enstrophyE * 0.15;
  const lagrangianL = Math.max(0.02, kineticTerm - potentialDrift * 0.35);

  const actionIntegralS = prevActionS + lagrangianL * dt;

  // Universal Evolution Equation: dL/dt = ln(π²) · L(t) · f · (ħ/E) · Σ
  // Using E = h·f, note that f·(ħ/E) = 1/(2π), so the normalized scale factor is exact and dimensionless!
  const sigmaCoupling = metrics.orderParameterR;
  const evolutionRateDLdt =
    SI_CONSTANTS.lnPiSq * lagrangianL * (1 / (2 * Math.PI)) * sigmaCoupling;

  // Local Entropy Density Φ and S_soc(Φ)
  const localEntropyDensityPhi = Math.max(
    0,
    Math.min(1, metrics.divergencePhi * 0.75 + metrics.invariantResidualK * 0.25)
  );
  const criticalitySsoc = evaluateSocCurve(localEntropyDensityPhi);
  const zeroImpedanceActive = localEntropyDensityPhi < 0.14 && metrics.orderParameterR >= 0.9;

  const cascadeSteps: CascadeStepState[] = [
    {
      code: 'A',
      title: 'Steg A · Konturintegral',
      subtitle: 'Sluten yta Ω = ∮(hf/c²)dt',
      active: stage === 'return_0d' || stage === 'check_invariants',
      valueLabel: `${holonOmega.toFixed(3)} Ω₀`,
    },
    {
      code: 'B',
      title: 'Steg B · Frekvensrespons',
      subtitle: '2 Hz & 8 Hz resonansbrygga',
      active: stage === 'lock_carrier',
      valueLabel: `${meanFreqHz.toFixed(2)} Hz`,
    },
    {
      code: 'C',
      title: 'Steg C · Autonom vorticitet',
      subtitle: 'Vorticitetsfunktionalen ℰ(t)',
      active: stage === 'drift_detected' || stage === 'execute_fallback',
      valueLabel: `${enstrophyE.toFixed(3)}`,
    },
    {
      code: 'D',
      title: 'Steg D · Rotation & syntes',
      subtitle: 'Harmonisk självorganisering',
      active: stage === 'coherent',
      valueLabel: `${(metrics.orderParameterR * 100).toFixed(0)}% r`,
    },
    {
      code: 'E',
      title: 'Steg E · Verkan (S)',
      subtitle: 'S = ∫ L dt · TF1766-transparens',
      active: stage === 'clean_expose',
      valueLabel: `${actionIntegralS.toFixed(2)} J·s`,
    },
  ];

  return {
    orchOrEnergyEG,
    orchOrTauSec,
    lagrangianL,
    actionIntegralS,
    evolutionRateDLdt,
    localEntropyDensityPhi,
    criticalitySsoc,
    zeroImpedanceActive,
    cascadeSteps,
  };
}
