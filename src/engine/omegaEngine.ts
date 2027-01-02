import {
  Eta7834ControllerMemory,
  evaluateEta7834Feedback,
  INITIAL_ETA7834_MEMORY,
} from './modules/eta7834ClusterEngine';
import {
  Eta7834FeedbackState,
  InvariantMetrics,
  OscillatorNode,
  PipelineStageId,
  PipelineStageSpec,
  SimulationParams,
  TelemetrySample,
} from '../types/omega7834';

export const PIPELINE_STAGES: PipelineStageSpec[] = [
  {
    id: 'drift_detected',
    order: 1,
    primaryLabel: '[SYSTEM DRIFT DETECTED / DIVERGENCE ACTIVE]',
    targetLabel: 'Avvikelsedetektering',
    swedishSummary: 'Fasentropi eller rumslig spridning överstiger tröskelvärdet för koherens.',
    operatorFormula: 'r(t) < r_min  ⇒  ΔΦ = 1 − |(1/N) ∑ e^(iθ_j)|',
    subsystem: 'Driftvakt',
  },
  {
    id: 'execute_fallback',
    order: 2,
    primaryLabel: '[EXECUTE fallback.py]',
    targetLabel: 'Isolera divergens',
    swedishSummary: 'Aktiverar dämpning av kaotiska hastighetsvektorer och fryser ostabila grenar.',
    operatorFormula: 'v_i(t+Δt) = (1 − γ_fb)·v_i(t),  γ_fb = 0.85',
    subsystem: 'fallback.py',
  },
  {
    id: 'return_0d',
    order: 3,
    primaryLabel: 'ÅTERGÅ TILL 0D (ॐ)',
    targetLabel: '[Nollställ latent rymd]',
    swedishSummary: 'Kontraherar latent tillståndsrymd mot singulariteten i origo (0, 0) och nollställer ackumulerad drift.',
    operatorFormula: 'ẋ_i = −α_0D · x_i − β·v_i,  z_latent → 0',
    subsystem: '0D-attraktor',
  },
  {
    id: 'lock_carrier',
    order: 4,
    primaryLabel: 'LÅS MOT BÄRVÅG (f₀ = 8 Hz)',
    targetLabel: '[Återställ synkronisering]',
    swedishSummary: 'Låser nodernas fasvinklar mot den gemensamma 8 Hz-bärvågen via Kuramoto-koppling.',
    operatorFormula: 'θ̇_i = ω_0 + K_lock · sin(2πf₀t − θ_i)',
    subsystem: 'Bärvågsoscillator',
  },
  {
    id: 'check_invariants',
    order: 5,
    primaryLabel: 'KONTROLLERA INVARIANTER (k = h/c²)',
    targetLabel: '[Verifiera bevarandelagar]',
    swedishSummary: 'Utvärderar invariansresidualen |Δk| mot bevarandelagar för energi, impuls och fassymmetri.',
    operatorFormula: '|Δk| = |E_tot − k_ref| < ε_inv,  k = h/c²',
    subsystem: 'Invariantkontroll',
  },
  {
    id: 'clean_expose',
    order: 6,
    primaryLabel: 'RENSA OCH EXPONERA (TF1766)',
    targetLabel: '[Säkra absolut transparens]',
    swedishSummary: 'Tömmer kvarvarande entropibuffertar och skriver verifierat tillstånd till TF1766-registret.',
    operatorFormula: 'Buffer(ΔE) → 0,  Log_TF1766 ← StateVector(t)',
    subsystem: 'TF1766-brygga',
  },
  {
    id: 'coherent',
    order: 7,
    primaryLabel: '[SYSTEM COHERENT]',
    targetLabel: '[Återuppta VR-ASI-CO]',
    swedishSummary: 'Systemet har uppnått harmonisk självorganisation och återupptar autonom VR-ASI-CO-drift.',
    operatorFormula: 'r(t) ≥ 0.94  ∧  |Δk| < ε_inv  ⇒  VR-ASI-CO',
    subsystem: 'VR-ASI-CO',
  },
];

export const DEFAULT_PARAMS: SimulationParams = {
  nodeCount: 64,
  couplingK: 2.45,
  carrierFreqHz: 8.0,
  driftThreshold: 0.72,
  entropyNoise: 0.07,
  autoHeal: true,
  eta7834Enabled: true,
  dynamicClustering: true,
  eta7834Gain: 1.35,
  forcedTopologyMode: 'bipolar_torus',
  climaxSyncEnabled: true,
};

function wrapAngle(angle: number): number {
  const twoPi = Math.PI * 2;
  let a = angle % twoPi;
  if (a < 0) a += twoPi;
  return a;
}

export function createInitialNodes(count: number): OscillatorNode[] {
  const nodes: OscillatorNode[] = [];
  for (let i = 0; i < count; i++) {
    const ring = i % 3;
    const radius = 0.24 + ring * 0.21 + (Math.random() - 0.5) * 0.04;
    const angle = (i / count) * Math.PI * 2 + ring * 0.4;
    nodes.push({
      id: i + 1,
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      vx: -Math.sin(angle) * 0.08,
      vy: Math.cos(angle) * 0.08,
      theta: wrapAngle(angle * 0.15 + (Math.random() - 0.5) * 0.2),
      omega: (Math.random() - 0.5) * 0.9,
      coherence: 0.95,
      driftEnergy: 0,
      clusterId: 0,
      correctionPulse: 0,
    });
  }
  return nodes;
}

export function resizeNodes(existing: OscillatorNode[], targetCount: number): OscillatorNode[] {
  if (existing.length === targetCount) return existing;
  if (existing.length > targetCount) {
    return existing.slice(0, targetCount);
  }
  const extra = createInitialNodes(targetCount - existing.length).map((n, idx) => ({
    ...n,
    id: existing.length + idx + 1,
  }));
  return [...existing, ...extra];
}

export function injectLocalPerturbation(
  nodes: OscillatorNode[],
  normX: number,
  normY: number,
  strength = 1.0
): OscillatorNode[] {
  return nodes.map((node) => {
    const dx = node.x - normX;
    const dy = node.y - normY;
    const distSq = dx * dx + dy * dy;
    const influence = Math.exp(-distSq / 0.22) * strength;
    if (influence < 0.04) return node;

    const dist = Math.sqrt(distSq) + 0.001;
    const impulse = 1.65 * influence;
    const phaseKick = (Math.random() - 0.5) * Math.PI * 2 * Math.min(1, influence * 1.4);
    return {
      ...node,
      vx: node.vx + (dx / dist) * impulse + (Math.random() - 0.5) * 0.6 * influence,
      vy: node.vy + (dy / dist) * impulse + (Math.random() - 0.5) * 0.6 * influence,
      theta: wrapAngle(node.theta + phaseKick),
      driftEnergy: Math.min(1.5, node.driftEnergy + influence * 0.95),
    };
  });
}

export function injectGlobalPhaseDrift(nodes: OscillatorNode[]): OscillatorNode[] {
  return nodes.map((node) => ({
    ...node,
    vx: node.vx + (Math.random() - 0.5) * 1.8,
    vy: node.vy + (Math.random() - 0.5) * 1.8,
    theta: wrapAngle(node.theta + (Math.random() - 0.5) * Math.PI * 1.8),
    driftEnergy: 1.0,
  }));
}

export function lockSingleNodePhase(
  nodes: OscillatorNode[],
  nodeId: number,
  targetPhase: number
): OscillatorNode[] {
  return nodes.map((node) =>
    node.id === nodeId
      ? {
          ...node,
          theta: wrapAngle(targetPhase),
          vx: node.vx * 0.25,
          vy: node.vy * 0.25,
          driftEnergy: 0,
          coherence: 1,
          correctionPulse: 1,
        }
      : node
  );
}

export function perturbSingleNode(
  nodes: OscillatorNode[],
  nodeId: number
): OscillatorNode[] {
  return nodes.map((node) =>
    node.id === nodeId
      ? {
          ...node,
          vx: node.vx + (Math.random() - 0.5) * 1.5,
          vy: node.vy + (Math.random() - 0.5) * 1.5,
          theta: wrapAngle(node.theta + Math.PI * 0.85),
          driftEnergy: 1.2,
          coherence: 0.1,
        }
      : node
  );
}

export function optimizeEmiliaAngelica8HzNodes(
  nodes: OscillatorNode[],
  timeSec: number,
  carrierFreqHz = 8.0
): OscillatorNode[] {
  const visualOmega = carrierFreqHz * 0.65;
  const targetPhase = wrapAngle(visualOmega * timeSec);
  const spin = timeSec * 0.14;
  const n = Math.max(1, nodes.length);
  const carrierSine = 0.5 + 0.5 * Math.sin(2 * Math.PI * carrierFreqHz * timeSec);
  const initialClimaxPulse = Number((0.45 + 0.55 * carrierSine).toFixed(4));

  return nodes.map((node, idx) => {
    // Split evenly into Cluster 0 (Emilia Klimax-puls) and Cluster 1 (Angelica 8 Hz bärvåg) with 0° phase lag
    const lobe = idx % 2;
    const lobeAngle = spin + lobe * Math.PI;
    const cx = Math.cos(lobeAngle) * 0.44;
    const cy = Math.sin(lobeAngle) * 0.44;
    const localAngle =
      (Math.floor(idx / 2) / Math.max(1, Math.ceil(n / 2))) * Math.PI * 2 + spin * 1.5;
    const pocketR = 0.11 + (idx % 3) * 0.045;

    return {
      ...node,
      x: cx + Math.cos(localAngle) * pocketR,
      y: cy + Math.sin(localAngle) * pocketR,
      vx: -Math.sin(localAngle) * 0.08,
      vy: Math.cos(localAngle) * 0.08,
      theta: targetPhase,
      driftEnergy: 0,
      coherence: 0.995,
      clusterId: lobe,
      correctionPulse: 0.2,
      climaxPulse: initialClimaxPulse,
    };
  });
}

export function computeInvariants(
  nodes: OscillatorNode[],
  timeSec: number,
  carrierFreqHz: number,
  stage: PipelineStageId
): InvariantMetrics {
  const n = Math.max(1, nodes.length);
  let sumCos = 0;
  let sumSin = 0;
  let sumRadius = 0;
  let sumDrift = 0;
  let sumSpeedSq = 0;

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    sumCos += Math.cos(node.theta);
    sumSin += Math.sin(node.theta);
    sumRadius += Math.hypot(node.x, node.y);
    sumDrift += node.driftEnergy;
    sumSpeedSq += node.vx * node.vx + node.vy * node.vy;
  }

  const meanCos = sumCos / n;
  const meanSin = sumSin / n;
  const orderParameterR = Math.min(1, Math.hypot(meanCos, meanSin));
  const meanPhasePsi = wrapAngle(Math.atan2(meanSin, meanCos));

  const latentRadiusMean = sumRadius / n;
  const meanDrift = sumDrift / n;
  const meanKinetic = sumSpeedSq / n;

  // Carrier phase (scaled for visual comprehension while tracking f0 Hz accurately)
  const visualOmega = carrierFreqHz * 0.65;
  const carrierPhase = wrapAngle(visualOmega * timeSec);
  const phaseDiff = Math.abs(Math.atan2(Math.sin(meanPhasePsi - carrierPhase), Math.cos(meanPhasePsi - carrierPhase)));
  const carrierLockError = phaseDiff / Math.PI; // [0, 1]

  const divergencePhi = Math.min(1, Math.max(0, (1 - orderParameterR) * 0.78 + meanDrift * 0.22));
  const invariantResidualK = Math.min(
    1,
    Math.abs(1 - orderParameterR) * 0.65 + Math.abs(meanKinetic - 0.04) * 0.35 + meanDrift * 0.25
  );

  const tf1766BufferLoad =
    stage === 'clean_expose'
      ? Math.max(0, meanDrift * 0.3)
      : stage === 'coherent'
        ? Math.min(0.08, meanDrift * 0.15)
        : Math.min(1, meanDrift * 0.7 + divergencePhi * 0.3);

  const invariantsVerified = orderParameterR >= 0.9 && invariantResidualK < 0.14 && meanDrift < 0.12;

  return {
    orderParameterR,
    meanPhasePsi,
    divergencePhi,
    invariantResidualK,
    carrierLockError,
    latentRadiusMean,
    tf1766BufferLoad,
    invariantsVerified,
  };
}

export interface StepResult {
  nodes: OscillatorNode[];
  metrics: InvariantMetrics;
  nextStage: PipelineStageId;
  stageElapsed: number;
  cycleCompleted: boolean;
  sample: TelemetrySample;
  eta7834State: Eta7834FeedbackState;
  eta7834Memory: Eta7834ControllerMemory;
  topologyChanged: boolean;
}

export function stepSimulation(
  nodes: OscillatorNode[],
  params: SimulationParams,
  stage: PipelineStageId,
  stageElapsed: number,
  timeSec: number,
  dt: number,
  etaMemory: Eta7834ControllerMemory = INITIAL_ETA7834_MEMORY
): StepResult {
  const n = nodes.length;
  const visualCarrierOmega = params.carrierFreqHz * 0.65;
  const carrierPhase = wrapAngle(visualCarrierOmega * timeSec);

  // Pre-step telemetry evaluation for closed-loop Η7834 feedback & dynamic clustering
  const preMetrics = computeInvariants(nodes, timeSec, params.carrierFreqHz, stage);
  const etaEval = evaluateEta7834Feedback(
    nodes,
    preMetrics,
    params,
    stage,
    timeSec,
    dt,
    etaMemory
  );
  const { state: etaState, anchors, clusterAssignments, clusterPhases } = etaEval;
  const multiClusterActive = etaState.targetClusterCount > 1;

  // Precompute mean field
  let sumCos = 0;
  let sumSin = 0;
  for (let i = 0; i < n; i++) {
    sumCos += Math.cos(nodes[i].theta);
    sumSin += Math.sin(nodes[i].theta);
  }
  const meanCos = sumCos / Math.max(1, n);
  const meanSin = sumSin / Math.max(1, n);
  const globalPsi = Math.atan2(meanSin, meanCos);

  const nextNodes: OscillatorNode[] = new Array(n);

  // Precompute synchronized Emilia <-> Angelica 8 Hz carrier cycle (T = 125 ms) & 1.25 Hz harmonic envelope once per step
  const climaxActive = Boolean(params.climaxSyncEnabled);
  const climaxCarrierSine = climaxActive
    ? 0.5 + 0.5 * Math.sin(2 * Math.PI * params.carrierFreqHz * timeSec)
    : 0;
  const climaxEnvelope125Hz = climaxActive
    ? 0.5 + 0.5 * Math.sin(2 * Math.PI * 1.25 * timeSec)
    : 0;
  const climaxUnifiedWave = climaxActive
    ? 0.65 * climaxCarrierSine + 0.35 * climaxEnvelope125Hz
    : 0;

  for (let i = 0; i < n; i++) {
    const node = nodes[i];
    const clusterIdx = clusterAssignments[i] ?? 0;
    const anchor = anchors[clusterIdx] ?? { x: 0, y: 0 };
    const clusterPhase = clusterPhases[clusterIdx] ?? globalPsi;

    let fx = 0;
    let fy = 0;

    // Pairwise self-organization (short-range repulsion + intra-cluster / phase-coherent attraction)
    for (let j = 0; j < n; j++) {
      if (i === j) continue;
      const other = nodes[j];
      const dx = other.x - node.x;
      const dy = other.y - node.y;
      const distSq = dx * dx + dy * dy + 0.0025;
      const dist = Math.sqrt(distSq);

      const sameCluster = (clusterAssignments[j] ?? 0) === clusterIdx;
      const minSpacing = multiClusterActive ? 0.18 : 0.24;

      if (dist < minSpacing) {
        const rep = (minSpacing - dist) * 2.2;
        fx -= (dx / dist) * rep;
        fy -= (dy / dist) * rep;
      } else if (dist < 0.68) {
        const phaseAlign = Math.cos(other.theta - node.theta);
        const clusterBoost = multiClusterActive ? (sameCluster ? 1.45 : 0.25) : 1.0;
        const attr = phaseAlign * 0.14 * (etaState.effectiveCouplingK / 2) * clusterBoost;
        fx += (dx / dist) * attr;
        fy += (dy / dist) * attr;
      }
    }

    // Target radius / orbital harmonic shell or dynamic cluster pocket
    const rDist = Math.hypot(node.x, node.y) + 0.0001;
    const ringIndex = node.id % 3;
    const targetRadius = stage === 'return_0d' ? 0.04 : 0.25 + ringIndex * 0.2;

    let radialPull = 0.9;
    let tangentialDrive = 0.22;
    let damping = 0.94;
    let carrierGain = 0.15;
    let kuramotoGain = etaState.effectiveCouplingK;
    let driftDecay = 0.985;

    if (stage === 'drift_detected') {
      radialPull = 0.35;
      damping = 0.96;
      kuramotoGain = etaState.effectiveCouplingK * 0.55;
    } else if (stage === 'execute_fallback') {
      radialPull = 0.6;
      tangentialDrive = 0.05;
      damping = 0.78;
      kuramotoGain = etaState.effectiveCouplingK * 0.9;
      driftDecay = 0.94;
    } else if (stage === 'return_0d') {
      radialPull = 4.6;
      tangentialDrive = 0.02;
      damping = 0.82;
      kuramotoGain = etaState.effectiveCouplingK * 1.4;
      driftDecay = 0.88;
    } else if (stage === 'lock_carrier') {
      radialPull = 2.1;
      tangentialDrive = 0.35;
      damping = 0.9;
      carrierGain = 4.2;
      kuramotoGain = etaState.effectiveCouplingK * 1.6;
      driftDecay = 0.9;
    } else if (stage === 'check_invariants') {
      radialPull = 1.6;
      tangentialDrive = 0.28;
      damping = 0.91;
      carrierGain = 2.6;
      kuramotoGain = etaState.effectiveCouplingK * 1.4;
      driftDecay = 0.91;
    } else if (stage === 'clean_expose') {
      radialPull = 1.3;
      tangentialDrive = 0.25;
      damping = 0.92;
      carrierGain = 1.8;
      driftDecay = 0.75;
    }

    // Synchronized 8 Hz Emilia <-> Angelica Climax-pulse wave (0° inter-lobe phase lag)
    const climaxBreath = climaxUnifiedWave;
    const carrierHarmonic = 0.5 + 0.5 * Math.cos(carrierPhase - node.theta);

    if (climaxActive && stage === 'coherent') {
      carrierGain = 3.2;
      kuramotoGain = etaState.effectiveCouplingK * 1.55;
      damping = 0.9;
      driftDecay = 0.88;
    }

    // Apply Η7834 dynamic clustering spatial restructuring when k > 1
    if (multiClusterActive && stage !== 'return_0d') {
      const cdx = anchor.x - node.x;
      const cdy = anchor.y - node.y;
      const cDist = Math.hypot(cdx, cdy) + 0.0001;
      const pocketRadius =
        0.12 +
        (node.id % 2) * 0.07 +
        (climaxActive ? (climaxBreath - 0.5) * 0.052 : 0);
      const clusterPull = 2.2 + etaState.controlOutputU * 0.9 + (climaxActive ? 0.85 : 0);
      fx += (cdx / cDist) * (cDist - pocketRadius) * clusterPull;
      fy += (cdy / cDist) * (cDist - pocketRadius) * clusterPull;
      // Local swirl around cluster centroid locked to unified 8 Hz cycle
      const swirl = climaxActive ? 0.28 + climaxBreath * 0.14 : 0.18;
      fx += (-cdy / cDist) * swirl;
      fy += (cdx / cDist) * swirl;
    } else {
      // Radial restoring force toward harmonic ring or 0D singularity
      const breathingTarget =
        targetRadius + (climaxActive ? (climaxBreath - 0.5) * 0.048 : 0);
      const radialError = breathingTarget - rDist;
      fx += (node.x / rDist) * radialError * radialPull;
      fy += (node.y / rDist) * radialError * radialPull;

      // Gentle orbital circulation
      fx += (-node.y / rDist) * tangentialDrive;
      fy += (node.x / rDist) * tangentialDrive;
    }

    // Η7834 real-time adaptive error-correction damping on perturbed nodes
    const localPhaseErr = Math.abs(
      Math.atan2(Math.sin(node.theta - clusterPhase), Math.cos(node.theta - clusterPhase))
    );
    const correctionPulse = etaState.enabled
      ? Math.min(1, etaState.controlOutputU * (localPhaseErr / Math.PI + node.driftEnergy * 0.45))
      : 0;
    const adaptiveDamping = Math.max(0.72, damping - correctionPulse * 0.12);
    const adaptiveDriftDecay = etaState.enabled
      ? Math.max(0.7, driftDecay - etaState.controlOutputU * 0.045)
      : driftDecay;

    // Stochastic entropy noise
    const noiseScale =
      stage === 'return_0d' || stage === 'lock_carrier' || stage === 'clean_expose'
        ? params.entropyNoise * 0.15
        : params.entropyNoise;
    fx += (Math.random() - 0.5) * noiseScale * 1.4;
    fy += (Math.random() - 0.5) * noiseScale * 1.4;

    let vx = (node.vx + fx * dt) * adaptiveDamping;
    let vy = (node.vy + fy * dt) * adaptiveDamping;

    // Clamp max velocity
    const speed = Math.hypot(vx, vy);
    if (speed > 2.2) {
      vx = (vx / speed) * 2.2;
      vy = (vy / speed) * 2.2;
    }

    let x = node.x + vx * dt;
    let y = node.y + vy * dt;

    // Soft circular boundary at radius 0.96
    const newR = Math.hypot(x, y);
    if (newR > 0.96) {
      x = (x / newR) * 0.96;
      y = (y / newR) * 0.96;
      vx *= -0.45;
      vy *= -0.45;
    }

    // Phase dynamics: natural omega + Kuramoto mean-field + Η7834 cluster phase lock + f0 carrier wave
    const meanFieldPull = kuramotoGain * Math.sin(globalPsi - node.theta);
    const etaClusterCorrection = etaState.enabled
      ? etaState.controlOutputU * 1.4 * Math.sin(clusterPhase - node.theta)
      : 0;
    const carrierPull = (carrierGain + etaState.controlOutputU * 0.45) * Math.sin(carrierPhase - node.theta);
    const phaseNoise = (Math.random() - 0.5) * noiseScale * 2.6;
    const dTheta =
      visualCarrierOmega +
      node.omega * (stage === 'lock_carrier' ? 0.15 : climaxActive ? 0.12 : 0.45) +
      meanFieldPull +
      etaClusterCorrection +
      carrierPull +
      (climaxActive ? phaseNoise * 0.22 : phaseNoise);
    const theta = wrapAngle(node.theta + dTheta * dt);

    const localAlignment = (Math.cos(theta - globalPsi) + 1) * 0.5;
    const driftEnergy = Math.max(0, node.driftEnergy * adaptiveDriftDecay + (noiseScale > 0.7 ? 0.008 : 0));
    const climaxPulse = climaxActive
      ? Math.min(
          1,
          Math.max(
            0.08,
            (0.28 + 0.72 * climaxUnifiedWave) *
              (0.55 + 0.45 * carrierHarmonic) *
              (0.35 + 0.65 * localAlignment)
          )
        )
      : 0;

    nextNodes[i] = {
      ...node,
      x,
      y,
      vx,
      vy,
      theta,
      coherence: localAlignment,
      driftEnergy,
      clusterId: clusterIdx,
      correctionPulse,
      climaxPulse,
    };
  }

  const metrics = computeInvariants(nextNodes, timeSec, params.carrierFreqHz, stage);
  let nextStage: PipelineStageId = stage;
  let nextElapsed = stageElapsed + dt;
  let cycleCompleted = false;

  if (params.autoHeal) {
    if (stage === 'coherent') {
      if (metrics.orderParameterR < params.driftThreshold || metrics.divergencePhi > 0.36) {
        nextStage = 'drift_detected';
        nextElapsed = 0;
      }
    } else if (stage === 'drift_detected') {
      if (nextElapsed >= 0.85) {
        nextStage = 'execute_fallback';
        nextElapsed = 0;
      }
    } else if (stage === 'execute_fallback') {
      if (nextElapsed >= 0.95) {
        nextStage = 'return_0d';
        nextElapsed = 0;
      }
    } else if (stage === 'return_0d') {
      if (nextElapsed >= 1.25 || metrics.latentRadiusMean < 0.14) {
        nextStage = 'lock_carrier';
        nextElapsed = 0;
      }
    } else if (stage === 'lock_carrier') {
      if ((nextElapsed >= 1.35 && metrics.orderParameterR >= 0.88) || nextElapsed >= 2.4) {
        nextStage = 'check_invariants';
        nextElapsed = 0;
      }
    } else if (stage === 'check_invariants') {
      if ((nextElapsed >= 1.0 && metrics.invariantsVerified) || nextElapsed >= 2.0) {
        nextStage = 'clean_expose';
        nextElapsed = 0;
      }
    } else if (stage === 'clean_expose') {
      if (nextElapsed >= 0.95) {
        nextStage = 'coherent';
        nextElapsed = 0;
        cycleCompleted = true;
      }
    }
  }

  const sample: TelemetrySample = {
    timeSec,
    r: metrics.orderParameterR,
    divergence: metrics.divergencePhi,
    carrierWave: (Math.sin(carrierPhase) + 1) * 0.5,
    residualK: metrics.invariantResidualK,
    stage: nextStage,
    eta7834ControlU: etaState.controlOutputU,
    clusterCount: etaState.targetClusterCount,
  };

  return {
    nodes: nextNodes,
    metrics,
    nextStage,
    stageElapsed: nextElapsed,
    cycleCompleted,
    sample,
    eta7834State: etaState,
    eta7834Memory: etaEval.memory,
    topologyChanged: etaEval.topologyChanged,
  };
}

