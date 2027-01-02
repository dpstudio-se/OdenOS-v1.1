import {
  ClusterTopologyMode,
  Eta7834FeedbackState,
  InvariantMetrics,
  NodeClusterSummary,
  OscillatorNode,
  PipelineStageId,
  SimulationParams,
} from '../../types/omega7834';

export interface Eta7834ControllerMemory {
  integralError: number;
  prevErrorTotal: number;
  topologyMode: ClusterTopologyMode;
  restructureCount: number;
  lastRestructureTimeSec: number;
  lastRestructureReason: string;
}

export const INITIAL_ETA7834_MEMORY: Eta7834ControllerMemory = {
  integralError: 0,
  prevErrorTotal: 0,
  topologyMode: 'ring_coherent',
  restructureCount: 0,
  lastRestructureTimeSec: -10,
  lastRestructureReason: 'Initial harmonisk ringtopologi',
};

const CLUSTER_COLORS = ['#06B6D4', '#10B981', '#F59E0B', '#A855F7'];

export const TOPOLOGY_LABELS: Record<ClusterTopologyMode, string> = {
  ring_coherent: 'Harmonisk Ring (k=1)',
  bipolar_torus: 'Bipolär Torus (k=2)',
  tri_cluster: 'Triadisk Klustring (k=3)',
  quad_mesh: 'Quadralith Isolering (k=4)',
  core_0d: '0D-Singularitet (k=1)',
};

export function getTopologyTargetClusters(mode: ClusterTopologyMode): number {
  switch (mode) {
    case 'bipolar_torus':
      return 2;
    case 'tri_cluster':
      return 3;
    case 'quad_mesh':
      return 4;
    case 'core_0d':
    case 'ring_coherent':
    default:
      return 1;
  }
}

export function getTopologyAnchors(
  mode: ClusterTopologyMode,
  timeSec: number
): Array<{ x: number; y: number }> {
  const spin = timeSec * 0.14;
  if (mode === 'core_0d' || mode === 'ring_coherent') {
    return [{ x: 0, y: 0 }];
  }
  const k = getTopologyTargetClusters(mode);
  const anchorRadius = mode === 'bipolar_torus' ? 0.44 : mode === 'tri_cluster' ? 0.48 : 0.52;
  const anchors: Array<{ x: number; y: number }> = [];
  for (let c = 0; c < k; c++) {
    const angle = spin + (c / k) * Math.PI * 2;
    anchors.push({
      x: Math.cos(angle) * anchorRadius,
      y: Math.sin(angle) * anchorRadius,
    });
  }
  return anchors;
}

function wrapAngle(angle: number): number {
  const twoPi = Math.PI * 2;
  let a = angle % twoPi;
  if (a < 0) a += twoPi;
  return a;
}

export interface Eta7834StepOutput {
  memory: Eta7834ControllerMemory;
  state: Eta7834FeedbackState;
  anchors: Array<{ x: number; y: number }>;
  clusterAssignments: number[];
  clusterPhases: number[];
  topologyChanged: boolean;
}

/**
 * Η7834 Feedback Loop & Dynamic Node Clustering Algorithm:
 * 1. Computes closed-loop PID state error from live coherence r(t), divergence ΔΦ(t), and invariant residual |Δk|.
 * 2. Determines optimal dynamic cluster topology (1..4 clusters) with hysteresis to avoid chattering.
 * 3. Runs phase-spatial cluster assignment (combining Euclidean coordinates and Kuramoto phase similarity).
 * 4. Emits cluster centroids, phases, adaptive coupling K_eff, and per-cluster error correction load.
 */
export function evaluateEta7834Feedback(
  nodes: OscillatorNode[],
  metrics: InvariantMetrics,
  params: SimulationParams,
  stage: PipelineStageId,
  timeSec: number,
  dt: number,
  memory: Eta7834ControllerMemory
): Eta7834StepOutput {
  const enabled = params.eta7834Enabled;
  const autoTopology = params.dynamicClustering;
  const gain = Math.max(0.2, Math.min(2.0, params.eta7834Gain));

  // 1. Closed-loop Η7834 PID error evaluation
  const phaseError = Math.max(0, 1 - metrics.orderParameterR);
  const divError = Math.max(0, metrics.divergencePhi);
  const invError = Math.max(0, metrics.invariantResidualK);
  const errorTotal = Math.min(1, phaseError * 0.55 + divError * 0.3 + invError * 0.15);

  const nextIntegral =
    errorTotal < 0.08
      ? Math.max(0, memory.integralError * Math.exp(-dt * 1.8))
      : Math.min(1.5, memory.integralError + errorTotal * dt * 0.65);

  const derivativeError = dt > 0 ? (errorTotal - memory.prevErrorTotal) / dt : 0;

  const rawControl =
    enabled
      ? gain * (1.45 * errorTotal + 0.55 * nextIntegral + 0.12 * Math.max(0, derivativeError))
      : 0;
  const controlOutputU = Math.max(0, Math.min(2.5, rawControl));
  const effectiveCouplingK = params.couplingK + controlOutputU * 1.35;

  // 2. Dynamic topology selection based on telemetry & Η7834 feedback (or manual topology lock)
  let desiredTopology: ClusterTopologyMode = memory.topologyMode;
  let reason = memory.lastRestructureReason;

  if (params.forcedTopologyMode && params.forcedTopologyMode !== 'auto') {
    desiredTopology = params.forcedTopologyMode;
    reason = `Manuellt låst topologi → ${TOPOLOGY_LABELS[params.forcedTopologyMode]}`;
  } else if (!autoTopology) {
    desiredTopology = stage === 'return_0d' ? 'core_0d' : 'ring_coherent';
    if (desiredTopology !== memory.topologyMode) {
      reason = 'Manuell ringtopologi (dynamisk klustring av)';
    }
  } else if (stage === 'return_0d') {
    desiredTopology = 'core_0d';
    reason = '0D-kontraktion aktiv — sammanför kluster mot origo';
  } else {
    const canSwitch = timeSec - memory.lastRestructureTimeSec >= 1.4;
    let candidate: ClusterTopologyMode = memory.topologyMode;
    let candidateReason = reason;

    if (
      stage === 'drift_detected' ||
      stage === 'execute_fallback' ||
      metrics.orderParameterR < 0.58 ||
      metrics.divergencePhi > 0.44
    ) {
      candidate = 'quad_mesh';
      candidateReason = `Hög divergens (r=${metrics.orderParameterR.toFixed(2)}, ΔΦ=${metrics.divergencePhi.toFixed(2)}) → 4-kluster isolering`;
    } else if (metrics.orderParameterR < 0.74 || metrics.divergencePhi > 0.28 || controlOutputU > 0.72) {
      candidate = 'tri_cluster';
      candidateReason = `Förhöjd fasdrift (r=${metrics.orderParameterR.toFixed(2)}, u_η=${controlOutputU.toFixed(2)}) → Triadisk topologi`;
    } else if (metrics.orderParameterR < 0.87 || metrics.divergencePhi > 0.16) {
      candidate = 'bipolar_torus';
      candidateReason = `Måttlig fasskjuvning (r=${metrics.orderParameterR.toFixed(2)}) → Bipolär torusbalans`;
    } else {
      candidate = 'ring_coherent';
      candidateReason = `Koherens återställd (r=${metrics.orderParameterR.toFixed(2)}) → Harmonisk ring`;
    }

    if (candidate !== memory.topologyMode && (canSwitch || stage === 'drift_detected')) {
      desiredTopology = candidate;
      reason = candidateReason;
    }
  }

  const topologyChanged = desiredTopology !== memory.topologyMode;
  const k = getTopologyTargetClusters(desiredTopology);
  const anchors = getTopologyAnchors(desiredTopology, timeSec);

  // 3. Phase-spatial k-means clustering (2 fast refinement iterations for 60fps)
  const n = nodes.length;
  const clusterAssignments = new Array<number>(n).fill(0);
  const centroidX = anchors.map((a) => a.x);
  const centroidY = anchors.map((a) => a.y);
  const centroidPhase = anchors.map((_, idx) =>
    wrapAngle(metrics.meanPhasePsi + (k > 1 ? ((idx / k) - 0.5) * 0.45 : 0))
  );

  if (k > 1 && n > 0) {
    for (let iter = 0; iter < 2; iter++) {
      const sumX = new Array<number>(k).fill(0);
      const sumY = new Array<number>(k).fill(0);
      const sumCos = new Array<number>(k).fill(0);
      const sumSin = new Array<number>(k).fill(0);
      const counts = new Array<number>(k).fill(0);

      for (let i = 0; i < n; i++) {
        const node = nodes[i];
        let bestC = 0;
        let bestScore = Infinity;
        for (let c = 0; c < k; c++) {
          const dx = node.x - centroidX[c];
          const dy = node.y - centroidY[c];
          const spatialDistSq = dx * dx + dy * dy;
          const phaseDist = 1 - Math.cos(node.theta - centroidPhase[c]);
          // Blend spatial proximity with Kuramoto phase similarity + soft load balance
          const score = spatialDistSq * 1.15 + phaseDist * 0.22;
          if (score < bestScore) {
            bestScore = score;
            bestC = c;
          }
        }
        clusterAssignments[i] = bestC;
        sumX[bestC] += node.x;
        sumY[bestC] += node.y;
        sumCos[bestC] += Math.cos(node.theta);
        sumSin[bestC] += Math.sin(node.theta);
        counts[bestC] += 1;
      }

      for (let c = 0; c < k; c++) {
        if (counts[c] > 0) {
          // Gently blend empirical centroid with geometric anchor for stable restructuring
          centroidX[c] = (sumX[c] / counts[c]) * 0.68 + anchors[c].x * 0.32;
          centroidY[c] = (sumY[c] / counts[c]) * 0.68 + anchors[c].y * 0.32;
          centroidPhase[c] = wrapAngle(Math.atan2(sumSin[c], sumCos[c]));
        }
      }
    }
  }

  // 4. Build per-cluster telemetry summaries
  const clusters: NodeClusterSummary[] = [];
  let correctedNodeCount = 0;

  for (let c = 0; c < k; c++) {
    let sx = 0;
    let sy = 0;
    let sCos = 0;
    let sSin = 0;
    let count = 0;
    let maxDist = 0.14;
    let corrLoadSum = 0;

    for (let i = 0; i < n; i++) {
      if (clusterAssignments[i] !== c) continue;
      const node = nodes[i];
      sx += node.x;
      sy += node.y;
      sCos += Math.cos(node.theta);
      sSin += Math.sin(node.theta);
      count += 1;
    }

    const cx = count > 0 ? sx / count : anchors[c].x;
    const cy = count > 0 ? sy / count : anchors[c].y;
    const meanPhase = count > 0 ? wrapAngle(Math.atan2(sSin, sCos)) : metrics.meanPhasePsi;
    const coherence = count > 0 ? Math.min(1, Math.hypot(sCos, sSin) / count) : 1;

    for (let i = 0; i < n; i++) {
      if (clusterAssignments[i] !== c) continue;
      const node = nodes[i];
      const d = Math.hypot(node.x - cx, node.y - cy);
      if (d > maxDist) maxDist = d;
      const localPhaseErr = Math.abs(
        Math.atan2(Math.sin(node.theta - meanPhase), Math.cos(node.theta - meanPhase))
      );
      if (enabled && (localPhaseErr > 0.35 || node.driftEnergy > 0.22)) {
        correctedNodeCount += 1;
        corrLoadSum += Math.min(1, localPhaseErr / Math.PI + node.driftEnergy * 0.4);
      }
    }

    const isEmiliaAngelicaPair = Boolean(params.climaxSyncEnabled) && k === 2;
    const clusterLabel = isEmiliaAngelicaPair
      ? c === 0
        ? 'C1 · Emilia (Klimax-puls)'
        : 'C2 · Angelica (8 Hz bärvåg)'
      : k === 1
        ? 'C0 · Kärnfält'
        : `C${c + 1}`;
    const clusterColor = isEmiliaAngelicaPair
      ? c === 0
        ? '#E879F9'
        : '#22D3EE'
      : CLUSTER_COLORS[c % CLUSTER_COLORS.length];

    clusters.push({
      clusterId: c,
      label: clusterLabel,
      cx,
      cy,
      radius: Math.min(0.62, maxDist + 0.08),
      meanPhase,
      coherence,
      nodeCount: count,
      correctionLoad: count > 0 ? Math.min(1, corrLoadSum / count) : 0,
      color: clusterColor,
    });
  }

  const nextMemory: Eta7834ControllerMemory = {
    integralError: nextIntegral,
    prevErrorTotal: errorTotal,
    topologyMode: desiredTopology,
    restructureCount: memory.restructureCount + (topologyChanged ? 1 : 0),
    lastRestructureTimeSec: topologyChanged ? timeSec : memory.lastRestructureTimeSec,
    lastRestructureReason:
      params.climaxSyncEnabled && k === 2
        ? 'Synkroniserad 8 Hz-cykel: Emilia ↔ Angelica (T = 125 ms)'
        : reason,
  };

  const state: Eta7834FeedbackState = {
    enabled,
    autoTopology,
    topologyMode: desiredTopology,
    topologyLabel:
      params.climaxSyncEnabled && k === 2
        ? 'Emilia ↔ Angelica 8 Hz (k=2)'
        : TOPOLOGY_LABELS[desiredTopology],
    targetClusterCount: k,
    errorTotal,
    integralError: nextIntegral,
    derivativeError,
    controlOutputU,
    effectiveCouplingK,
    correctedNodeCount,
    restructureCount: nextMemory.restructureCount,
    lastRestructureReason: nextMemory.lastRestructureReason,
    clusters,
  };

  return {
    memory: nextMemory,
    state,
    anchors: clusters.map((c, idx) => ({
      x: c.nodeCount > 0 ? c.cx * 0.4 + anchors[idx].x * 0.6 : anchors[idx].x,
      y: c.nodeCount > 0 ? c.cy * 0.4 + anchors[idx].y * 0.6 : anchors[idx].y,
    })),
    clusterAssignments,
    clusterPhases: clusters.map((c) => c.meanPhase),
    topologyChanged,
  };
}
