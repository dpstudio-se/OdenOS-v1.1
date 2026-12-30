import { InvariantMetrics, OscillatorNode, PipelineStageId } from '../types/omega7834';
import {
  AngelicaQuadralithState,
  evaluateAngelicaQuadralith,
} from './modules/angelicaQuadralithModule';
import { ChamberTelemetry, computeFiveChambers } from './modules/chambersModule';
import { SI_CONSTANTS } from './modules/constants';
import {
  computeDilatonGravity,
  DilatonGravityState,
} from './modules/dilatonGravityModule';
import {
  computeDnaAndParity,
  DnaParityState,
} from './modules/dnaParityModule';
import {
  CensorshipTestInput,
  DEFAULT_CENSORSHIP_INPUT,
  evaluateGovernanceAndScaleLock,
  GovernanceAndScaleLockState,
} from './modules/governanceGatesModule';
import {
  computeNavierStokesSpiral,
  NavierStokesSpiralState,
} from './modules/navierStokesSpiralModule';
import {
  computeOrchOrAndEvolution,
  OrchOrEvolutionMetrics,
} from './modules/orchOrEvolutionModule';
import {
  evaluateUpiMirror,
  UpiMirrorState,
} from './modules/upiMirrorComparator';

export { SI_CONSTANTS };

export interface DerivedPhysicsState {
  // 1. Planck-Einstein & Scaling Bridge
  meanFreqHz: number;
  baselineMassKg: number;
  meanMassEqKg: number;
  scaleDeviationChi: number;
  conformalFactor: number;
  metricDeterminantSqrtNegG: number;
  linearizedEinsteinTrace: number;

  // 2. Topological & Conformal Invariants
  holonIntegralOmega: number;
  flowCurvatureInvariantOmegaChi: number;

  // 3. 3D Navier-Stokes / Beltrami Enstrophy & BKM Regularity
  enstrophyE: number;
  vorticityLInf: number;
  bkmIntegral: number;

  // 4. Information Theory & Organization
  causalEntropyNats: number;
  maxEntropyNats: number;
  organizationIndex: number;
  negentropyRatio: number;

  // 5. Wave Function State
  waveAmplitudeA: number;
  probabilityDensityPsiSq: number;

  // 6. Modular Extensions (5 Chambers, Orch-OR 1024 Hz, Action S, Governance & Scale Lock)
  chambers: ChamberTelemetry[];
  totalEnergyDensityJPerM3: number;
  dominantChamberId: number;
  orchOrEvolution: OrchOrEvolutionMetrics;
  governanceScaleLock: GovernanceAndScaleLockState;

  // 7. Dilaton Gravity (UPI-GR-DILATON-001), 21.6° Spiral Checkpoint & DNA/Luhn Parity
  dilatonGravity: DilatonGravityState;
  navierStokesSpiral: NavierStokesSpiralState;
  dnaParity: DnaParityState;

  // 8. dpstudio-se/VR-ASI-CO UPI Mirror Comparator & TF1766->2026 Shield
  upiMirror: UpiMirrorState;

  // 9. Angelica v1.1 | Quadralith Ψ-Cognition Core
  angelicaQuadralith: AngelicaQuadralithState;
}

export function derivePhysicsFromField(
  nodes: OscillatorNode[],
  metrics: InvariantMetrics,
  carrierFreqHz: number,
  stage: PipelineStageId,
  prevBkmIntegral: number,
  dt: number,
  prevActionS = 0,
  completedCycles = 0,
  omegaBD = 45000,
  chameleonIndexN = 2,
  golayDistance = 0,
  censorshipInput: CensorshipTestInput = DEFAULT_CENSORSHIP_INPUT
): DerivedPhysicsState {
  const n = Math.max(1, nodes.length);
  const epsilonAlpha = 0.42;

  let sumFreq = 0;
  let sumChi = 0;
  let sumVorticitySq = 0;
  let maxVorticity = 0;

  const bins = 12;
  const counts = new Array<number>(bins).fill(0);

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    const freqRatio = Math.max(
      0.2,
      1 + node.omega * 0.14 + node.driftEnergy * 0.25 * (i % 2 === 0 ? 1 : -1)
    );
    const localFreq = carrierFreqHz * freqRatio;
    const localChi = epsilonAlpha * (localFreq / Math.max(0.1, carrierFreqHz) - 1);

    sumFreq += localFreq;
    sumChi += localChi;

    const rSq = node.x * node.x + node.y * node.y + 0.04;
    const angularMom = node.x * node.vy - node.y * node.vx;
    const localOmega = Math.abs((angularMom / rSq) * 0.5) + node.driftEnergy * 1.35;

    sumVorticitySq += localOmega * localOmega;
    if (localOmega > maxVorticity) {
      maxVorticity = localOmega;
    }

    const binIdx = Math.min(bins - 1, Math.floor((node.theta / (Math.PI * 2)) * bins));
    counts[binIdx] += 1;
  }

  const meanFreqHz = sumFreq / n;
  const scaleDeviationChi = sumChi / n;
  const conformalFactor = Math.max(0.2, 1 + scaleDeviationChi);
  const metricDeterminantSqrtNegG = conformalFactor * conformalFactor;

  let gradChiSqSum = 0;
  let boxChiSqSum = 0;
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i];
    const next = nodes[(i + 1) % nodes.length];
    const dist = Math.hypot(a.x - next.x, a.y - next.y) + 0.08;
    const chiA = epsilonAlpha * (a.omega * 0.14 + a.driftEnergy * 0.25);
    const chiB = epsilonAlpha * (next.omega * 0.14 + next.driftEnergy * 0.25);
    const dChi = (chiB - chiA) / dist;
    gradChiSqSum += dChi * dChi;
    boxChiSqSum += dChi * dChi * 0.35 + a.driftEnergy * 0.18;
  }

  const meanGradChiSq = gradChiSqSum / n;
  const meanBoxChi = Math.sqrt(boxChiSqSum / n);
  const linearizedEinsteinTrace = 3 * meanBoxChi;

  const integrand = Math.sqrt(
    (meanBoxChi * meanBoxChi + meanGradChiSq * 0.5) / (1 + meanGradChiSq)
  );
  const stageDamping = stage === 'return_0d' || stage === 'clean_expose' ? 0.45 : 1.0;
  const flowCurvatureInvariantOmegaChi = Math.exp((integrand * stageDamping) / (4 * Math.PI));

  const baselineMassKg = SI_CONSTANTS.hOverC2 * carrierFreqHz;
  const meanMassEqKg = SI_CONSTANTS.hOverC2 * meanFreqHz;
  const holonIntegralOmega =
    (meanFreqHz / Math.max(0.1, carrierFreqHz)) * (1 + metrics.invariantResidualK * 0.25);

  const enstrophyE = sumVorticitySq / n;
  const vorticityLInf = maxVorticity;
  const bkmIntegral = prevBkmIntegral + vorticityLInf * dt;

  let causalEntropyNats = 0;
  for (let b = 0; b < bins; b++) {
    if (counts[b] > 0) {
      const p = counts[b] / n;
      causalEntropyNats -= p * Math.log(p);
    }
  }
  const maxEntropyNats = Math.log(bins);
  const negentropyRatio = Math.max(0, Math.min(1, 1 - causalEntropyNats / maxEntropyNats));
  const organizationIndex = Math.max(
    0,
    Math.min(1, negentropyRatio * 0.55 + metrics.orderParameterR * 0.45)
  );

  const waveAmplitudeA = metrics.orderParameterR;
  const probabilityDensityPsiSq = waveAmplitudeA * waveAmplitudeA;

  // Sub-modules composition
  const { chambers, totalEnergyDensity, dominantChamberId } = computeFiveChambers(
    nodes,
    carrierFreqHz
  );
  const orchOrEvolution = computeOrchOrAndEvolution(
    metrics,
    meanFreqHz,
    enstrophyE,
    holonIntegralOmega,
    stage,
    prevActionS,
    dt
  );
  const governanceScaleLock = evaluateGovernanceAndScaleLock(
    metrics,
    carrierFreqHz,
    scaleDeviationChi,
    enstrophyE,
    stage,
    completedCycles,
    causalEntropyNats,
    maxEntropyNats,
    censorshipInput
  );
  const dilatonGravity = computeDilatonGravity(
    meanFreqHz,
    carrierFreqHz,
    metrics,
    omegaBD,
    chameleonIndexN
  );
  const navierStokesSpiral = computeNavierStokesSpiral(
    nodes,
    enstrophyE,
    metrics.divergencePhi
  );
  const dnaParity = computeDnaAndParity(metrics, carrierFreqHz, scaleDeviationChi);
  const upiMirror = evaluateUpiMirror(
    meanFreqHz,
    carrierFreqHz,
    meanMassEqKg,
    metrics,
    stage,
    golayDistance
  );
  const angelicaQuadralith = evaluateAngelicaQuadralith(
    metrics,
    carrierFreqHz,
    meanFreqHz,
    causalEntropyNats,
    maxEntropyNats,
    stage,
    governanceScaleLock.censorshipReview.rf1114Activated
  );

  return {
    meanFreqHz,
    baselineMassKg,
    meanMassEqKg,
    scaleDeviationChi,
    conformalFactor,
    metricDeterminantSqrtNegG,
    linearizedEinsteinTrace,
    holonIntegralOmega,
    flowCurvatureInvariantOmegaChi,
    enstrophyE,
    vorticityLInf,
    bkmIntegral,
    causalEntropyNats,
    maxEntropyNats,
    organizationIndex,
    negentropyRatio,
    waveAmplitudeA,
    probabilityDensityPsiSq,
    chambers,
    totalEnergyDensityJPerM3: totalEnergyDensity,
    dominantChamberId,
    orchOrEvolution,
    governanceScaleLock,
    dilatonGravity,
    navierStokesSpiral,
    dnaParity,
    upiMirror,
    angelicaQuadralith,
  };
}
