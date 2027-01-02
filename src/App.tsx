import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Activity, Cpu, Download, Layers, ListChecks, Orbit, Smartphone } from 'lucide-react';
import { FieldCanvas } from './components/FieldCanvas';
import { FeedbackFlowchart } from './components/FeedbackFlowchart';
import {
  OptimizationPoint,
  OptimizationStatusModule,
} from './components/OptimizationStatusModule';
import { ParameterDeck } from './components/ParameterDeck';
import { TaskPriorityModule } from './components/TaskPriorityModule';
import { TelemetryTray } from './components/TelemetryTray';
import {
  AngelicaOdinChat,
  ChatDispatchRequest,
} from './components/modules/AngelicaOdinChat';
import { AngelicaQuadralithPanel } from './components/modules/AngelicaQuadralithPanel';
import { ChambersAndOrchOrPanel } from './components/modules/ChambersAndOrchOrPanel';
import { CoreSyncConstantsPanel } from './components/modules/CoreSyncConstantsPanel';
import { DilatonSpiralDnaPanel } from './components/modules/DilatonSpiralDnaPanel';
import { GovernanceScaleLockPanel } from './components/modules/GovernanceScaleLockPanel';
import { MobileNodeRoom } from './components/modules/MobileNodeRoom';
import { LocalGroupChatPanel } from './components/modules/LocalGroupChatPanel';
import { OdensVavGraph } from './components/modules/OdensVavGraph';
import { useOdinosLiveTelemetry } from './hooks/useOdinosLiveTelemetry';
import { SimL1BusReadout } from './components/modules/SimL1BusReadout';

const OdinThreeDLabPanel = React.lazy(() =>
  import('./components/modules/OdinThreeDLabPanel').then((m) => ({
    default: m.OdinThreeDLabPanel,
  })),
);
import {
  createDefaultOdinWindows,
  OdinCliMacroRequest,
  OdinOsWebOsPanel,
  OdinWindowOpenRequest,
} from './components/modules/OdinOsWebOsPanel';
import { OdinWindowState } from './components/modules/OdinWindowFrame';
import { VrAsiCoMirrorPanel } from './components/modules/VrAsiCoMirrorPanel';
import { buildAngelicaMarkdownReport } from './engine/modules/angelicaQuadralithModule';
import { computeCoreSyncQuantities } from './engine/modules/constants';
import {
  Eta7834ControllerMemory,
  evaluateEta7834Feedback,
  INITIAL_ETA7834_MEMORY,
} from './engine/modules/eta7834ClusterEngine';
import {
  decodeGolay,
  encodeGolay,
  flipBit24,
  injectRandomErrors24,
} from './engine/modules/golayModule';
import {
  CensorshipTestInput,
  DEFAULT_CENSORSHIP_INPUT,
} from './engine/modules/governanceGatesModule';
import { buildOdinKernelState } from './engine/modules/odinOsKernelModule';
import {
  APP_TAB_META,
  ChatInteractionMode,
  ChatScopeFilter,
  DEFAULT_ODIN_SKILLS,
  DEFAULT_SWARM_AGENTS,
  OdinSkill,
  SharedChatMessage,
  SwarmAgent,
  SwarmTopology,
} from './engine/modules/odinOsSkillsSwarmModule';
import {
  computeInvariants,
  createInitialNodes,
  DEFAULT_PARAMS,
  injectGlobalPhaseDrift,
  injectLocalPerturbation,
  lockSingleNodePhase,
  perturbSingleNode,
  PIPELINE_STAGES,
  resizeNodes,
  stepSimulation,
} from './engine/omegaEngine';
import {
  DerivedPhysicsState,
  derivePhysicsFromField,
} from './engine/physicsDerivations';
import {
  createInitialTasks,
  reprioritizeTasks,
  ReprioritizationEvent,
  SystemTask,
  TaskCategory,
} from './engine/taskScheduler';
import {
  applySavedSkills,
  applySavedSwarmAgents,
  clearPersistedWorkspace,
  DEFAULT_CLI_MACROS,
  DEFAULT_CUSTOM_FILES,
  loadPersistedWorkspace,
  savePersistedWorkspace,
} from './engine/workspacePersistence';
import {
  AgentToolAction,
  AppTabId,
  CanvasLayers,
  Eta7834FeedbackState,
  InvariantMetrics,
  OdinAppId,
  OdinCliMacro,
  OdinCustomFile,
  OscillatorNode,
  PipelineStageId,
  SimulationEvent,
  SimulationEventType,
  SimulationParams,
  TelemetrySample,
  TransparencyRecord,
} from './types/omega7834';

const MAX_HISTORY = 160;
const MAX_OPT_HISTORY = 180;

const PRIMARY_TABS: Array<{ id: AppTabId; label: string }> = [
  { id: 'simulering', label: 'Simulering' },
  { id: 'odinos', label: 'OdinOS' },
  { id: 'mobilnod', label: 'Mobilnod S20' },
  { id: 'odensvav', label: 'OdensVäv' },
  { id: '3d', label: '3D-Lab' },
  { id: 'gruppchatt', label: 'Gruppchatt' },
  { id: 'fysik', label: 'Fysik & Optimering' },
  { id: 'kamrar', label: '5 Kamrar' },
  { id: 'uppgifter', label: 'Uppgiftskö' },
];

function createInitialMessages(): SharedChatMessage[] {
  const now = new Date().toLocaleTimeString('sv-SE', { hour12: false });
  return [
    {
      id: 1,
      role: 'model',
      mode: 'chat',
      tabContext: 'simulering',
      text: 'Angelica synkad med Simulering. Η7834-återkoppling och dynamisk nodklustring övervakar fältet i realtid.',
      timestamp: now,
    },
    {
      id: 2,
      role: 'model',
      mode: 'chat',
      tabContext: 'odinos',
      text: 'Välkommen till OdinOS virtuellt skrivbord. Öppna moduler via skrivbordsikonerna till vänster eller välj Chat, Agent eller CLI ovan.',
      timestamp: now,
    },
    {
      id: 3,
      role: 'model',
      mode: 'chat',
      tabContext: 'fysik',
      text: 'Angelica synkad med Fysik & Optimering (Quadralith v1.1, Ω_Z, Dilaton-gravitation & Golay G24).',
      timestamp: now,
    },
    {
      id: 4,
      role: 'model',
      mode: 'chat',
      tabContext: 'kamrar',
      text: 'Angelica synkad med de 5 spektralkamrarna, 1024 Hz Orch-OR och kritikalitetskurvan S_soc.',
      timestamp: now,
    },
    {
      id: 5,
      role: 'model',
      mode: 'chat',
      tabContext: 'uppgifter',
      text: 'Angelica synkad med Uppgiftskö, TF 1766-portarna, RF 10:6/11:14 och Scale Lock 0–10.',
      timestamp: now,
    },
    {
      id: 6,
      role: 'model',
      mode: 'chat',
      tabContext: 'mobilnod',
      text: 'Mobilnod S20 (10.10.10.10:8080) ansluten. Bygg nästa mobila ring inifrån och ut med 3→6→9→12 eller inspektera Core Architecture L0–L3.',
      timestamp: now,
    },
  ];
}

function mergeOdinWindows(
  saved?: Record<OdinAppId, OdinWindowState>
): Record<OdinAppId, OdinWindowState> {
  const defaults = createDefaultOdinWindows();
  if (!saved || typeof saved !== 'object') return defaults;
  const merged = { ...defaults };
  (Object.keys(defaults) as OdinAppId[]).forEach((id) => {
    const s = saved[id];
    if (s && typeof s === 'object') {
      merged[id] = {
        ...defaults[id],
        isOpen: Boolean(s.isOpen),
        isMinimized: Boolean(s.isMinimized),
        isMaximized: Boolean(s.isMaximized),
        x: typeof s.x === 'number' && Number.isFinite(s.x) ? s.x : defaults[id].x,
        y: typeof s.y === 'number' && Number.isFinite(s.y) ? s.y : defaults[id].y,
        width:
          typeof s.width === 'number' && Number.isFinite(s.width)
            ? Math.max(defaults[id].minWidth, s.width)
            : defaults[id].width,
        height:
          typeof s.height === 'number' && Number.isFinite(s.height)
            ? Math.max(defaults[id].minHeight, s.height)
            : defaults[id].height,
        zIndex:
          typeof s.zIndex === 'number' && Number.isFinite(s.zIndex)
            ? s.zIndex
            : defaults[id].zIndex,
      };
    }
  });
  return merged;
}

export default function App() {
  const savedSnapshotRef = useRef(loadPersistedWorkspace());
  const saved = savedSnapshotRef.current;

  const initialParams: SimulationParams = {
    ...DEFAULT_PARAMS,
    ...(saved?.params ?? {}),
  };

  const [activeTab, setActiveTab] = useState<AppTabId>(() => {
    if (typeof window !== 'undefined') {
      const sp = new URLSearchParams(window.location.search);
      const t = sp.get('tab') as AppTabId | null;
      if (t && PRIMARY_TABS.some((p) => p.id === t)) return t;
      if (sp.get('mobile') === '1' || sp.get('app') || sp.get('shell') === 'omarchy') return 'odinos';
    }
    return saved?.activeTab ?? 'simulering';
  });
  const shellOmarchy =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('shell') === 'omarchy';
  const liveTelemetry = useOdinosLiveTelemetry();
  const [params, setParams] = useState<SimulationParams>(initialParams);
  const [running, setRunning] = useState<boolean>(true);
  const [stage, setStage] = useState<PipelineStageId>('coherent');
  const [stageElapsed, setStageElapsed] = useState<number>(0);
  const [timeSec, setTimeSec] = useState<number>(0);
  const [omegaBD, setOmegaBD] = useState<number>(45000);
  const [chameleonIndexN, setChameleonIndexN] = useState<number>(2);
  const [golayErrorMask, setGolayErrorMask] = useState<number>(0);
  const [censorshipInput, setCensorshipInput] =
    useState<CensorshipTestInput>(DEFAULT_CENSORSHIP_INPUT);

  // Shared continuous Angelica AI chat, Skills, Swarm & OdinOS Virtual Desktop state
  const [chatMessages, setChatMessages] = useState<SharedChatMessage[]>(() =>
    Array.isArray(saved?.chatMessages) && saved.chatMessages.length > 0
      ? saved.chatMessages
      : createInitialMessages()
  );
  const [chatScopeFilter, setChatScopeFilter] = useState<ChatScopeFilter>(
    saved?.chatScopeFilter ?? 'active'
  );
  const [chatMode, setChatMode] = useState<ChatInteractionMode>(saved?.chatMode ?? 'chat');
  const [skills, setSkills] = useState<OdinSkill[]>(() =>
    applySavedSkills(DEFAULT_ODIN_SKILLS, saved?.enabledSkillIds)
  );
  const [swarmAgents, setSwarmAgents] = useState<SwarmAgent[]>(() =>
    applySavedSwarmAgents(DEFAULT_SWARM_AGENTS, saved?.enabledSwarmIds)
  );
  const [swarmTopology, setSwarmTopology] = useState<SwarmTopology>(
    saved?.swarmTopology ?? 'hierarchical'
  );
  const [externalTrigger, setExternalTrigger] = useState<ChatDispatchRequest | null>(null);

  // Persisted OdinOS desktop layout, editable .dna_minne files & Odysseus CLI macros
  const [customFiles, setCustomFiles] = useState<Record<string, OdinCustomFile>>(() =>
    saved?.customFiles && Object.keys(saved.customFiles).length > 0
      ? saved.customFiles
      : DEFAULT_CUSTOM_FILES
  );
  const [cliMacros, setCliMacros] = useState<OdinCliMacro[]>(() =>
    Array.isArray(saved?.cliMacros) && saved.cliMacros.length > 0
      ? saved.cliMacros
      : DEFAULT_CLI_MACROS
  );
  const [odinWindows, setOdinWindows] = useState<Record<OdinAppId, OdinWindowState>>(() =>
    mergeOdinWindows(saved?.odinWindows)
  );
  const [wallpaperMode, setWallpaperMode] = useState<'discreet' | 'full'>(
    saved?.wallpaperMode === 'full' ? 'full' : 'discreet'
  );
  const [windowOpenRequest, setWindowOpenRequest] = useState<OdinWindowOpenRequest | null>(
    null
  );
  const [cliMacroRequest, setCliMacroRequest] = useState<OdinCliMacroRequest | null>(null);

  const initialNodes = createInitialNodes(initialParams.nodeCount);
  const initialMetrics = computeInvariants(
    initialNodes,
    0,
    initialParams.carrierFreqHz,
    'coherent'
  );
  const initialEtaEval = evaluateEta7834Feedback(
    initialNodes,
    initialMetrics,
    initialParams,
    'coherent',
    0,
    0.016,
    INITIAL_ETA7834_MEMORY
  );
  const initialPhysics = derivePhysicsFromField(
    initialNodes,
    initialMetrics,
    initialParams.carrierFreqHz,
    'coherent',
    0,
    0.016,
    0,
    0,
    45000,
    2,
    0,
    DEFAULT_CENSORSHIP_INPUT
  );

  const [nodes, setNodes] = useState<OscillatorNode[]>(initialNodes);
  const [metrics, setMetrics] = useState<InvariantMetrics>(initialMetrics);
  const [eta7834, setEta7834] = useState<Eta7834FeedbackState>(initialEtaEval.state);
  const [physics, setPhysics] = useState<DerivedPhysicsState>(initialPhysics);
  const [history, setHistory] = useState<TelemetrySample[]>([]);
  const [optHistory, setOptHistory] = useState<OptimizationPoint[]>([]);
  const [records, setRecords] = useState<TransparencyRecord[]>([]);
  const [tasks, setTasks] = useState<SystemTask[]>(() =>
    Array.isArray(saved?.tasks) && saved.tasks.length > 0 ? saved.tasks : createInitialTasks()
  );
  const [reprioEvents, setReprioEvents] = useState<ReprioritizationEvent[]>([]);
  const [simEvents, setSimEvents] = useState<SimulationEvent[]>([]);
  const [layers, setLayers] = useState<CanvasLayers>(() => ({
    showVectorField: false,
    showCarrierWave: true,
    showPhaseLinks: true,
    showPhaseVectorOverlay: true,
    showHeatmapLayer: true,
    showClusterOverlay: true,
    ...(saved?.layers ?? {}),
  }));

  // Mutable simulation refs for smooth 60fps animation without stale closures
  const nodesRef = useRef<OscillatorNode[]>(initialNodes);
  const paramsRef = useRef<SimulationParams>(params);
  const stageRef = useRef<PipelineStageId>(stage);
  const stageElapsedRef = useRef<number>(0);
  const timeRef = useRef<number>(0);
  const etaMemoryRef = useRef<Eta7834ControllerMemory>(INITIAL_ETA7834_MEMORY);
  const bkmIntegralRef = useRef<number>(0);
  const actionSRef = useRef<number>(0);
  const tasksRef = useRef<SystemTask[]>(tasks);
  const reprioIdRef = useRef<number>(0);
  const simEventIdRef = useRef<number>(0);
  const prevEntropyRef = useRef<number>(initialPhysics.causalEntropyNats);
  const lastEntropySpikeTimeRef = useRef<number>(-10);
  const lastPerturbLogTimeRef = useRef<number>(-10);
  const cycleMinRRef = useRef<number>(1.0);
  const cycleStartTimeRef = useRef<number | null>(null);
  const cycleCounterRef = useRef<number>(0);
  const sampleAccumulatorRef = useRef<number>(0);
  const taskAccumulatorRef = useRef<number>(0);
  const dilatonParamsRef = useRef<{
    omegaBD: number;
    chameleonIndexN: number;
    golayErrorMask: number;
  }>({
    omegaBD,
    chameleonIndexN,
    golayErrorMask,
  });
  const censorshipInputRef = useRef<CensorshipTestInput>(censorshipInput);

  paramsRef.current = params;
  dilatonParamsRef.current = { omegaBD, chameleonIndexN, golayErrorMask };
  censorshipInputRef.current = censorshipInput;

  const pushSimEvent = useCallback(
    (
      type: SimulationEventType,
      title: string,
      detail: string,
      severity: SimulationEvent['severity'],
      simTimeSec: number,
      coherenceR: number,
      entropyNats: number
    ) => {
      simEventIdRef.current += 1;
      const ev: SimulationEvent = {
        id: simEventIdRef.current,
        timestamp: new Date().toLocaleTimeString('sv-SE', { hour12: false }),
        simTimeSec,
        type,
        title,
        detail,
        severity,
        coherenceR,
        entropyNats,
      };
      setSimEvents((prev) => [ev, ...prev].slice(0, 60));
    },
    []
  );

  const runTaskSchedulerTick = useCallback(
    (
      nextMetrics: InvariantMetrics,
      nextPhysics: DerivedPhysicsState,
      nextStage: PipelineStageId,
      dt: number
    ) => {
      const schedResult = reprioritizeTasks(
        tasksRef.current,
        nextMetrics,
        nextPhysics,
        nextStage,
        dt
      );
      tasksRef.current = schedResult.tasks;
      setTasks(schedResult.tasks);

      if (schedResult.topChanged) {
        const topTask =
          schedResult.tasks.find((t) => t.status !== 'Slutförd') ?? schedResult.tasks[0];
        reprioIdRef.current += 1;
        const ev: ReprioritizationEvent = {
          id: reprioIdRef.current,
          timestamp: new Date().toLocaleTimeString('sv-SE', { hour12: false }),
          topTaskTitle: topTask.title,
          reason: schedResult.topReason,
          score: topTask.priorityScore,
          organizationIndex: nextPhysics.organizationIndex,
        };
        setReprioEvents((prev) => [ev, ...prev].slice(0, 20));
      }
    },
    []
  );

  const commitFrame = useCallback(
    (dt: number) => {
      const currentParams = paramsRef.current;
      const prevStage = stageRef.current;
      const nextTime = timeRef.current + dt;
      timeRef.current = nextTime;

      const result = stepSimulation(
        nodesRef.current,
        currentParams,
        prevStage,
        stageElapsedRef.current,
        nextTime,
        dt,
        etaMemoryRef.current
      );

      nodesRef.current = result.nodes;
      stageRef.current = result.nextStage;
      stageElapsedRef.current = result.stageElapsed;
      etaMemoryRef.current = result.eta7834Memory;

      if (prevStage === 'coherent' && result.nextStage !== 'coherent') {
        cycleStartTimeRef.current = nextTime;
        cycleMinRRef.current = result.metrics.orderParameterR;
      } else if (result.nextStage !== 'coherent') {
        cycleMinRRef.current = Math.min(cycleMinRRef.current, result.metrics.orderParameterR);
      }

      if (result.cycleCompleted) {
        cycleCounterRef.current += 1;
        const startT = cycleStartTimeRef.current ?? nextTime - 4;
        const newRec: TransparencyRecord = {
          cycleId: cycleCounterRef.current,
          timestamp: new Date().toLocaleTimeString('sv-SE', { hour12: false }),
          triggerReason: 'r(t) < r_min',
          durationSec: Math.max(0.5, nextTime - startT),
          minCoherenceR: cycleMinRRef.current,
          restoredCoherenceR: result.metrics.orderParameterR,
          invariantResidualK: result.metrics.invariantResidualK,
          carrierFreqHz: currentParams.carrierFreqHz,
          status: 'Verifierad',
        };
        setRecords((prev) => [newRec, ...prev].slice(0, 30));
        cycleStartTimeRef.current = null;
        cycleMinRRef.current = 1.0;
      }

      const liveInfo12 =
        ((Math.round(result.metrics.orderParameterR * 255) & 0xff) << 4) |
        (Math.round(currentParams.carrierFreqHz) & 0xf);
      const liveReceived24 =
        (encodeGolay(liveInfo12) ^ dilatonParamsRef.current.golayErrorMask) >>> 0;
      const liveGolayDist = decodeGolay(liveReceived24).distance;

      const nextPhysics = derivePhysicsFromField(
        result.nodes,
        result.metrics,
        currentParams.carrierFreqHz,
        result.nextStage,
        bkmIntegralRef.current,
        dt,
        actionSRef.current,
        cycleCounterRef.current,
        dilatonParamsRef.current.omegaBD,
        dilatonParamsRef.current.chameleonIndexN,
        liveGolayDist,
        censorshipInputRef.current
      );
      bkmIntegralRef.current = nextPhysics.bkmIntegral;
      actionSRef.current = nextPhysics.orchOrEvolution.actionIntegralS;

      setNodes(result.nodes);
      setMetrics(result.metrics);
      setEta7834(result.eta7834State);
      setPhysics(nextPhysics);
      setStage(result.nextStage);
      setStageElapsed(result.stageElapsed);
      setTimeSec(nextTime);

      if (result.topologyChanged) {
        pushSimEvent(
          'topology_recluster',
          `Η7834 omstrukturerade → ${result.eta7834State.topologyLabel}`,
          `${result.eta7834State.lastRestructureReason} · u_η=${result.eta7834State.controlOutputU.toFixed(2)}`,
          result.eta7834State.topologyMode === 'quad_mesh'
            ? 'warning'
            : result.eta7834State.topologyMode === 'ring_coherent'
              ? 'resolved'
              : 'info',
          nextTime,
          result.metrics.orderParameterR,
          nextPhysics.causalEntropyNats
        );
      }

      if (result.cycleCompleted) {
        pushSimEvent(
          'recovery_complete',
          `Återställningscykel #${cycleCounterRef.current} slutförd`,
          `r_min=${cycleMinRRef.current === 1.0 ? result.metrics.orderParameterR.toFixed(2) : cycleMinRRef.current.toFixed(2)} → r=${result.metrics.orderParameterR.toFixed(2)} · TF1766 verifierad`,
          'resolved',
          nextTime,
          result.metrics.orderParameterR,
          nextPhysics.causalEntropyNats
        );
      } else if (result.nextStage !== prevStage) {
        const prevSpec = PIPELINE_STAGES.find((s) => s.id === prevStage);
        const nextSpec = PIPELINE_STAGES.find((s) => s.id === result.nextStage);
        if (result.nextStage === 'drift_detected') {
          pushSimEvent(
            'drift_occurrence',
            'Automatisk fältdrift detekterad',
            `${prevSpec?.primaryLabel ?? prevStage} → ${nextSpec?.primaryLabel ?? result.nextStage} (r=${result.metrics.orderParameterR.toFixed(2)})`,
            'warning',
            nextTime,
            result.metrics.orderParameterR,
            nextPhysics.causalEntropyNats
          );
        } else {
          pushSimEvent(
            'phase_transition',
            `Fasövergång: ${nextSpec?.primaryLabel ?? result.nextStage}`,
            `${prevSpec?.subsystem ?? prevStage} → ${nextSpec?.subsystem ?? result.nextStage}`,
            result.nextStage === 'coherent' ? 'resolved' : 'info',
            nextTime,
            result.metrics.orderParameterR,
            nextPhysics.causalEntropyNats
          );
        }
      }

      const prevEntropy = prevEntropyRef.current;
      const prevEntropyNorm = prevEntropy / Math.max(0.001, nextPhysics.maxEntropyNats);
      const currEntropyNorm =
        nextPhysics.causalEntropyNats / Math.max(0.001, nextPhysics.maxEntropyNats);
      const entropyJump = nextPhysics.causalEntropyNats - prevEntropy;
      if (
        (entropyJump > 0.25 || (currEntropyNorm > 0.72 && prevEntropyNorm <= 0.72)) &&
        nextTime - lastEntropySpikeTimeRef.current >= 1.5
      ) {
        lastEntropySpikeTimeRef.current = nextTime;
        pushSimEvent(
          'entropy_spike',
          currEntropyNorm > 0.85 ? 'Kritisk kausal entropitopp' : 'Betydande entropiökning',
          `ΔS=${entropyJump >= 0 ? '+' : ''}${entropyJump.toFixed(2)} nats (${(currEntropyNorm * 100).toFixed(0)}% max)`,
          currEntropyNorm > 0.85 ? 'critical' : 'warning',
          nextTime,
          result.metrics.orderParameterR,
          nextPhysics.causalEntropyNats
        );
      }
      prevEntropyRef.current = nextPhysics.causalEntropyNats;

      sampleAccumulatorRef.current += dt;
      if (sampleAccumulatorRef.current >= 0.06) {
        sampleAccumulatorRef.current = 0;
        const enrichedSample: TelemetrySample = {
          ...result.sample,
          causalEntropyNorm: Math.min(
            1,
            nextPhysics.causalEntropyNats / nextPhysics.maxEntropyNats
          ),
          causalEntropyNats: nextPhysics.causalEntropyNats,
          carrierFreqHz: currentParams.carrierFreqHz,
          meanFreqHz: nextPhysics.meanFreqHz,
        };
        setHistory((prev) => {
          const next = [...prev, enrichedSample];
          return next.length > MAX_HISTORY ? next.slice(next.length - MAX_HISTORY) : next;
        });

        const optPt: OptimizationPoint = {
          timeSec: nextTime,
          organizationIndex: nextPhysics.organizationIndex,
          causalEntropyNorm: Math.min(
            1,
            nextPhysics.causalEntropyNats / nextPhysics.maxEntropyNats
          ),
          enstrophyNorm: Math.min(1, nextPhysics.enstrophyE * 0.5),
          stage: result.nextStage,
        };
        setOptHistory((prev) => {
          const next = [...prev, optPt];
          return next.length > MAX_OPT_HISTORY ? next.slice(next.length - MAX_OPT_HISTORY) : next;
        });
      }

      taskAccumulatorRef.current += dt;
      if (taskAccumulatorRef.current >= 0.2) {
        const schedDt = taskAccumulatorRef.current;
        taskAccumulatorRef.current = 0;
        runTaskSchedulerTick(result.metrics, nextPhysics, result.nextStage, schedDt);
      }
    },
    [pushSimEvent, runTaskSchedulerTick]
  );

  useEffect(() => {
    if (!running) return;
    let frameId = 0;
    let lastTimestamp = performance.now();

    const loop = (now: number) => {
      const rawDt = (now - lastTimestamp) / 1000;
      lastTimestamp = now;
      const dt = Math.min(0.04, Math.max(0.005, rawDt));
      commitFrame(dt);
      frameId = requestAnimationFrame(loop);
    };

    frameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameId);
  }, [running, commitFrame]);

  const handleChangeParams = (patch: Partial<SimulationParams>) => {
    setParams((prev) => {
      const updated = { ...prev, ...patch };
      if (patch.nodeCount !== undefined && patch.nodeCount !== prev.nodeCount) {
        const resized = resizeNodes(nodesRef.current, patch.nodeCount);
        nodesRef.current = resized;
        setNodes(resized);
      }
      return updated;
    });
  };

  const handlePerturbAt = (normX: number, normY: number) => {
    const perturbed = injectLocalPerturbation(nodesRef.current, normX, normY, 1.0);
    nodesRef.current = perturbed;
    setNodes(perturbed);
    const m = computeInvariants(
      perturbed,
      timeRef.current,
      paramsRef.current.carrierFreqHz,
      stageRef.current
    );
    const p = derivePhysicsFromField(
      perturbed,
      m,
      paramsRef.current.carrierFreqHz,
      stageRef.current,
      bkmIntegralRef.current,
      0.016,
      actionSRef.current,
      cycleCounterRef.current,
      dilatonParamsRef.current.omegaBD,
      dilatonParamsRef.current.chameleonIndexN,
      0,
      censorshipInputRef.current
    );
    setMetrics(m);
    setPhysics(p);
    if (timeRef.current - lastPerturbLogTimeRef.current >= 1.0) {
      lastPerturbLogTimeRef.current = timeRef.current;
      pushSimEvent(
        'drift_occurrence',
        'Lokal fältstörning injicerad',
        `Fältexcitation vid (${normX.toFixed(2)}, ${normY.toFixed(2)}) · r=${m.orderParameterR.toFixed(2)}`,
        'warning',
        timeRef.current,
        m.orderParameterR,
        p.causalEntropyNats
      );
    }
    prevEntropyRef.current = p.causalEntropyNats;
    runTaskSchedulerTick(m, p, stageRef.current, 0.05);
  };

  const handleLockNodePhase = (nodeId: number) => {
    const updated = lockSingleNodePhase(nodesRef.current, nodeId, metrics.meanPhasePsi);
    nodesRef.current = updated;
    setNodes(updated);
    const m = computeInvariants(
      updated,
      timeRef.current,
      paramsRef.current.carrierFreqHz,
      stageRef.current
    );
    setMetrics(m);
    pushSimEvent(
      'recovery_complete',
      `Nod #${nodeId} faslåst till Ψ̄`,
      `Manuell faslåsning i nodinspektören · r=${m.orderParameterR.toFixed(2)}`,
      'resolved',
      timeRef.current,
      m.orderParameterR,
      physics.causalEntropyNats
    );
  };

  const handlePerturbNode = (nodeId: number) => {
    const updated = perturbSingleNode(nodesRef.current, nodeId);
    nodesRef.current = updated;
    setNodes(updated);
    const m = computeInvariants(
      updated,
      timeRef.current,
      paramsRef.current.carrierFreqHz,
      stageRef.current
    );
    setMetrics(m);
    pushSimEvent(
      'drift_occurrence',
      `Nod #${nodeId} lokalt störd`,
      `Manuell nodexcitation i inspektören · r=${m.orderParameterR.toFixed(2)}`,
      'warning',
      timeRef.current,
      m.orderParameterR,
      physics.causalEntropyNats
    );
  };

  const handleInjectGlobalDrift = () => {
    const drifted = injectGlobalPhaseDrift(nodesRef.current);
    nodesRef.current = drifted;
    setNodes(drifted);
    stageRef.current = 'drift_detected';
    stageElapsedRef.current = 0;
    cycleStartTimeRef.current = timeRef.current;
    const m = computeInvariants(
      drifted,
      timeRef.current,
      paramsRef.current.carrierFreqHz,
      'drift_detected'
    );
    const p = derivePhysicsFromField(
      drifted,
      m,
      paramsRef.current.carrierFreqHz,
      'drift_detected',
      bkmIntegralRef.current,
      0.016,
      actionSRef.current,
      cycleCounterRef.current,
      dilatonParamsRef.current.omegaBD,
      dilatonParamsRef.current.chameleonIndexN,
      0,
      censorshipInputRef.current
    );
    cycleMinRRef.current = m.orderParameterR;
    setStage('drift_detected');
    setStageElapsed(0);
    setMetrics(m);
    setPhysics(p);
    prevEntropyRef.current = p.causalEntropyNats;
    pushSimEvent(
      'drift_occurrence',
      'Global fasdrift injicerad',
      `Manuell divergens utlöst · r=${m.orderParameterR.toFixed(2)} · S=${p.causalEntropyNats.toFixed(2)}`,
      'critical',
      timeRef.current,
      m.orderParameterR,
      p.causalEntropyNats
    );
    runTaskSchedulerTick(m, p, 'drift_detected', 0.05);
  };

  const handleForceStage = (stageId: PipelineStageId) => {
    const prevStage = stageRef.current;
    stageRef.current = stageId;
    stageElapsedRef.current = 0;
    if (stageId !== 'coherent' && cycleStartTimeRef.current === null) {
      cycleStartTimeRef.current = timeRef.current;
      cycleMinRRef.current = metrics.orderParameterR;
    }
    setStage(stageId);
    setStageElapsed(0);
    if (prevStage !== stageId) {
      const nextSpec = PIPELINE_STAGES.find((s) => s.id === stageId);
      const prevSpec = PIPELINE_STAGES.find((s) => s.id === prevStage);
      pushSimEvent(
        'phase_transition',
        `Manuellt fasval: ${nextSpec?.primaryLabel ?? stageId}`,
        `${prevSpec?.subsystem ?? prevStage} → ${nextSpec?.subsystem ?? stageId}`,
        stageId === 'drift_detected' ? 'warning' : stageId === 'coherent' ? 'resolved' : 'info',
        timeRef.current,
        metrics.orderParameterR,
        physics.causalEntropyNats
      );
    }
    runTaskSchedulerTick(metrics, physics, stageId, 0.05);
  };

  const handleAdvanceStep = () => {
    const idx = PIPELINE_STAGES.findIndex((s) => s.id === stageRef.current);
    const nextIdx = (idx + 1) % PIPELINE_STAGES.length;
    handleForceStage(PIPELINE_STAGES[nextIdx].id);
  };

  const handleReset = () => {
    const fresh = createInitialNodes(paramsRef.current.nodeCount);
    nodesRef.current = fresh;
    stageRef.current = 'coherent';
    stageElapsedRef.current = 0;
    timeRef.current = 0;
    etaMemoryRef.current = INITIAL_ETA7834_MEMORY;
    bkmIntegralRef.current = 0;
    actionSRef.current = 0;
    cycleStartTimeRef.current = null;
    cycleMinRRef.current = 1.0;
    cycleCounterRef.current = 0;
    const m = computeInvariants(fresh, 0, paramsRef.current.carrierFreqHz, 'coherent');
    const etaFresh = evaluateEta7834Feedback(
      fresh,
      m,
      paramsRef.current,
      'coherent',
      0,
      0.016,
      INITIAL_ETA7834_MEMORY
    );
    const p = derivePhysicsFromField(
      fresh,
      m,
      paramsRef.current.carrierFreqHz,
      'coherent',
      0,
      0.016,
      0,
      0,
      dilatonParamsRef.current.omegaBD,
      dilatonParamsRef.current.chameleonIndexN,
      0,
      censorshipInputRef.current
    );
    prevEntropyRef.current = p.causalEntropyNats;
    lastEntropySpikeTimeRef.current = -10;
    lastPerturbLogTimeRef.current = -10;
    setNodes(fresh);
    setStage('coherent');
    setStageElapsed(0);
    setTimeSec(0);
    setHistory([]);
    setOptHistory([]);
    setRecords([]);
    setSimEvents([]);
    setMetrics(m);
    setEta7834(etaFresh.state);
    setPhysics(p);
  };

  const handleAddTask = (title: string, category: TaskCategory, baseUrgency: number) => {
    const nextNum = tasksRef.current.length + 1;
    const weightsByCategory: Record<
      TaskCategory,
      { entropy: number; curvature: number; enstrophy: number; stages: PipelineStageId[] }
    > = {
      Faskontroll: {
        entropy: 0.85,
        curvature: 0.35,
        enstrophy: 0.3,
        stages: ['lock_carrier', 'coherent'],
      },
      Invarians: {
        entropy: 0.35,
        curvature: 0.95,
        enstrophy: 0.3,
        stages: ['check_invariants', 'return_0d'],
      },
      Entropireduktion: {
        entropy: 0.8,
        curvature: 0.45,
        enstrophy: 0.9,
        stages: ['drift_detected', 'execute_fallback', 'return_0d'],
      },
      'TF1766-revision': {
        entropy: 0.3,
        curvature: 0.35,
        enstrophy: 0.2,
        stages: ['clean_expose', 'coherent'],
      },
    };
    const w = weightsByCategory[category];
    const newTask: SystemTask = {
      id: `TSK-${String(nextNum).padStart(2, '0')}`,
      title,
      category,
      baseUrgency,
      entropyWeight: w.entropy,
      curvatureWeight: w.curvature,
      enstrophyWeight: w.enstrophy,
      preferredStages: w.stages,
      priorityScore: baseUrgency * 100,
      previousRank: nextNum,
      currentRank: nextNum,
      rankDelta: 0,
      rationale: 'Nyligen inlagd · inväntar viktning',
      progress: 0,
      status: 'Väntande',
    };
    tasksRef.current = [...tasksRef.current, newTask];
    runTaskSchedulerTick(metrics, physics, stage, 0.01);
  };

  const handleResetTasks = () => {
    tasksRef.current = createInitialTasks();
    setReprioEvents([]);
    runTaskSchedulerTick(metrics, physics, stage, 0.01);
  };

  const handleToggleSkill = (skillId: string) => {
    setSkills((prev) =>
      prev.map((s) => (s.id === skillId ? { ...s, enabled: !s.enabled } : s))
    );
  };

  const handleRunSkill = (skill: OdinSkill) => {
    if (!skill.enabled) {
      setSkills((prev) =>
        prev.map((s) => (s.id === skill.id ? { ...s, enabled: true } : s))
      );
    }
    if (skill.action === 'heal') handleForceStage('return_0d');
    if (skill.action === 'drift') handleInjectGlobalDrift();
    if (skill.action === 'reprioritize') runTaskSchedulerTick(metrics, physics, stage, 0.05);

    setChatMode('agent');
    setExternalTrigger({
      id: Date.now(),
      mode: 'agent',
      tabContext: activeTab,
      prompt: `[Skill ${skill.command}] ${skill.promptTemplate}`,
    });
  };

  const handleToggleSwarmAgent = (agentId: string) => {
    setSwarmAgents((prev) =>
      prev.map((a) => (a.id === agentId ? { ...a, enabled: !a.enabled } : a))
    );
  };

  const handleRunSwarmSync = () => {
    const activeNames = swarmAgents
      .filter((a) => a.enabled)
      .map((a) => `${a.name} (${a.verifierRole})`)
      .join(', ');
    setChatMode('agent');
    setExternalTrigger({
      id: Date.now(),
      mode: 'agent',
      tabContext: activeTab,
      prompt: `Kör koordinerad Swarm-synk med topologi "${swarmTopology}" och aktiva agenter: ${activeNames}. Sammanfatta fältstabilitet, Η7834-klustring, Ω_Z, TF1766-portar och rekommenderad åtgärd.`,
    });
  };

  const handleSaveVfsFile = useCallback(
    (path: string, content: string, description?: string) => {
      const normalized = path.trim().startsWith('/')
        ? path.trim()
        : `/dna_minne/${path.trim()}`;
      const now = new Date().toLocaleTimeString('sv-SE', { hour12: false });
      setCustomFiles((prev) => {
        const existing = prev[normalized];
        return {
          ...prev,
          [normalized]: {
            path: normalized,
            description:
              description ||
              existing?.description ||
              'Lokal fil i OdinOS .dna_minne',
            content,
            updatedAt: now,
            isUserCreated: existing ? existing.isUserCreated : true,
          },
        };
      });
    },
    []
  );

  const handleDeleteVfsFile = useCallback((path: string) => {
    setCustomFiles((prev) => {
      const next = { ...prev };
      delete next[path];
      return next;
    });
  }, []);

  const handleAddCliMacro = useCallback(
    (name: string, description: string, commands: string[]) => {
      const newMacro: OdinCliMacro = {
        id: `user-macro-${Date.now()}`,
        name,
        description,
        commands,
      };
      setCliMacros((prev) => [...prev, newMacro]);
    },
    []
  );

  const handleDeleteCliMacro = useCallback((macroId: string) => {
    setCliMacros((prev) => prev.filter((m) => m.id !== macroId));
  }, []);

  const handleResetWorkspaceStorage = useCallback(() => {
    clearPersistedWorkspace();
    setParams(DEFAULT_PARAMS);
    setLayers({
      showVectorField: false,
      showCarrierWave: true,
      showPhaseLinks: true,
      showPhaseVectorOverlay: true,
      showHeatmapLayer: true,
      showClusterOverlay: true,
    });
    setChatMessages(createInitialMessages());
    setChatMode('chat');
    setChatScopeFilter('active');
    setSkills(DEFAULT_ODIN_SKILLS);
    setSwarmAgents(DEFAULT_SWARM_AGENTS);
    setSwarmTopology('hierarchical');
    tasksRef.current = createInitialTasks();
    setTasks(tasksRef.current);
    setCustomFiles(DEFAULT_CUSTOM_FILES);
    setCliMacros(DEFAULT_CLI_MACROS);
    setOdinWindows(createDefaultOdinWindows());
    setWallpaperMode('discreet');
  }, []);

  const handleExportTF1766 = useCallback(() => {
    const payload = {
      protocol: 'TF1766',
      exportedAt: new Date().toISOString(),
      activeTab,
      activeStage: stage,
      simulationTimeSec: Number(timeSec.toFixed(2)),
      parameters: params,
      invariants: metrics,
      eta7834Feedback: eta7834,
      derivedPhysics: physics,
      prioritizedTasks: tasks,
      recoveryCycles: records,
      simulationEvents: simEvents,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tf1766-omega7834-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }, [activeTab, eta7834, metrics, params, physics, records, simEvents, stage, tasks, timeSec]);

  const handleExportPhysicsMarkdown = useCallback(() => {
    const syncQ = computeCoreSyncQuantities(params.carrierFreqHz);
    const coreTable = [
      `## Core Constants & Sync Quantities (f = ${syncQ.frequencyHz.toFixed(3)} Hz)`,
      `| Quantity | Relation | Value (SI) |`,
      `| --- | --- | --- |`,
      `| Planck constant (h) | Exact SI | ${syncQ.h.toExponential(8)} J·s |`,
      `| Speed of light squared (c²) | c² | ${syncQ.cSquared.toExponential(8)} m²/s² |`,
      `| Frequency (f) | Sync carrier | ${syncQ.frequencyHz.toFixed(3)} Hz |`,
      `| Period (T) | 1/f | ${syncQ.periodSec.toFixed(4)} s (${syncQ.periodMs.toFixed(2)} ms) |`,
      `| Angular frequency (ω) | 2πf | ${syncQ.angularFreqRadPerSec.toFixed(4)} rad/s |`,
      `| Quantum energy (E) | hf | ${syncQ.quantumEnergyJ.toExponential(4)} J |`,
      `| Mass-equivalent (m_eq) | hf/c² | ${syncQ.massEquivalentKg.toExponential(4)} kg |`,
      `| Vacuum wavelength (λ) | c/f | ${syncQ.vacuumWavelengthM.toExponential(4)} m (${syncQ.vacuumWavelengthKm.toFixed(1)} km) |`,
      '',
      `## Η7834 Dynamisk Nodklustring`,
      `- **Topologi:** ${eta7834.topologyLabel} (k=${eta7834.targetClusterCount}, manuellt läge=${params.forcedTopologyMode})`,
      `- **Styrutsignal u_η:** ${eta7834.controlOutputU.toFixed(3)} | **K_eff:** ${eta7834.effectiveCouplingK.toFixed(2)} rad/s`,
      `- **Koherens r(t):** ${(metrics.orderParameterR * 100).toFixed(2)}% | **Organisation 𝒪(t):** ${(physics.organizationIndex * 100).toFixed(2)}%`,
      '',
    ].join('\n');

    const fullMd = `${coreTable}\n${buildAngelicaMarkdownReport(physics.angelicaQuadralith)}`;
    const blob = new Blob([fullMd], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `omega7834-physics-report-${Date.now()}.md`;
    link.click();
    URL.revokeObjectURL(url);
  }, [eta7834, metrics.orderParameterR, params.carrierFreqHz, params.forcedTopologyMode, physics]);

  const handleExecuteAgentTools = useCallback(
    (actions: AgentToolAction[]): string[] => {
      const results: string[] = [];
      const baseId = Date.now();

      actions.forEach((act, idx) => {
        switch (act.type) {
          case 'set_params': {
            if (act.paramsPatch && Object.keys(act.paramsPatch).length > 0) {
              handleChangeParams(act.paramsPatch);
              const summary = Object.entries(act.paramsPatch)
                .map(([k, v]) => `${k}=${String(v)}`)
                .join(', ');
              results.push(`Parametrar uppdaterade (${summary})`);
            }
            break;
          }
          case 'set_topology': {
            if (act.topologyMode) {
              handleChangeParams({
                forcedTopologyMode: act.topologyMode,
                eta7834Enabled: true,
              });
              pushSimEvent(
                'topology_recluster',
                `Angelica Agent → Topologi: ${act.topologyMode}`,
                `Topologiläge satt via Agent Mode`,
                'info',
                timeRef.current,
                metrics.orderParameterR,
                physics.causalEntropyNats
              );
              results.push(`Η7834-topologi satt till ${act.topologyMode}`);
            }
            break;
          }
          case 'open_window': {
            if (act.windowId) {
              setActiveTab('odinos');
              setWindowOpenRequest({ id: baseId + idx, windowId: act.windowId });
              results.push(`Öppnade OdinOS-fönster: ${act.windowId}`);
            }
            break;
          }
          case 'switch_tab': {
            if (act.tabId) {
              setActiveTab(act.tabId);
              results.push(`Växlade flik till ${APP_TAB_META[act.tabId].label}`);
            }
            break;
          }
          case 'write_file': {
            if (act.filePath && act.fileContent !== undefined) {
              handleSaveVfsFile(
                act.filePath,
                act.fileContent,
                act.fileDescription || 'Skapad av Angelica Agent Mode'
              );
              results.push(`Sparade filen ${act.filePath} i .dna_minne`);
            }
            break;
          }
          case 'run_cli_macro': {
            if (act.commands && act.commands.length > 0) {
              setActiveTab('odinos');
              setCliMacroRequest({
                id: baseId + idx,
                label: act.label || 'Angelica Agent-makro',
                commands: act.commands,
              });
              results.push(`Körde CLI-makro: ${act.commands.join(' ; ')}`);
            }
            break;
          }
          case 'export_report': {
            if (act.reportFormat === 'physics_md') {
              handleExportPhysicsMarkdown();
              results.push('Exporterade Fysik & SI Markdown-rapport (.md)');
            } else {
              handleExportTF1766();
              results.push('Exporterade TF 1766 JSON-rapport (.json)');
            }
            break;
          }
        }
      });

      return results;
    },
    [
      handleExportPhysicsMarkdown,
      handleExportTF1766,
      handleSaveVfsFile,
      metrics.orderParameterR,
      physics.causalEntropyNats,
      pushSimEvent,
    ]
  );

  // Debounced browser persistence of OdinOS layout, chat history, files, macros, and settings
  useEffect(() => {
    const timer = window.setTimeout(() => {
      savePersistedWorkspace({
        version: 2,
        savedAt: new Date().toISOString(),
        activeTab,
        params,
        layers,
        chatMessages,
        chatMode,
        chatScopeFilter,
        enabledSkillIds: skills.filter((s) => s.enabled).map((s) => s.id),
        enabledSwarmIds: swarmAgents.filter((a) => a.enabled).map((a) => a.id),
        swarmTopology,
        tasks,
        customFiles,
        cliMacros,
        odinWindows,
        wallpaperMode,
      });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [
    activeTab,
    chatMessages,
    chatMode,
    chatScopeFilter,
    cliMacros,
    customFiles,
    layers,
    odinWindows,
    params,
    skills,
    swarmAgents,
    swarmTopology,
    tasks,
    wallpaperMode,
  ]);

  const activeStageSpec =
    PIPELINE_STAGES.find((s) => s.id === stage) ?? PIPELINE_STAGES[PIPELINE_STAGES.length - 1];

  const odinKernel = buildOdinKernelState(
    metrics,
    physics,
    stage,
    params.carrierFreqHz,
    tasks,
    customFiles
  );

  const infoWord12 =
    ((Math.round(metrics.orderParameterR * 255) & 0xff) << 4) |
    (Math.round(params.carrierFreqHz) & 0xf);
  const receivedWord24 = (encodeGolay(infoWord12) ^ golayErrorMask) >>> 0;

  return (
    <div className={shellOmarchy ? "h-dvh overflow-hidden bg-[#080B10] text-slate-100 flex flex-col" : "min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col"}>
      {/* Top Bar Contract: Brand Wordmark — 5 Primary Tabs — 1 Primary Action */}
      <header className={shellOmarchy ? "hidden" : "border-b border-[#1E2636] bg-[#0B0E14] sticky top-0 z-40"}>
        <div className="max-w-[1600px] mx-auto px-4 lg:px-6 h-14 flex items-center justify-between gap-4 lg:gap-8">
          <button
            type="button"
            onClick={() => setActiveTab('simulering')}
            className="text-base font-semibold tracking-tight text-slate-100 hover:text-cyan-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Ω7834 Självorganiserande System
          </button>

          <nav
            aria-label="Huvudflikar"
            className="hidden md:flex items-center gap-1 sm:gap-2 overflow-x-auto"
          >
            {PRIMARY_TABS.map((tab) => {
              const isCurrent = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isCurrent
                      ? 'bg-[#152030] text-cyan-300 border border-cyan-500/45'
                      : 'text-slate-400 hover:text-slate-100 border border-transparent'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={handleExportTF1766}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-cyan-500 text-slate-950 rounded hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Exportera TF1766</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <main className={shellOmarchy ? `flex-1 min-h-0 w-full flex flex-col ${activeTab === 'odinos' ? 'overflow-hidden' : 'overflow-auto'}` : "flex-1 max-w-[1600px] w-full mx-auto px-3 sm:px-4 lg:px-6 py-3 sm:py-4 pb-24 md:pb-4 space-y-4"}>
        {/* Compact Precision Telemetry Ribbon */}
        <section
          aria-label="Systemstatus"
          className={`bg-[#111620] border border-[#1E2636] px-4 py-2.5 grid grid-cols-2 md:grid-cols-6 gap-4 items-center ${shellOmarchy ? "rounded-none border-x-0 border-t-0 shrink-0" : "rounded-md"}`}
        >
          <div>
            <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
              Tillstånd VR-ASI-CO
            </div>
            <div
              className={`text-sm font-mono font-semibold mt-0.5 truncate ${
                stage === 'coherent'
                  ? 'text-emerald-400'
                  : stage === 'drift_detected' || stage === 'execute_fallback'
                    ? 'text-amber-400'
                    : 'text-cyan-300'
              }`}
            >
              {stage === 'coherent'
                ? '● SYSTEM COHERENT'
                : stage === 'drift_detected'
                  ? '▲ DIVERGENCE ACTIVE'
                  : `◆ ${activeStageSpec.subsystem.toUpperCase()}`}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
              Koherensfaktor r
            </div>
            <div className="text-lg font-mono font-semibold text-slate-100 mt-0.5 tabular-nums">
              {(metrics.orderParameterR * 100).toFixed(1)}
              <span className="text-xs text-slate-400 ml-1">%</span>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
              Η7834 Topologi
            </div>
            <div className="text-sm font-mono font-semibold text-emerald-400 mt-0.5 truncate tabular-nums">
              {eta7834.topologyLabel}
            </div>
          </div>

          <div>
            <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
              Organisation 𝒪(t)
            </div>
            <div className="text-lg font-mono font-semibold text-cyan-300 mt-0.5 tabular-nums">
              {(physics.organizationIndex * 100).toFixed(1)}
              <span className="text-xs text-slate-400 ml-1">%</span>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
              Scale Lock
            </div>
            <div className="text-lg font-mono font-semibold text-slate-100 mt-0.5 tabular-nums">
              {physics.governanceScaleLock.totalScaleLockScore}
              <span className="text-xs text-slate-400 ml-1">/ 10</span>
            </div>
          </div>

          <div>
            <div className="text-[11px] font-mono text-slate-400 uppercase tracking-wider">
              Aktiv flik · Tid
            </div>
            <div className="text-sm font-mono font-semibold text-slate-100 mt-0.5 tabular-nums truncate">
              {APP_TAB_META[activeTab].shortLabel} · {timeSec.toFixed(1)}s
            </div>
          </div>
        </section>

        {shellOmarchy && (
          <nav aria-label="OdenOS-moduler" className="shrink-0 flex items-center gap-1 px-3 py-1 bg-[#0B0F17] border-b border-[#1E2636] overflow-x-auto">
            {PRIMARY_TABS.map((tab) => {
              const isCurrent = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-2.5 py-1 text-[11px] font-mono rounded whitespace-nowrap cursor-pointer ${
                    isCurrent
                      ? 'bg-cyan-500/18 text-cyan-200 border border-cyan-500/50'
                      : 'text-slate-400 border border-transparent hover:text-slate-100'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>
        )}

        {/* Contextual Docked Angelica Chat on the 4 Focused Non-OdinOS Tabs */}
        {activeTab !== 'odinos' && (
          <AngelicaOdinChat
            variant="dock"
            activeTab={activeTab}
            messages={chatMessages}
            onChangeMessages={setChatMessages}
            scopeFilter={chatScopeFilter}
            onChangeScopeFilter={setChatScopeFilter}
            kernel={odinKernel}
            metrics={metrics}
            physics={physics}
            eta7834={eta7834}
            tasks={tasks}
            schedulerPulseHz={odinKernel.schedulerPulseHz}
            chatMode={chatMode}
            onChangeChatMode={setChatMode}
            skills={skills}
            swarmAgents={swarmAgents}
            swarmTopology={swarmTopology}
            externalTrigger={externalTrigger}
            onTriggerDrift={handleInjectGlobalDrift}
            onTriggerHeal={() => handleForceStage('return_0d')}
            onForceReprioritize={() => runTaskSchedulerTick(metrics, physics, stage, 0.05)}
            onExecuteToolActions={handleExecuteAgentTools}
            onWriteVfsFile={handleSaveVfsFile}
          />
        )}

        {/* TAB 1: SIMULERING */}
        {activeTab === 'simulering' && (
          <div className="space-y-4">
            <section
              id="simulering"
              className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
            >
              <div className="lg:col-span-3">
                <ParameterDeck
                  running={running}
                  params={params}
                  stage={stage}
                  metrics={metrics}
                  eta7834={eta7834}
                  onToggleRunning={() => setRunning((r) => !r)}
                  onSingleStep={() => commitFrame(0.05)}
                  onReset={handleReset}
                  onChangeParams={handleChangeParams}
                  onInjectDrift={handleInjectGlobalDrift}
                  onForceStage={handleForceStage}
                />
              </div>

              <div className="lg:col-span-6">
                <FieldCanvas
                  nodes={nodes}
                  metrics={metrics}
                  eta7834={eta7834}
                  stage={stage}
                  timeSec={timeSec}
                  carrierFreqHz={params.carrierFreqHz}
                  layers={layers}
                  onToggleLayer={(key) => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
                  onPerturbAt={handlePerturbAt}
                  onLockNodePhase={handleLockNodePhase}
                  onPerturbNode={handlePerturbNode}
                />
              </div>

              <div className="lg:col-span-3">
                <FeedbackFlowchart
                  activeStage={stage}
                  stageElapsed={stageElapsed}
                  autoHeal={params.autoHeal}
                  metrics={metrics}
                  onSelectStage={handleForceStage}
                  onAdvanceStep={handleAdvanceStep}
                />
              </div>
            </section>

            <SimL1BusReadout />

            {/* Η7834 Dynamic Node Clustering & Adaptive Error Correction Strip */}
            <section className="bg-[#111620] border border-[#1E2636] rounded-md p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
                    Η7834 Återkopplingsloop &amp; Dynamisk Nodklustring
                  </h2>
                  <p className="text-xs font-mono text-slate-400">
                    Realtidsanpassning · {eta7834.lastRestructureReason}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
                  <span className="text-emerald-400">
                    u_η={eta7834.controlOutputU.toFixed(3)}
                  </span>
                  <span className="text-cyan-300">
                    K_eff={eta7834.effectiveCouplingK.toFixed(2)} rad/s
                  </span>
                  <span className="text-slate-300">
                    Fel e(t)={(eta7834.errorTotal * 100).toFixed(1)}%
                  </span>
                  <span className="text-slate-400">
                    Omstruktureringar: {eta7834.restructureCount}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                {eta7834.clusters.map((cluster) => (
                  <div
                    key={cluster.clusterId}
                    className="p-2.5 rounded bg-[#0B0E14] border border-[#1E2636] font-mono text-xs tabular-nums space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span style={{ color: cluster.color }} className="font-semibold">
                        ● {cluster.label}
                      </span>
                      <span className="text-slate-400">{cluster.nodeCount} noder</span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-300">
                      <span>Koherens: {(cluster.coherence * 100).toFixed(1)}%</span>
                      <span>Korr.last: {(cluster.correctionLoad * 100).toFixed(0)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <TelemetryTray
              history={history}
              nodes={nodes}
              metrics={metrics}
              physics={physics}
              carrierFreqHz={params.carrierFreqHz}
              records={records}
              simEvents={simEvents}
              onClearSimEvents={() => setSimEvents([])}
            />
          </div>
        )}

        {/* TAB 2: ODINOS (VIRTUAL DESKTOP OS) */}
        {activeTab === 'odinos' && (
          <OdinOsWebOsPanel
            activeTab={activeTab}
            onNavigateTab={setActiveTab}
            kernel={odinKernel}
            metrics={metrics}
            physics={physics}
            eta7834={eta7834}
            tasks={tasks}
            messages={chatMessages}
            onChangeMessages={setChatMessages}
            scopeFilter={chatScopeFilter}
            onChangeScopeFilter={setChatScopeFilter}
            chatMode={chatMode}
            onChangeChatMode={setChatMode}
            skills={skills}
            onToggleSkill={handleToggleSkill}
            onRunSkill={handleRunSkill}
            swarmAgents={swarmAgents}
            swarmTopology={swarmTopology}
            onToggleSwarmAgent={handleToggleSwarmAgent}
            onChangeSwarmTopology={setSwarmTopology}
            onRunSwarmSync={handleRunSwarmSync}
            externalTrigger={externalTrigger}
            windows={odinWindows}
            onChangeWindows={setOdinWindows}
            fillScreen={shellOmarchy}
            wallpaperMode={wallpaperMode}
            onChangeWallpaperMode={setWallpaperMode}
            onSaveVfsFile={handleSaveVfsFile}
            onDeleteVfsFile={handleDeleteVfsFile}
            cliMacros={cliMacros}
            onAddCliMacro={handleAddCliMacro}
            onDeleteCliMacro={handleDeleteCliMacro}
            windowOpenRequest={windowOpenRequest}
            cliMacroRequest={cliMacroRequest}
            onExecuteToolActions={handleExecuteAgentTools}
            onResetSavedWorkspace={handleResetWorkspaceStorage}
            onTriggerDrift={handleInjectGlobalDrift}
            onTriggerHeal={() => handleForceStage('return_0d')}
            onForceReprioritize={() => runTaskSchedulerTick(metrics, physics, stage, 0.05)}
          />
        )}

        {activeTab === 'odensvav' && <OdensVavGraph />}

        {activeTab === '3d' && (
          <React.Suspense
            fallback={
              <div className="p-6 text-sm text-slate-400">
                Laddar 3D-Lab...
              </div>
            }
          >
            <OdinThreeDLabPanel
              nodes={nodes}
              metrics={metrics}
              params={params}
              eta7834={eta7834}
              liveTelemetry={liveTelemetry}
              onTriggerDrift={handleInjectGlobalDrift}
              onTriggerHeal={() => handleForceStage('return_0d')}
            />
          </React.Suspense>
        )}

        {activeTab === 'gruppchatt' && <LocalGroupChatPanel />}

        {/* TAB 2B: MOBILNOD S20 (DEDIKERAT RUM I HUVUDPANELEN) */}
        {activeTab === 'mobilnod' && (
          <MobileNodeRoom
            kernel={odinKernel}
            metrics={metrics}
            physics={physics}
            eta7834={eta7834}
            tasks={tasks}
            enabledSkillCount={skills.filter((s) => s.enabled).length}
            totalSkillCount={skills.length}
            enabledSwarmCount={swarmAgents.filter((a) => a.enabled).length}
            totalSwarmCount={swarmAgents.length}
            onOpenOdinApp={(appId) => {
              setActiveTab('odinos');
              setWindowOpenRequest({ id: Date.now(), windowId: appId });
            }}
            onNavigateTab={setActiveTab}
            onTriggerDrift={handleInjectGlobalDrift}
            onTriggerHeal={() => handleForceStage('return_0d')}
            onForceReprioritize={() => runTaskSchedulerTick(metrics, physics, stage, 0.05)}
          />
        )}

        {/* TAB 3: FYSIK & OPTIMERING */}
        {activeTab === 'fysik' && (
          <div className="space-y-4">
            <CoreSyncConstantsPanel
              carrierFreqHz={params.carrierFreqHz}
              meanFreqHz={physics.meanFreqHz}
              onSetCarrierFreq={(nextFreq) => handleChangeParams({ carrierFreqHz: nextFreq })}
            />
            <OptimizationStatusModule
              physics={physics}
              metrics={metrics}
              stage={stage}
              carrierFreqHz={params.carrierFreqHz}
              optimizationHistory={optHistory}
              completedCycles={records.length}
            />
            <AngelicaQuadralithPanel state={physics.angelicaQuadralith} />
            <DilatonSpiralDnaPanel
              physics={physics}
              omegaBD={omegaBD}
              chameleonIndexN={chameleonIndexN}
              onChangeDilatonParams={(nextBD, nextN) => {
                setOmegaBD(nextBD);
                setChameleonIndexN(nextN);
              }}
            />
            <VrAsiCoMirrorPanel
              infoWord12={infoWord12}
              receivedWord24={receivedWord24}
              upiMirror={physics.upiMirror}
              onFlipBit={(bitIdx) => setGolayErrorMask((m) => flipBit24(m, bitIdx))}
              onInjectErrors={(count) => setGolayErrorMask(injectRandomErrors24(0, count))}
              onResetWord={() => setGolayErrorMask(0)}
            />
          </div>
        )}

        {/* TAB 4: 5 KAMRAR */}
        {activeTab === 'kamrar' && (
          <div className="space-y-4">
            <ChambersAndOrchOrPanel physics={physics} />
          </div>
        )}

        {/* TAB 5: UPPGIFTSKÖ */}
        {activeTab === 'uppgifter' && (
          <div className="space-y-4">
            <TaskPriorityModule
              tasks={tasks}
              events={reprioEvents}
              stage={stage}
              onAddTask={handleAddTask}
              onForceReprioritize={() => runTaskSchedulerTick(metrics, physics, stage, 0.05)}
              onResetTasks={handleResetTasks}
            />
            <GovernanceScaleLockPanel
              governanceScaleLock={physics.governanceScaleLock}
              censorshipInput={censorshipInput}
              onChangeCensorshipInput={(nextInput) => {
                setCensorshipInput(nextInput);
                censorshipInputRef.current = nextInput;
                const updatedPhysics = derivePhysicsFromField(
                  nodesRef.current,
                  metrics,
                  paramsRef.current.carrierFreqHz,
                  stageRef.current,
                  bkmIntegralRef.current,
                  0.016,
                  actionSRef.current,
                  cycleCounterRef.current,
                  dilatonParamsRef.current.omegaBD,
                  dilatonParamsRef.current.chameleonIndexN,
                  0,
                  nextInput
                );
                setPhysics(updatedPhysics);
                if (updatedPhysics.governanceScaleLock.censorshipReview.rf1114Activated) {
                  pushSimEvent(
                    'drift_occurrence',
                    'RF 11:14 aktiverad — otillåten förhandscensur',
                    `${updatedPhysics.governanceScaleLock.censorshipReview.finalVerdict} · H_ut = 0`,
                    'critical',
                    timeRef.current,
                    metrics.orderParameterR,
                    updatedPhysics.causalEntropyNats
                  );
                }
              }}
            />
          </div>
        )}
      </main>

      {/* Fixed Mobile Bottom Navigation Bar (< 768px · Touch-First Safe Area) */}
      <nav
        aria-label="Mobil huvudmeny"
        className="md:hidden fixed inset-x-0 bottom-0 z-50 border-t border-[#1E2636] bg-[#0B0E14]/95 backdrop-blur-md px-2 pt-1.5"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="grid grid-cols-6 gap-1">
          {(
            [
              { id: 'mobilnod' as AppTabId, label: 'Nod S20', icon: <Smartphone className="w-4 h-4" /> },
              { id: 'odinos' as AppTabId, label: 'OdenOS', icon: <Cpu className="w-4 h-4" /> },
              { id: 'simulering' as AppTabId, label: 'Sim', icon: <Activity className="w-4 h-4" /> },
              { id: 'fysik' as AppTabId, label: 'Fysik', icon: <Layers className="w-4 h-4" /> },
              { id: 'kamrar' as AppTabId, label: 'Kamrar', icon: <Orbit className="w-4 h-4" /> },
              { id: 'uppgifter' as AppTabId, label: 'Kö', icon: <ListChecks className="w-4 h-4" /> },
            ] as const
          ).map((item) => {
            const isCurrent = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isCurrent ? 'page' : undefined}
                onClick={() => setActiveTab(item.id)}
                className={`mobile-touch-target flex flex-col items-center justify-center gap-0.5 rounded-lg py-1.5 text-[10px] font-mono transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-cyan-500/18 text-cyan-300 border border-cyan-500/45'
                    : 'text-slate-400 border border-transparent hover:text-slate-200'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
