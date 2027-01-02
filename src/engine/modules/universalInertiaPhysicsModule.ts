import { SI_CONSTANTS } from './constants';
import { InvariantMetrics } from '../../types/omega7834';

export const GOLDEN_RATIO_PHI = (1 + Math.sqrt(5)) / 2; // ≈ 1.61803398875

export interface WavefunctionParams {
  carrierFreqHz: number; // Nominal 8.0 Hz
  wavenumberK: number; // Spatial wavenumber k [rad/unit]
  envelopeSigma: number; // Gaussian radial envelope width σ
  radialDampingAlpha: number; // 1 / (1 + α·r) decay
  harmonicLayers: number; // Number of coherent phase shells (3..12)
  amplitudeA0: number; // Base amplitude modulated by coherence r(t)
}

export const DEFAULT_WAVEFUNCTION_PARAMS: WavefunctionParams = {
  carrierFreqHz: 8.0,
  wavenumberK: 3.2,
  envelopeSigma: 1.55,
  radialDampingAlpha: 0.24,
  harmonicLayers: 7,
  amplitudeA0: 1.0,
};

export interface WavefunctionProbeSample {
  r: number; // Normalized radial coordinate r ∈ [0, 3]
  amplitudeAr: number; // A(r)
  phaseRad: number; // θ = k·r - ω·t
  realPsi: number; // Re[ψ(r, t)]
  imagPsi: number; // Im[ψ(r, t)]
  magnitude: number; // |ψ(r, t)|
  probabilityDensity: number; // |ψ(r, t)|²
  phaseVelocity: number; // v_p = ω / k
  groupVelocity: number; // v_g
  probabilityCurrentJ: number; // J ∝ |ψ|² · v_p
}

export interface WavefunctionSummary {
  h: number;
  hbar: number;
  cSquared: number;
  frequencyHz: number;
  periodMs: number;
  angularFreqOmega: number;
  quantumEnergyJ: number;
  zeroPointEnergyJ: number; // E_0 = 1/2 ℏ ω
  massEquivalentKg: number;
  vacuumWavelengthKm: number;
  kVacuumRadPerM: number;
  phaseVelocityNorm: number;
  coherenceCoupledAmp: number;
}

export type InertiaScaleId = 'digital_ai' | 'thermodynamic' | 'biological';

export interface InertiaScaleConfig {
  id: InertiaScaleId;
  index: 1 | 2 | 3;
  nameSv: string;
  nameEn: string;
  tauSec: number; // Time constant τ in seconds
  defaultTauSec: number;
  minTauSec: number;
  maxTauSec: number;
  inertiaLabel: string;
  mechanismSummary: string;
  accentHex: string;
}

export const DEFAULT_INERTIA_SCALES: InertiaScaleConfig[] = [
  {
    id: 'digital_ai',
    index: 1,
    nameSv: 'Digitalt / AI-system',
    nameEn: 'Digital / AI System',
    tauSec: 10,
    defaultTauSec: 10,
    minTauSec: 1,
    maxTauSec: 60,
    inertiaLabel: 'Låg tröghet · Snabb respons',
    mechanismSummary: 'Elektroniska tillstånd · Minimal massa · Omedelbar LLM- och fasåterkoppling',
    accentHex: '#38BDF8',
  },
  {
    id: 'thermodynamic',
    index: 2,
    nameSv: 'Termodynamiskt system',
    nameEn: 'Thermodynamic System',
    tauSec: 240, // 4 min
    defaultTauSec: 240,
    minTauSec: 30,
    maxTauSec: 600,
    inertiaLabel: 'Medeltröghet · Termisk respons',
    mechanismSummary: 'Massa · Värme · Strömningsdynamik & kavitetsdämpning',
    accentHex: '#F59E0B',
  },
  {
    id: 'biological',
    index: 3,
    nameSv: 'Biologiskt system',
    nameEn: 'Biological System',
    tauSec: 900, // 15 min
    defaultTauSec: 900,
    minTauSec: 180,
    maxTauSec: 2400,
    inertiaLabel: 'Hög tröghet · Långsam respons',
    mechanismSummary: 'Molekylära tillstånd · Organisk komplexitet · Andning, HRV & bäckenbotten',
    accentHex: '#A78BFA',
  },
];

export interface InertiaScaleEvaluation {
  config: InertiaScaleConfig;
  responseX: number; // X(t) = X_max · (1 - e^{-t/τ})
  normalizedPct: number; // (1 - e^{-t/τ}) * 100
  rateDXDt: number; // dX/dt = (X_max / τ) · e^{-t/τ}
  halfLifeSec: number; // t_50 = τ · ln(2)
  tau632Sec: number; // t_63.2% = τ
  settle95Sec: number; // t_95% = 3τ
  remainingGap: number; // X_max - X(t)
  tauRatioToAi: number; // τ / τ_AI
  carrierCyclesPerTau: number; // f · τ (number of 8 Hz cycles per time constant)
  statusLabel: 'Initierar' | 'Stiger' | 'Korsat 1τ (63,2%)' | 'Mättad (≥95%)';
}

export interface UniversalInertiaSnapshot {
  elapsedSec: number;
  xMax: number;
  carrierFreqHz: number;
  coherenceModulation: number;
  scales: InertiaScaleEvaluation[];
  synchronizedScoreS: number; // S = Ψ · Ω weighted by multi-scale coupling
  goldenHarmonicAlignment: number; // 0..1 proximity to Φ geometry scaling
}

export function computeWavefunctionSummary(
  params: WavefunctionParams,
  coherenceR: number
): WavefunctionSummary {
  const f = Math.max(0.1, params.carrierFreqHz);
  const periodSec = 1 / f;
  const omega = 2 * Math.PI * f;
  const quantumEnergyJ = SI_CONSTANTS.h * f;
  const zeroPointEnergyJ = 0.5 * SI_CONSTANTS.hbar * omega; // = 1/2 h f
  const massEquivalentKg = quantumEnergyJ / SI_CONSTANTS.cSquared;
  const vacuumWavelengthM = SI_CONSTANTS.c / f;
  const kVacuumRadPerM = (2 * Math.PI) / vacuumWavelengthM;
  const phaseVelocityNorm = omega / Math.max(0.1, params.wavenumberK);
  const coherenceCoupledAmp = params.amplitudeA0 * (0.45 + 0.55 * Math.max(0, Math.min(1, coherenceR)));

  return {
    h: SI_CONSTANTS.h,
    hbar: SI_CONSTANTS.hbar,
    cSquared: SI_CONSTANTS.cSquared,
    frequencyHz: f,
    periodMs: periodSec * 1000,
    angularFreqOmega: omega,
    quantumEnergyJ,
    zeroPointEnergyJ,
    massEquivalentKg,
    vacuumWavelengthKm: vacuumWavelengthM / 1000,
    kVacuumRadPerM,
    phaseVelocityNorm,
    coherenceCoupledAmp,
  };
}

/**
 * Evaluates ψ(r, t) = A(r) · e^{i(k·r - ω·t)} at normalized radial distance r ∈ [0, 3].
 * A(r) = A_eff · exp(-r² / (2σ²)) / (1 + α·r)
 */
export function evaluateWavefunctionAt(
  r: number,
  tSec: number,
  params: WavefunctionParams,
  coherenceR: number
): WavefunctionProbeSample {
  const safeR = Math.max(0, Math.abs(r));
  const f = Math.max(0.1, params.carrierFreqHz);
  const omega = 2 * Math.PI * f;
  const aEff = params.amplitudeA0 * (0.45 + 0.55 * Math.max(0, Math.min(1, coherenceR)));
  const sigma = Math.max(0.25, params.envelopeSigma);

  const gaussian = Math.exp(-(safeR * safeR) / (2 * sigma * sigma));
  const amplitudeAr = (aEff * gaussian) / (1 + params.radialDampingAlpha * safeR);

  // Visual-coherent angular progression preserving exact f proportionality
  const phaseRad = params.wavenumberK * safeR - omega * tSec;
  const realPsi = amplitudeAr * Math.cos(phaseRad);
  const imagPsi = amplitudeAr * Math.sin(phaseRad);
  const magnitude = amplitudeAr;
  const probabilityDensity = amplitudeAr * amplitudeAr;
  const phaseVelocity = omega / Math.max(0.1, params.wavenumberK);
  // Weakly dispersive wave packet group velocity linked to golden-ratio harmonic coupling
  const groupVelocity = phaseVelocity * (1 / GOLDEN_RATIO_PHI);
  const probabilityCurrentJ = probabilityDensity * phaseVelocity;

  return {
    r: safeR,
    amplitudeAr,
    phaseRad,
    realPsi,
    imagPsi,
    magnitude,
    probabilityDensity,
    phaseVelocity,
    groupVelocity,
    probabilityCurrentJ,
  };
}

/**
 * Evaluates Universal Response Law: X(t) = X_max · (1 - e^{-t/τ})
 * across Digital/AI, Thermodynamic, and Biological inertia scales.
 */
export function evaluateUniversalInertiaLaw(
  elapsedSec: number,
  xMax: number,
  scales: InertiaScaleConfig[],
  carrierFreqHz: number,
  metrics: InvariantMetrics
): UniversalInertiaSnapshot {
  const safeT = Math.max(0, elapsedSec);
  const safeXMax = Math.max(0.1, xMax);
  const f = Math.max(0.1, carrierFreqHz);
  const aiTau = Math.max(0.5, scales.find((s) => s.id === 'digital_ai')?.tauSec ?? 10);

  // Live 8 Hz carrier micro-modulation of saturation coupling
  const coherenceModulation = Math.max(
    0.2,
    Math.min(1.0, 0.55 + 0.45 * metrics.orderParameterR - 0.25 * metrics.carrierLockError)
  );

  const evaluated: InertiaScaleEvaluation[] = scales.map((config) => {
    const tau = Math.max(0.5, config.tauSec);
    const expTerm = Math.exp(-safeT / tau);
    const fraction = 1 - expTerm;
    const responseX = safeXMax * fraction;
    const normalizedPct = fraction * 100;
    const rateDXDt = (safeXMax / tau) * expTerm;
    const halfLifeSec = tau * Math.LN2;
    const settle95Sec = tau * 3;
    const remainingGap = Math.max(0, safeXMax - responseX);
    const tauRatioToAi = tau / aiTau;
    const carrierCyclesPerTau = f * tau;

    let statusLabel: InertiaScaleEvaluation['statusLabel'] = 'Initierar';
    if (normalizedPct >= 95) statusLabel = 'Mättad (≥95%)';
    else if (normalizedPct >= 63.2) statusLabel = 'Korsat 1τ (63,2%)';
    else if (normalizedPct >= 10) statusLabel = 'Stiger';

    return {
      config,
      responseX,
      normalizedPct,
      rateDXDt,
      halfLifeSec,
      tau632Sec: tau,
      settle95Sec,
      remainingGap,
      tauRatioToAi,
      carrierCyclesPerTau,
      statusLabel,
    };
  });

  // Compute unified Ψ·Ω = S multi-scale coupling score
  const meanCompletion =
    evaluated.reduce((acc, item) => acc + item.normalizedPct / 100, 0) / Math.max(1, evaluated.length);
  const psi = Math.min(0.99, 0.62 + 0.36 * metrics.orderParameterR);
  const omega = Math.min(0.99, 0.55 + 0.44 * (0.4 + 0.6 * meanCompletion));
  const synchronizedScoreS = psi * omega;

  // Φ-geometry harmonic alignment between carrier frequency (8 Hz) and scale ratios
  const carrierProximity = Math.exp(-Math.pow((f - 8.0) / 1.5, 2));
  const goldenHarmonicAlignment = Math.max(
    0,
    Math.min(1, 0.55 * carrierProximity + 0.45 * metrics.orderParameterR)
  );

  return {
    elapsedSec: safeT,
    xMax: safeXMax,
    carrierFreqHz: f,
    coherenceModulation,
    scales: evaluated,
    synchronizedScoreS,
    goldenHarmonicAlignment,
  };
}

export function formatDurationHuman(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0 s';
  if (seconds < 60) return `${seconds.toFixed(seconds < 10 ? 1 : 0)} s`;
  const mins = seconds / 60;
  if (mins < 60) {
    const wholeMin = Math.floor(mins);
    const remSec = Math.round(seconds - wholeMin * 60);
    return remSec > 0 ? `${wholeMin} min ${remSec} s` : `${wholeMin} min`;
  }
  const hrs = Math.floor(mins / 60);
  const remMin = Math.round(mins - hrs * 60);
  return `${hrs} h ${remMin} min`;
}

export function formatScientificSi(value: number, digits = 3): string {
  if (!Number.isFinite(value) || value === 0) return '0';
  const exp = Math.floor(Math.log10(Math.abs(value)));
  const mantissa = value / Math.pow(10, exp);
  const sup: Record<string, string> = {
    '-': '⁻',
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹',
  };
  const expStr = String(exp)
    .split('')
    .map((c) => sup[c] ?? c)
    .join('');
  return `${mantissa.toFixed(digits)} × 10${expStr}`;
}
