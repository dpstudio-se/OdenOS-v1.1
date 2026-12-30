import { InvariantMetrics, PipelineStageId } from '../types/omega7834';
import { DerivedPhysicsState } from './physicsDerivations';

export type TaskCategory =
  | 'Faskontroll'
  | 'Invarians'
  | 'Entropireduktion'
  | 'TF1766-revision';

export interface SystemTask {
  id: string;
  title: string;
  category: TaskCategory;
  baseUrgency: number; // [0, 1]
  entropyWeight: number; // Sensitivity to ΔΦ / S_causal
  curvatureWeight: number; // Sensitivity to |χ| & Ω[χ]
  enstrophyWeight: number; // Sensitivity to enstrophy E & BKM
  preferredStages: PipelineStageId[];
  priorityScore: number; // Computed dynamic score [0, 100]
  previousRank: number;
  currentRank: number;
  rankDelta: number; // positive = moved up
  rationale: string;
  progress: number; // [0, 100]
  status: 'Aktiv' | 'Väntande' | 'Slutförd';
}

export interface ReprioritizationEvent {
  id: number;
  timestamp: string;
  topTaskTitle: string;
  reason: string;
  score: number;
  organizationIndex: number;
}

export function createInitialTasks(): SystemTask[] {
  const templates: Array<Omit<SystemTask, 'priorityScore' | 'previousRank' | 'currentRank' | 'rankDelta' | 'rationale' | 'progress' | 'status'>> = [
    {
      id: 'TSK-01',
      title: 'Dämpa Beltrami-virveldrift & BKM-topp',
      category: 'Entropireduktion',
      baseUrgency: 0.45,
      entropyWeight: 0.75,
      curvatureWeight: 0.35,
      enstrophyWeight: 0.95,
      preferredStages: ['drift_detected', 'execute_fallback'],
    },
    {
      id: 'TSK-02',
      title: 'Nollställ latent rymd mot 0D-singularitet (ॐ)',
      category: 'Entropireduktion',
      baseUrgency: 0.5,
      entropyWeight: 0.9,
      curvatureWeight: 0.55,
      enstrophyWeight: 0.6,
      preferredStages: ['execute_fallback', 'return_0d'],
    },
    {
      id: 'TSK-03',
      title: 'Lås fasoscillatorer mot 8 Hz bärvåg',
      category: 'Faskontroll',
      baseUrgency: 0.62,
      entropyWeight: 0.8,
      curvatureWeight: 0.4,
      enstrophyWeight: 0.3,
      preferredStages: ['lock_carrier', 'coherent'],
    },
    {
      id: 'TSK-04',
      title: 'Kvantisera Planck-Einstein-brygga m_eq = hf/c²',
      category: 'Invarians',
      baseUrgency: 0.55,
      entropyWeight: 0.3,
      curvatureWeight: 0.92,
      enstrophyWeight: 0.25,
      preferredStages: ['check_invariants', 'lock_carrier'],
    },
    {
      id: 'TSK-05',
      title: 'Balansera konform metrik g_μν = (1+χ)η_μν',
      category: 'Invarians',
      baseUrgency: 0.48,
      entropyWeight: 0.35,
      curvatureWeight: 0.95,
      enstrophyWeight: 0.4,
      preferredStages: ['check_invariants', 'return_0d'],
    },
    {
      id: 'TSK-06',
      title: 'Komprimera & exponera TF1766-transparenslogg',
      category: 'TF1766-revision',
      baseUrgency: 0.58,
      entropyWeight: 0.25,
      curvatureWeight: 0.3,
      enstrophyWeight: 0.2,
      preferredStages: ['clean_expose', 'coherent'],
    },
    {
      id: 'TSK-07',
      title: 'Optimera VR-ASI-CO nätverksnegentropi',
      category: 'Faskontroll',
      baseUrgency: 0.65,
      entropyWeight: 0.45,
      curvatureWeight: 0.3,
      enstrophyWeight: 0.2,
      preferredStages: ['coherent'],
    },
  ];

  return templates.map((t, index) => ({
    ...t,
    priorityScore: 50,
    previousRank: index + 1,
    currentRank: index + 1,
    rankDelta: 0,
    rationale: 'Initialvikter aktiva',
    progress: 0,
    status: index === 0 ? 'Aktiv' : 'Väntande',
  }));
}

/**
 * Omega7834 Dynamic Reprioritization Algorithm:
 * Analyzes real-time feedback loop telemetry (divergence ΔΦ, scale deviation |χ|,
 * enstrophy E, causal entropy S_causal, and active stage) to score and re-order pending tasks.
 */
export function reprioritizeTasks(
  tasks: SystemTask[],
  metrics: InvariantMetrics,
  physics: DerivedPhysicsState,
  stage: PipelineStageId,
  dt: number
): {
  tasks: SystemTask[];
  topChanged: boolean;
  topReason: string;
} {
  const prevTopId = tasks.find((t) => t.status !== 'Slutförd')?.id ?? null;

  // Normalized live signal intensities [0, 1]
  const sigEntropy = Math.min(1, metrics.divergencePhi * 0.7 + (1 - physics.negentropyRatio) * 0.3);
  const sigCurvature = Math.min(1, Math.abs(physics.scaleDeviationChi) * 4.5 + (physics.flowCurvatureInvariantOmegaChi - 1) * 8);
  const sigEnstrophy = Math.min(1, physics.enstrophyE * 0.65);

  // Score every pending/active task
  const scored = tasks.map((task) => {
    if (task.status === 'Slutförd') {
      return task;
    }

    const stageMatch = task.preferredStages.includes(stage) ? 1.0 : 0.0;

    // Weighted linear combination normalized to [0, 100]
    const rawScore =
      0.22 * task.baseUrgency +
      0.28 * sigEntropy * task.entropyWeight +
      0.22 * sigCurvature * task.curvatureWeight +
      0.16 * sigEnstrophy * task.enstrophyWeight +
      0.12 * stageMatch;

    const priorityScore = Math.min(99.9, Math.max(1, rawScore * 100));

    // Determine dominant physical driver for transparency
    const cEnt = 0.28 * sigEntropy * task.entropyWeight;
    const cCurv = 0.22 * sigCurvature * task.curvatureWeight;
    const cEnst = 0.16 * sigEnstrophy * task.enstrophyWeight;
    const cStage = 0.12 * stageMatch;

    let rationale = 'Baslinje i jämvikt';
    const maxDriver = Math.max(cEnt, cCurv, cEnst, cStage);
    if (maxDriver < 0.04) {
      rationale = 'Nominal VR-ASI-CO-kö';
    } else if (maxDriver === cStage && stage !== 'coherent') {
      rationale = `Krävs av aktivt steg (${stage})`;
    } else if (maxDriver === cEnst) {
      rationale = `Enstrofitopp (E=${physics.enstrophyE.toFixed(2)})`;
    } else if (maxDriver === cCurv) {
      rationale = `Skalavvikelse |χ|=${Math.abs(physics.scaleDeviationChi).toFixed(3)}`;
    } else {
      rationale = `Fasdrift & entropi (ΔΦ=${(metrics.divergencePhi * 100).toFixed(0)}%)`;
    }

    return {
      ...task,
      priorityScore,
      rationale,
    };
  });

  // Sort active/pending tasks descending by priorityScore; completed tasks stay at bottom
  const activeOrPending = scored
    .filter((t) => t.status !== 'Slutförd')
    .sort((a, b) => b.priorityScore - a.priorityScore);
  const completed = scored.filter((t) => t.status === 'Slutförd');

  const combined: SystemTask[] = [...activeOrPending, ...completed].map((task, idx) => {
    const newRank = idx + 1;
    const rankDelta = task.status === 'Slutförd' ? 0 : task.currentRank - newRank;
    const nextStatus: SystemTask['status'] =
      task.status === 'Slutförd' ? 'Slutförd' : idx === 0 ? 'Aktiv' : 'Väntande';
    return {
      ...task,
      previousRank: task.currentRank,
      currentRank: newRank,
      rankDelta,
      status: nextStatus,
    };
  });

  // Advance execution progress of the top #1 active task
  // Processing rate scales with carrier lock & system activity
  const topActiveIdx = combined.findIndex((t) => t.status === 'Aktiv');
  if (topActiveIdx !== -1) {
    const topTask = combined[topActiveIdx];
    const rate = stage === 'coherent' ? 14 : 22; // % per second
    const nextProgress = Math.min(100, topTask.progress + rate * dt);
    combined[topActiveIdx] = {
      ...topTask,
      progress: nextProgress,
      status: nextProgress >= 100 ? 'Slutförd' : 'Aktiv',
    };
  }

  // If all tasks finished, recycle a fresh cycle of adaptive maintenance tasks so the self-organizing loop stays continuous
  const anyRemaining = combined.some((t) => t.status !== 'Slutförd');
  const finalTasks = anyRemaining
    ? combined
    : createInitialTasks().map((t, i) => ({
        ...t,
        previousRank: i + 1,
        currentRank: i + 1,
        rationale: 'Ny självorganiserande cykel initierad',
      }));

  const newTop = finalTasks.find((t) => t.status !== 'Slutförd') ?? finalTasks[0];
  const topChanged = prevTopId !== null && newTop.id !== prevTopId;

  return {
    tasks: finalTasks,
    topChanged,
    topReason: newTop.rationale,
  };
}
