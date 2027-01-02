import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { Download, LogIn, LogOut } from 'lucide-react';
import { useAuth } from './context/AuthContext';
import { loadChatMessagesFromDb } from './lib/firebase';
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
import { Awake36912CorePanel } from './components/modules/Awake36912CorePanel';
import { ChambersAndOrchOrPanel } from './components/modules/ChambersAndOrchOrPanel';
import { CoreSyncConstantsPanel } from './components/modules/CoreSyncConstantsPanel';
import { DilatonSpiralDnaPanel } from './components/modules/DilatonSpiralDnaPanel';
import { GovernanceScaleLockPanel } from './components/modules/GovernanceScaleLockPanel';
import { LivingZeroControlPanel } from './components/modules/LivingZeroControlPanel';
import {
  createDefaultOdinWindows,
  OdinCliMacroRequest,
  OdinOsWebOsPanel,
  OdinWindowOpenRequest,
} from './components/modules/OdinOsWebOsPanel';
const OdinThreeDLabPanel = lazy(() =>
  import('./components/modules/OdinThreeDLabPanel').then((m) => ({
    default: m.OdinThreeDLabPanel,
  }))
);
import { OdinWindowState } from './components/modules/OdinWindowFrame';
import { UniversalWaveInertiaPanel } from './components/modules/UniversalWaveInertiaPanel';
import { VortexPearlEmiliaPanel } from './components/modules/VortexPearlEmiliaPanel';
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
import { buildCompleteTF1766Report } from './engine/modules/tf1766ReportBuilder';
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
  optimizeEmiliaAngelica8HzNodes,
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

import { MobileNodeS20Panel } from './components/modules/MobileNodeS20Panel';
import { OdensVavPanel } from './components/modules/OdensVavPanel';
import { useOdinosLiveTelemetry } from './hooks/useOdinosLiveTelemetry';

const MAX_HISTORY = 160;
const MAX_OPT_HISTORY = 180;

const PRIMARY_TABS: Array<{ id: AppTabId; label: string }> = [
  { id: 'simulering', label: 'Simulering' },
  { id: 'karna36912', label: '3-6-9-12 Kärna' },
  { id: 'odinos', label: 'OdinOS' },
  { id: '3d', label: '3D-Lab' },
  { id: 'odensvav', label: 'OdensVäv' },
  { id: 'mobilnod', label: 'Mobilnod S20' },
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
      id: 6,
      role: 'model',
      mode: 'chat',
      tabContext: 'karna36912',
      text: '3–6–9–12 Vaken Kärna aktiv: självorganiserande moduler, somatiska bio-sensorer (puls, andning, bäckenbotten, röst) och dubbel feedback-loop mellan sensorer, vaken AI och Second Brain.',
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
  const { user, authReady, authBusy, signIn, signOut } = useAuth();
  const savedSnapshotRef = useRef(loadPersistedWorkspace());
  const saved = savedSnapshotRef.current;

  const needsSwarmSyncUpgrade = saved?.swarmSyncRevision !== 3;

  const needsClimaxSyncUpgrade = saved?.params?.climaxSyncEnabled === undefined;
  const initialParams: SimulationParams = {
    ...DEFAULT_PARAMS,
    ...(saved?.params ?? {}),
    ...(needsSwarmSyncUpgrade
      ? {
          carrierFreqHz: 8.0,
          couplingK: Math.max(saved?.params?.couplingK ?? DEFAULT_PARAMS.couplingK, 2.2),
          eta7834Enabled: true,
          dynamicClustering: true,
          autoHeal: true,
          eta7834Gain: Math.max(saved?.params?.eta7834Gain ?? DEFAULT_PARAMS.eta7834Gain, 1.35),
          entropyNoise: Math.min(saved?.params?.entropyNoise ?? DEFAULT_PARAMS.entropyNoise, 0.15),
        }
      : {}),
    ...(needsClimaxSyncUpgrade
      ? {
          carrierFreqHz: 8.0,
          couplingK: 2.45,
          entropyNoise: 0.07,
          eta7834Enabled: true,
          dynamicClustering: true,
          autoHeal: true,
          eta7834Gain: 1.35,
          forcedTopologyMode: 'bipolar_torus' as const,
          climaxSyncEnabled: true,
        }
      : {}),
  };

  const urlQueryConfig = (() => {
    if (typeof window === 'undefined') {
      return { tab: null as AppTabId | null, mobile: false, omarchyShell: false };
    }
    const qs = new URLSearchParams(window.location.search);
    const rawTab = (qs.get('tab') || '').toLowerCase();
    const mappedTab =
      rawTab && rawTab in APP_TAB_META ? (rawTab as AppTabId) : null;
    const rawMobile = (qs.get('mobile') || '').toLowerCase();
    const mobileFlag =
      rawMobile === '1' || rawMobile === 'true'
        ? true
        : rawMobile === '0' || rawMobile === 'false'
          ? false
          : Boolean(
              window.matchMedia?.('(max-width: 768px)').matches || window.innerWidth <= 768
            );
    const omarchyShell = (qs.get('shell') || '').toLowerCase() === 'omarchy';
    return { tab: mappedTab, mobile: mobileFlag, omarchyShell };
  })();

  const safeActiveTab: AppTabId =
    urlQueryConfig.tab ??
    (saved?.activeTab && saved.activeTab in APP_TAB_META ? saved.activeTab : 'simulering');
  const [activeTab, setActiveTab] = useState<AppTabId>(safeActiveTab);
  const [isMobileMode, setIsMobileMode] = useState<boolean>(urlQueryConfig.mobile);
  const [isOmarchyShell] = useState<boolean>(urlQueryConfig.omarchyShell);
  const liveTelemetry = useOdinosLiveTelemetry({ isMobileMode });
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
  const [chatMessages, setChatMessages] = useState<SharedChatMessage[]>(() => {
    const validMessages = Array.isArray(saved?.chatMessages)
      ? saved.chatMessages.filter(
          (m): m is SharedChatMessage =>
            Boolean(m) &&
            typeof m === 'object' &&
            typeof m.text === 'string' &&
            (m.role === 'user' || m.role === 'model')
        )
      : [];
    return validMessages.length > 0 ? validMessages : createInitialMessages();
  });
  const [chatScopeFilter, setChatScopeFilter] = useState<ChatScopeFilter>(
    saved?.chatScopeFilter ?? 'active'
  );
  const [chatMode, setChatMode] = useState<ChatInteractionMode>(saved?.chatMode ?? 'chat');
  const [skills, setSkills] = useState<OdinSkill[]>(() =>
    applySavedSkills(DEFAULT_ODIN_SKILLS, saved?.enabledSkillIds)
  );
  const [swarmAgents, setSwarmAgents] = useState<SwarmAgent[]>(() =>
    needsSwarmSyncUpgrade
      ? DEFAULT_SWARM_AGENTS.map((a) => ({ ...a, enabled: true }))
      : applySavedSwarmAgents(DEFAULT_SWARM_AGENTS, saved?.enabledSwarmIds)
  );
  const [swarmTopology, setSwarmTopology] = useState<SwarmTopology>(
    needsSwarmSyncUpgrade ? 'hierarchical' : saved?.swarmTopology ?? 'hierarchical'
  );
  const [lastSwarmSyncSummary, setLastSwarmSyncSummary] = useState<string | null>(
    '● 6/6 agenter · Hierarkisk 8.00 Hz optimerad'
  );
  const [externalTrigger, setExternalTrigger] = useState<ChatDispatchRequest | null>(null);

  useEffect(() => {
    if (!authReady || !user) return;
    let active = true;
    loadChatMessagesFromDb()
      .then((records) => {
        if (!active || records.length === 0) return;
        const hydrated: SharedChatMessage[] = records.map((rec, idx) => ({
          id: rec.createdAtMs + idx,
          role: rec.role,
          mode: rec.mode,
          tabContext: rec.tabContext,
          text: rec.text,
          model: rec.model,
          timestamp: new Date(rec.createdAtMs).toLocaleTimeString('sv-SE', { hour12: false }),
        }));
        setChatMessages((prev) => {
          const existingKeys = new Set(prev.map((m) => `${m.role}:${m.text.slice(0, 80)}`));
          const merged = [...prev];
          for (const h of hydrated) {
            const k = `${h.role}:${h.text.slice(0, 80)}`;
            if (!existingKeys.has(k)) {
              existingKeys.add(k);
              merged.push(h);
            }
          }
          return merged.slice(-80);
        });
      })
      .catch((err) => console.error('Failed loading Firestore chat history:', err));
    return () => {
      active = false;
    };
  }, [authReady, user]);

  // Persisted OdinOS desktop layout, editable .dna_minne files & Odysseus CLI macros
  const [customFiles, setCustomFiles] = useState<Record<string, OdinCustomFile>>(() => {
    if (!saved?.customFiles || typeof saved.customFiles !== 'object') {
      return DEFAULT_CUSTOM_FILES;
    }
    const sanitized: Record<string, OdinCustomFile> = {};
    for (const [k, v] of Object.entries(saved.customFiles)) {
      if (v && typeof v === 'object' && typeof v.path === 'string' && typeof v.content === 'string') {
        sanitized[k] = v;
      }
    }
    return Object.keys(sanitized).length > 0 ? sanitized : DEFAULT_CUSTOM_FILES;
  });
  const [cliMacros, setCliMacros] = useState<OdinCliMacro[]>(() => {
    const validMacros = Array.isArray(saved?.cliMacros)
      ? saved.cliMacros.filter(
          (m): m is OdinCliMacro =>
            Boolean(m) &&
            typeof m === 'object' &&
            typeof m.id === 'string' &&
            typeof m.name === 'string' &&
            Array.isArray(m.commands)
        )
      : [];
    return validMacros.length > 0 ? validMacros : DEFAULT_CLI_MACROS;
  });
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
  const [tf1766ExportedToast, setTf1766ExportedToast] = useState<boolean>(false);

  const baseInitialNodes = createInitialNodes(initialParams.nodeCount);
  const initialNodes = initialParams.climaxSyncEnabled
    ? optimizeEmiliaAngelica8HzNodes(baseInitialNodes, 0, initialParams.carrierFreqHz)
    : baseInitialNodes;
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
  const [tasks, setTasks] = useState<SystemTask[]>(() => {
    const validTasks = Array.isArray(saved?.tasks)
      ? saved.tasks.filter(
          (t): t is SystemTask =>
            Boolean(t) &&
            typeof t === 'object' &&
            typeof t.id === 'string' &&
            typeof t.title === 'string' &&
            typeof t.priorityScore === 'number'
        )
      : [];
    return validTasks.length > 0 ? validTasks : createInitialTasks();
  });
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
    let lastCommitTimestamp = performance.now();

    const loop = (now: number) => {
      const elapsedMs = now - lastCommitTimestamp;
      if (elapsedMs >= 32) {
        lastCommitTimestamp = now;
        const dt = Math.min(0.05, Math.max(0.01, elapsedMs / 1000));
        commitFrame(dt);
      }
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

  const handleOptimizeEmiliaAngelica8Hz = () => {
    const nextParams: SimulationParams = {
      ...paramsRef.current,
      carrierFreqHz: 8.0,
      couplingK: 2.45,
      entropyNoise: 0.07,
      eta7834Enabled: true,
      dynamicClustering: true,
      autoHeal: true,
      eta7834Gain: 1.35,
      forcedTopologyMode: 'bipolar_torus',
      climaxSyncEnabled: true,
    };
    paramsRef.current = nextParams;
    setParams(nextParams);

    const aligned = optimizeEmiliaAngelica8HzNodes(
      nodesRef.current,
      timeRef.current,
      8.0
    );
    nodesRef.current = aligned;
    stageRef.current = 'coherent';
    stageElapsedRef.current = 0;
    setNodes(aligned);
    setStage('coherent');
    setStageElapsed(0);
    setRunning(true);

    const m = computeInvariants(aligned, timeRef.current, 8.0, 'coherent');
    const p = derivePhysicsFromField(
      aligned,
      m,
      8.0,
      'coherent',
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

    pushSimEvent(
      'recovery_complete',
      'Emilia ↔ Angelica 8 Hz Klimax-puls optimerad',
      `Synkroniserad bipolär 8.00 Hz-cykel (T=125 ms · 1,25 Hz puls) · r=${m.orderParameterR.toFixed(3)}`,
      'resolved',
      timeRef.current,
      m.orderParameterR,
      p.causalEntropyNats
    );
    runTaskSchedulerTick(m, p, 'coherent', 0.05);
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
    const rawFresh = createInitialNodes(paramsRef.current.nodeCount);
    const fresh = paramsRef.current.climaxSyncEnabled
      ? optimizeEmiliaAngelica8HzNodes(rawFresh, 0, paramsRef.current.carrierFreqHz)
      : rawFresh;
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

  const handleActivateAllAndSyncHierarchical = () => {
    const allEnabled = swarmAgents.map((a) => ({ ...a, enabled: true }));
    setSwarmAgents(allEnabled);
    setSwarmTopology('hierarchical');

    const optimizedK = Math.max(paramsRef.current.couplingK, 2.2);
    const optimizedGain = Math.max(paramsRef.current.eta7834Gain, 1.35);
    const optimizedNoise = Math.min(paramsRef.current.entropyNoise, 0.15);

    handleChangeParams({
      carrierFreqHz: 8.0,
      couplingK: optimizedK,
      eta7834Enabled: true,
      dynamicClustering: true,
      autoHeal: true,
      eta7834Gain: optimizedGain,
      entropyNoise: optimizedNoise,
      forcedTopologyMode: 'auto',
    });

    if (metrics.orderParameterR < 0.92 && stageRef.current !== 'return_0d') {
      handleForceStage('return_0d');
    }
    runTaskSchedulerTick(metrics, physics, stageRef.current, 0.05);

    const syncTimestamp = new Date().toLocaleTimeString('sv-SE', { hour12: false });
    setLastSwarmSyncSummary(
      `● Synkad ${syncTimestamp} · 6/6 · K=${optimizedK.toFixed(2)} · 8.00 Hz`
    );

    pushSimEvent(
      'recovery_complete',
      'Hierarkisk Swarm-synk utförd (6/6 agenter)',
      `Angelica-Core & Odysseus-Router synkade Finder/Verifier · K=${optimizedK.toFixed(2)}, u_η-gain=${optimizedGain.toFixed(2)}, f₀=8.00 Hz`,
      'resolved',
      timeRef.current,
      metrics.orderParameterR,
      physics.causalEntropyNats
    );

    const activeNames = allEnabled
      .map((a) => `${a.name} (${a.verifierRole})`)
      .join(', ');
    setChatMode('agent');
    setExternalTrigger({
      id: Date.now(),
      mode: 'agent',
      tabContext: activeTab,
      prompt: `Samtliga 6 swarm-agenter är nu aktiverade och synkroniserade i hierarkisk topologi (K=${optimizedK.toFixed(2)}, Η7834-gain=${optimizedGain.toFixed(2)}, f₀=8.00 Hz): ${activeNames}. Verifiera fältstabilitet, koherens r(t), Ω_Z och TF1766-status.`,
    });
  };

  const handleRunSwarmSync = () => {
    const enabledAgents = swarmAgents.filter((a) => a.enabled);
    const activeNames = enabledAgents
      .map((a) => `${a.name} (${a.verifierRole})`)
      .join(', ');

    // Apply real field stabilization tailored to active swarm topology
    handleChangeParams({
      carrierFreqHz: 8.0,
      eta7834Enabled: true,
      dynamicClustering: true,
      couplingK: Math.max(paramsRef.current.couplingK, swarmTopology === 'hierarchical' ? 2.2 : 1.9),
      eta7834Gain: Math.max(paramsRef.current.eta7834Gain, 1.25),
      entropyNoise: Math.min(paramsRef.current.entropyNoise, 0.18),
    });
    if (metrics.orderParameterR < 0.88) {
      handleForceStage('return_0d');
    }
    runTaskSchedulerTick(metrics, physics, stageRef.current, 0.05);

    const syncTimestamp = new Date().toLocaleTimeString('sv-SE', { hour12: false });
    setLastSwarmSyncSummary(
      `● Synkad ${syncTimestamp} · ${enabledAgents.length}/${swarmAgents.length} · ${swarmTopology}`
    );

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

  const buildLiveTF1766ReportJson = useCallback(() => {
    const liveInfo12 =
      ((Math.round(metrics.orderParameterR * 255) & 0xff) << 4) |
      (Math.round(params.carrierFreqHz) & 0xf);
    const liveReceived24 = (encodeGolay(liveInfo12) ^ golayErrorMask) >>> 0;
    const liveKernel = buildOdinKernelState(
      metrics,
      physics,
      stage,
      params.carrierFreqHz,
      tasks,
      customFiles
    );

    const report = buildCompleteTF1766Report({
      activeTab,
      activeStage: stage,
      stageElapsedSec: stageElapsed,
      simulationTimeSec: timeSec,
      running,
      params,
      layers,
      omegaBD,
      chameleonIndexN,
      golayErrorMask,
      infoWord12: liveInfo12,
      receivedWord24: liveReceived24,
      censorshipInput,
      metrics,
      eta7834,
      physics,
      nodes: nodesRef.current,
      kernel: liveKernel,
      skills,
      swarmAgents,
      swarmTopology,
      cliMacros,
      chatMode,
      chatScopeFilter,
      chatMessageCount: chatMessages.length,
      tasks,
      reprioEvents,
      records,
      simEvents,
      liveTelemetry,
    });

    return JSON.stringify(report, null, 2);
  }, [
    activeTab,
    censorshipInput,
    chameleonIndexN,
    chatMessages.length,
    chatMode,
    chatScopeFilter,
    cliMacros,
    customFiles,
    eta7834,
    golayErrorMask,
    layers,
    liveTelemetry,
    metrics,
    omegaBD,
    params,
    physics,
    records,
    reprioEvents,
    running,
    simEvents,
    skills,
    stage,
    stageElapsed,
    swarmAgents,
    swarmTopology,
    tasks,
    timeSec,
  ]);

  const handleExportTF1766 = useCallback(() => {
    const jsonText = buildLiveTF1766ReportJson();
    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `tf1766-kompatibilitetsrapport-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);
    setTf1766ExportedToast(true);
    window.setTimeout(() => setTf1766ExportedToast(false), 3000);
  }, [buildLiveTF1766ReportJson]);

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
      `## Complex Wavefunction & Universal Inertia Law`,
      `- **Wavefunction:** ψ(r, t) = A(r) · e^(i(k·r − ωt)), ω = ${syncQ.angularFreqRadPerSec.toFixed(4)} rad/s, T = ${syncQ.periodMs.toFixed(2)} ms`,
      `- **Zero-point energy (E₀ = ½ℏω):** ${(0.5 * syncQ.quantumEnergyJ).toExponential(4)} J`,
      `- **Universal Response Law:** X(t) = X_max · (1 − e^(−t/τ))`,
      `- **1. Digital / AI System:** τ ≈ 10 s (t₅₀ = 6.9 s, 3τ = 30 s)`,
      `- **2. Thermodynamic System:** τ ≈ 4 min / 240 s (t₅₀ = 166 s, 3τ = 12 min)`,
      `- **3. Biological System:** τ ≈ 15 min / 900 s (t₅₀ = 624 s, 3τ = 45 min)`,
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
        swarmSyncRevision: 3,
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
    <div className="min-h-screen bg-[#0B0E14] text-slate-100 flex flex-col">
      {/* Top Bar Contract: Brand Wordmark — 5 Primary Tabs — 1 Primary Action */}
      <header className="border-b border-[#1E2636] bg-[#0B0E14] sticky top-0 z-40">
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
            className="flex items-center gap-1 sm:gap-2 overflow-x-auto"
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

          <div className="flex items-center gap-2 shrink-0">
            {authReady &&
              (user ? (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void signOut()}
                  title={`Inloggad som ${user.displayName || user.email || 'Användare'} — klicka för att logga ut`}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-mono text-slate-200 bg-[#111620] border border-[#1E2636] rounded hover:border-cyan-500/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5 text-cyan-300" />
                  <span className="hidden md:inline max-w-[110px] truncate">
                    {user.displayName?.split(' ')[0] || 'Konto'}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => void signIn()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-mono text-slate-200 bg-[#111620] border border-[#1E2636] rounded hover:border-cyan-500/50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-cyan-300" />
                  <span className="hidden sm:inline">Logga in</span>
                </button>
              ))}

            <button
              type="button"
              onClick={handleExportTF1766}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-cyan-500 text-slate-950 rounded hover:bg-cyan-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {tf1766ExportedToast ? '● TF1766 JSON sparad' : 'Exportera TF1766'}
              </span>
            </button>
          </div>
        </div>
        {isOmarchyShell && (
          <div className="border-t border-[#1E2636] bg-[#0F141D] px-4 lg:px-6 py-1 text-[11px] font-mono text-slate-300 flex flex-wrap items-center justify-between gap-2">
            <span>
              OMARCHY SHELL (?shell=omarchy) · ID=odenos · 0 Omarchy-paket · Read-only /usr/share/omarchy/
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsMobileMode((v) => !v)}
                className="px-2 py-0.5 border border-[#1E2636] text-emerald-300 hover:border-emerald-500/50 cursor-pointer"
              >
                {isMobileMode ? 'Mobilläge PÅ (?mobile=1)' : 'Mobilläge AV'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('mobilnod')}
                className="px-2 py-0.5 border border-[#1E2636] text-cyan-300 hover:border-cyan-500/50 cursor-pointer"
              >
                Mobilnod S20
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Workspace */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 lg:px-6 py-4 space-y-4">
        {/* Compact Precision Telemetry Ribbon (hidden in full-screen 3D-Lab) */}
        {activeTab !== '3d' && (
          <section
            aria-label="Systemstatus"
            className="bg-[#111620] border border-[#1E2636] rounded-md px-4 py-2.5 grid grid-cols-2 md:grid-cols-6 gap-4 items-center"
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
              {APP_TAB_META[activeTab]?.shortLabel ?? activeTab} · {timeSec.toFixed(1)}s
            </div>
          </div>
        </section>
        )}

        {/* Contextual Docked Angelica Chat on Focused Non-OdinOS / Non-3D Tabs */}
        {activeTab !== 'odinos' && activeTab !== '3d' && (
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
              aria-label="Odins Öga och Orkester live-telemetri"
              className="bg-[#111620] border border-[#1E2636] rounded-md px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs font-mono tabular-nums"
            >
              <div className="flex flex-wrap items-center gap-4">
                <span
                  className={
                    liveTelemetry.status === 'live'
                      ? 'text-emerald-400'
                      : liveTelemetry.status === 'degraded'
                        ? 'text-amber-400'
                        : 'text-slate-400'
                  }
                >
                  {liveTelemetry.status === 'live'
                    ? '● ODINS ÖGA / ORKESTER LIVE (READ-ONLY)'
                    : liveTelemetry.status === 'degraded'
                      ? '▲ ODINS ÖGA DELVIS FALLBACK'
                      : '○ ODINS ÖGA OFFLINE FALLBACK'}
                </span>
                <span className="text-slate-300">
                  Bärvåg: {liveTelemetry.odinsEye?.carrier_hz?.toFixed(3) ?? '8.000'} Hz /{' '}
                  {liveTelemetry.odinsEye?.carrier_hz
                    ? (1000 / liveTelemetry.odinsEye.carrier_hz).toFixed(1)
                    : '125.0'}{' '}
                  ms
                </span>
                <span className="text-cyan-300">
                  Orkester: {liveTelemetry.orchestra?.total_events ?? 0} ev ·{' '}
                  {liveTelemetry.orchestra?.total_saved_cloud_tokens ?? 0} sp. tok ·{' '}
                  {liveTelemetry.orchestra?.chain?.valid ? 'SHA OK' : 'CHECK'}
                </span>
                <span className="text-slate-400">
                  Agenter: {liveTelemetry.agents?.agents?.length ?? 0} · [DER]/[SYM] · assigns_est: false
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => void liveTelemetry.refresh()}
                  className="px-2 py-0.5 border border-[#1E2636] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300 cursor-pointer"
                >
                  Uppdatera
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('odensvav')}
                  className="px-2 py-0.5 border border-[#1E2636] text-cyan-300 hover:border-cyan-500/50 cursor-pointer"
                >
                  Öppna OdensVäv
                </button>
              </div>
            </section>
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
                  onOptimizeEmiliaAngelica={handleOptimizeEmiliaAngelica8Hz}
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
                  climaxSyncEnabled={Boolean(params.climaxSyncEnabled)}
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
            onActivateAllAndSyncHierarchical={handleActivateAllAndSyncHierarchical}
            lastSwarmSyncSummary={lastSwarmSyncSummary}
            externalTrigger={externalTrigger}
            windows={odinWindows}
            onChangeWindows={setOdinWindows}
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
            climaxSyncEnabled={Boolean(params.climaxSyncEnabled)}
            onOptimizeEmiliaAngelica={handleOptimizeEmiliaAngelica8Hz}
            onAskAngelica={(prompt) => {
              setChatMode('chat');
              setExternalTrigger({
                id: Date.now(),
                mode: 'chat',
                tabContext: 'odinos',
                prompt,
              });
            }}
          />
        )}

        {/* TAB 1B: 3-6-9-12 SJÄLVORGANISERANDE VAKEN KÄRNA & DUBBEL FEEDBACK-LOOP */}
        {activeTab === 'karna36912' && (
          <Awake36912CorePanel
            kernel={odinKernel}
            tasks={tasks}
            eta7834={eta7834}
            metrics={metrics}
            physics={physics}
            params={params}
            timeSec={timeSec}
            onApplyFieldCalibration={handleChangeParams}
            onSyncSecondBrainFile={(path, description, content) =>
              handleSaveVfsFile(path, content, description)
            }
            onExecuteToolActions={handleExecuteAgentTools}
            onOptimizeEmiliaAngelica={handleOptimizeEmiliaAngelica8Hz}
            onTriggerDrift={handleInjectGlobalDrift}
            onTriggerHeal={() => handleForceStage('return_0d')}
            onForceReprioritize={() => runTaskSchedulerTick(metrics, physics, stage, 0.05)}
          />
        )}

        {/* TAB 2B: 3D-LAB (THREE.JS PBR INSTRUMENT) */}
        {activeTab === '3d' && (
          <Suspense
            fallback={
              <div className="bg-[#0B0E14] border border-[#1E2636] p-6 text-xs font-mono text-cyan-300">
                Laddar 3D-Lab (Three.js PBR · CUV Ω_1766 / Ω7834)...
              </div>
            }
          >
            <OdinThreeDLabPanel
              nodes={nodes}
              metrics={metrics}
              params={params}
              eta7834={eta7834}
              isMobileMode={isMobileMode}
              onToggleMobileMode={() => setIsMobileMode((v) => !v)}
              liveTelemetry={liveTelemetry}
              onTriggerDrift={handleInjectGlobalDrift}
              onTriggerHeal={() => handleForceStage('return_0d')}
              onOptimizeEmiliaAngelica={handleOptimizeEmiliaAngelica8Hz}
            />
          </Suspense>
        )}

        {/* TAB 2C: ODENSVÄV (TOPOLOGY GRAPH & L0–L3 INSPECTOR) */}
        {activeTab === 'odensvav' && (
          <OdensVavPanel
            telemetry={liveTelemetry}
            onOpenThreeDLab={() => setActiveTab('3d')}
            onOpenMobileNode={() => setActiveTab('mobilnod')}
          />
        )}

        {/* TAB 2D: MOBILNOD S20 (TERMUX NODE & ?mobile=1 CONTROLS) */}
        {activeTab === 'mobilnod' && (
          <MobileNodeS20Panel
            telemetry={liveTelemetry}
            isMobileMode={isMobileMode}
            onToggleMobileMode={() => setIsMobileMode((v) => !v)}
            isOmarchyShell={isOmarchyShell}
            onOpenThreeDLab={() => setActiveTab('3d')}
          />
        )}

        {/* TAB 3: FYSIK & OPTIMERING */}
        {activeTab === 'fysik' && (
          <div className="space-y-4">
            <CoreSyncConstantsPanel
              carrierFreqHz={params.carrierFreqHz}
              meanFreqHz={physics.meanFreqHz}
              timeSec={timeSec}
              orderParameterR={metrics.orderParameterR}
              carrierLockError={metrics.carrierLockError}
              meanPhasePsi={metrics.meanPhasePsi}
              onSetCarrierFreq={(nextFreq) => handleChangeParams({ carrierFreqHz: nextFreq })}
            />
            <UniversalWaveInertiaPanel
              carrierFreqHz={params.carrierFreqHz}
              metrics={metrics}
              physics={physics}
              timeSec={timeSec}
              onSetCarrierFreq={(nextFreq) => handleChangeParams({ carrierFreqHz: nextFreq })}
              onOptimizeEmiliaAngelica={handleOptimizeEmiliaAngelica8Hz}
            />
            <LivingZeroControlPanel carrierFreqHz={params.carrierFreqHz} />
            <VortexPearlEmiliaPanel
              carrierFreqHz={params.carrierFreqHz}
              climaxSyncEnabled={Boolean(params.climaxSyncEnabled)}
              onSyncOscillators8Hz={handleOptimizeEmiliaAngelica8Hz}
              onAskAngelica={(prompt) => {
                setChatMode('chat');
                setExternalTrigger({
                  id: Date.now(),
                  mode: 'chat',
                  tabContext: 'fysik',
                  prompt,
                });
              }}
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
              holdWriteMasterSeal={physics.angelicaQuadralith.holdWriteMasterSeal}
              shadowIndexIOff={physics.angelicaQuadralith.shadowIndexIOff}
              onExportTF1766Report={handleExportTF1766}
              getTF1766ReportJson={buildLiveTF1766ReportJson}
              onRunFullAudit={(auditResult) => {
                pushSimEvent(
                  auditResult.fullyCompliant ? 'recovery_complete' : 'drift_occurrence',
                  auditResult.fullyCompliant
                    ? 'TF1766-kompatibilitetsrevision godkänd'
                    : 'TF1766-kompatibilitetsrevision fann avvikelse',
                  `${auditResult.regulatoryPortsOpenCount}/${auditResult.regulatoryPortsTotal} portar öppna · Matris ${auditResult.blackBoxAudit.passedMatrixChecks}/${auditResult.blackBoxAudit.total} · Scale Lock ${auditResult.scaleLockScore}/10 · I_off=${auditResult.shadowIndexIOff.toFixed(3)}`,
                  auditResult.fullyCompliant ? 'resolved' : 'warning',
                  timeRef.current,
                  metrics.orderParameterR,
                  physics.causalEntropyNats
                );
              }}
              onOpenAllPorts={() => {
                if (stageRef.current !== 'coherent') {
                  handleOptimizeEmiliaAngelica8Hz();
                }
                pushSimEvent(
                  'recovery_complete',
                  'Samtliga TF1766-portar öppnade för insyn',
                  'Förhandsfilter inaktiverat (H_ut > 0) · FEU-gränsflagga nollställd · Full transparens återställd',
                  'resolved',
                  timeRef.current,
                  metrics.orderParameterR,
                  physics.causalEntropyNats
                );
              }}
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
    </div>
  );
}
