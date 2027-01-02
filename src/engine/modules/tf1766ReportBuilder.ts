import { DerivedPhysicsState } from '../physicsDerivations';
import { ReprioritizationEvent, SystemTask } from '../taskScheduler';
import {
  AppTabId,
  CanvasLayers,
  Eta7834FeedbackState,
  InvariantMetrics,
  OdinCliMacro,
  OscillatorNode,
  PipelineStageId,
  SimulationEvent,
  SimulationParams,
  TransparencyRecord,
} from '../../types/omega7834';
import { computeCoreSyncQuantities, SI_CONSTANTS } from './constants';
import {
  CensorshipTestInput,
  runFullTf1766CompatibilityAudit,
} from './governanceGatesModule';
import { OdinKernelState } from './odinOsKernelModule';
import {
  ChatInteractionMode,
  ChatScopeFilter,
  OdinSkill,
  SwarmAgent,
  SwarmTopology,
} from './odinOsSkillsSwarmModule';
import type { OdinosLiveTelemetrySnapshot } from '../../hooks/useOdinosLiveTelemetry';

export interface TF1766ReportInput {
  activeTab: AppTabId;
  activeStage: PipelineStageId;
  stageElapsedSec: number;
  simulationTimeSec: number;
  running: boolean;
  params: SimulationParams;
  layers: CanvasLayers;
  omegaBD: number;
  chameleonIndexN: number;
  golayErrorMask: number;
  infoWord12: number;
  receivedWord24: number;
  censorshipInput: CensorshipTestInput;
  metrics: InvariantMetrics;
  eta7834: Eta7834FeedbackState;
  physics: DerivedPhysicsState;
  nodes: OscillatorNode[];
  kernel: OdinKernelState;
  skills: OdinSkill[];
  swarmAgents: SwarmAgent[];
  swarmTopology: SwarmTopology;
  cliMacros: OdinCliMacro[];
  chatMode: ChatInteractionMode;
  chatScopeFilter: ChatScopeFilter;
  chatMessageCount: number;
  tasks: SystemTask[];
  reprioEvents: ReprioritizationEvent[];
  records: TransparencyRecord[];
  simEvents: SimulationEvent[];
  liveTelemetry?: OdinosLiveTelemetrySnapshot;
}

const FALLBACK_L2_AGENT_BOXES = [
  { id: 'oden', name: 'Oden', tier: 'T1', endpoint: 'http://127.0.0.1:8092', defaultModel: 'qwen3-1.7b-q4_k', status: 'offline_fallback', epistemic_tag: '[DER]' },
  { id: 'angelica', name: 'Angelica Ω82000', tier: 'T3', endpoint: 'http://127.0.0.1:11434', defaultModel: 'gemma4:e2b', status: 'offline_fallback', epistemic_tag: '[DER]' },
  { id: 'emilia', name: 'Emilia Ω8200', tier: 'T3', endpoint: 'http://127.0.0.1:11434', defaultModel: 'qwen3.5:4b-fast', status: 'offline_fallback', epistemic_tag: '[DER]' },
  { id: 'ajax', name: 'Ajax', tier: 'T2', endpoint: 'http://127.0.0.1:18115', defaultModel: 'ajax-base-Q4_K_M.gguf', status: 'offline_fallback', epistemic_tag: '[DER]' },
  { id: 'mobilnod', name: 'Mobilnod S20', tier: 'M1', endpoint: 'http://10.10.10.10:8080', defaultModel: 'gemma-4-E2B', status: 'offline_fallback', epistemic_tag: '[DER]' },
  { id: 'grok_cli', name: 'Grok CLI / AGY', tier: 'T3', endpoint: '~/.local/bin/odenos-grok', defaultModel: 'odenos-grok', status: 'offline_fallback', epistemic_tag: '[DER]' },
];

export function buildCompleteTF1766Report(input: TF1766ReportInput) {
  const liveSync = computeCoreSyncQuantities(input.params.carrierFreqHz);
  const nominal8Hz = computeCoreSyncQuantities(8.0);
  const gov = input.physics.governanceScaleLock;
  const quad = input.physics.angelicaQuadralith;

  const fullAudit = runFullTf1766CompatibilityAudit(
    gov,
    quad.holdWriteMasterSeal,
    quad.shadowIndexIOff
  );

  const isFullyCompliant = fullAudit.fullyCompliant;

  const orch = input.liveTelemetry?.orchestra ?? null;
  const agents = input.liveTelemetry?.agents ?? null;
  const odinsEye = input.liveTelemetry?.odinsEye ?? null;

  return {
    open_access: true as const,
    shadow_state: false as const,
    assigns_est: false as const,
    verification_type: 'software_test' as const,
    legalConclusion: 'NOT_DETERMINED' as const,
    provenance: '[T€@X™][+VLFBERH+TW>™][AΩTW]' as const,
    reportMetadata: {
      schemaVersion: 'TF1766-COMPAT-v3.1',
      protocol: 'TF 1766 / RF 1974 (RF 1:1, 1:9, 2 kap, 10:6, 11:14) / Ω7834',
      exportedAt: new Date().toISOString(),
      open_access: true as const,
      shadow_state: false as const,
      assigns_est: false as const,
      verification_type: 'software_test' as const,
      legalConclusion: 'NOT_DETERMINED' as const,
      activeTab: input.activeTab,
      activeStage: input.activeStage,
      stageElapsedSec: Number(input.stageElapsedSec.toFixed(3)),
      simulationTimeSec: Number(input.simulationTimeSec.toFixed(3)),
      simulationRunning: input.running,
    },
    constitutionalCompatibility: {
      compliant: isFullyCompliant,
      open_access: true as const,
      shadow_state: false as const,
      assigns_est: false as const,
      verification_type: 'software_test' as const,
      legalConclusion: 'NOT_DETERMINED' as const,
      allPortsOpenForTransparency: fullAudit.allPortsOpenForTransparency,
      complianceStatus: isFullyCompliant
        ? 'KOMPATIBEL (TF 1766 & RF 11:14 OK · SAMTLIGA PORTAR ÖPPNA)'
        : gov.censorshipReview.rf1114Activated
          ? 'KONSTITUTIONELL KONFLIKT (RF 11:14 AKTIVERAD)'
          : 'BEGRÄNSAD / AVVIKELSE AKTIV',
      finalVerdict: gov.censorshipReview.finalVerdict,
      allGatesPassed: gov.allGatesPassed,
      rf1114Activated: gov.censorshipReview.rf1114Activated,
      rf106LimitReached: gov.censorshipReview.rf106LimitReached,
      feuLimitsTriggered: gov.censorshipReview.feuLimitsTriggered,
      holdWriteMasterSeal: quad.holdWriteMasterSeal,
      shadowIndexIOff: quad.shadowIndexIOff,
      totalScaleLockScore: gov.totalScaleLockScore,
      waveLock1to1: gov.waveLock1to1,
      harmonic1to8: gov.harmonic1to8,
      blackBoxAuditSummary: {
        totalCases: fullAudit.blackBoxAudit.total,
        passedCases: fullAudit.blackBoxAudit.passedMatrixChecks,
        failedCases: fullAudit.blackBoxAudit.failedMatrixChecks,
        rmsError: Number(fullAudit.blackBoxAudit.rmsError.toFixed(4)),
      },
      activeRootTracePortsCount: fullAudit.activeRootTracePortsCount,
      failedChecks: fullAudit.failedChecks,
      censorshipTestInput: input.censorshipInput,
      regulatoryGates: gov.gates,
      scaleLockComponents: gov.scaleLockComponents,
      censorshipReview: gov.censorshipReview,
    },
    coreConstantsSI: {
      exactConstants: {
        h_J_s: SI_CONSTANTS.h,
        hbar_J_s: SI_CONSTANTS.hbar,
        c_m_per_s: SI_CONSTANTS.c,
        cSquared_m2_per_s2: SI_CONSTANTS.cSquared,
        kB_J_per_K: SI_CONSTANTS.kB,
        hOverC2_kg_per_Hz: SI_CONSTANTS.hOverC2,
        orchOrNativeHz: SI_CONSTANTS.orchOrFreqHz,
        nominalCascadeCycleMs: SI_CONSTANTS.cascadeCycleMs,
      },
      liveCarrierSync: liveSync,
      nominal8HzSync: nominal8Hz,
    },
    simulationVariables: {
      parameters: input.params,
      dilatonAndGolayControls: {
        omegaBD: input.omegaBD,
        chameleonIndexN: input.chameleonIndexN,
        golayErrorMask: input.golayErrorMask,
        golayErrorMaskHex: `0x${input.golayErrorMask.toString(16).padStart(6, '0')}`,
        infoWord12Hex: `0x${input.infoWord12.toString(16).padStart(3, '0')}`,
        receivedWord24Hex: `0x${input.receivedWord24.toString(16).padStart(6, '0')}`,
      },
      canvasLayers: input.layers,
      invariants: input.metrics,
      eta7834Feedback: input.eta7834,
      oscillatorNodesCount: input.nodes.length,
      oscillatorNodes: input.nodes.map((n) => ({
        id: n.id,
        x: Number(n.x.toFixed(4)),
        y: Number(n.y.toFixed(4)),
        theta: Number(n.theta.toFixed(4)),
        omega: Number(n.omega.toFixed(4)),
        coherence: Number(n.coherence.toFixed(4)),
        driftEnergy: Number(n.driftEnergy.toFixed(4)),
        clusterId: n.clusterId ?? 0,
        correctionPulse: Number((n.correctionPulse ?? 0).toFixed(4)),
      })),
    },
    derivedPhysics: input.physics,
    odinOsRuntime: {
      architecture: input.kernel.architecture,
      webOsBase: input.kernel.webOsBase,
      clockCrystalHz: input.kernel.clockCrystalHz,
      nativeOperatorHz: input.kernel.nativeOperatorHz,
      schedulerPulseHz: input.kernel.schedulerPulseHz,
      gridSyncHz: input.kernel.gridSyncHz,
      processes: input.kernel.processes,
      virtualFiles: input.kernel.files,
      skills: input.skills.map((s) => ({
        id: s.id,
        command: s.command,
        name: s.name,
        category: s.category,
        enabled: s.enabled,
      })),
      swarm: {
        topology: input.swarmTopology,
        agents: input.swarmAgents.map((a) => ({
          id: a.id,
          name: a.name,
          verifierRole: a.verifierRole,
          frequencyBand: a.frequencyBand,
          enabled: a.enabled,
        })),
      },
      cliMacros: input.cliMacros,
      chatState: {
        mode: input.chatMode,
        scopeFilter: input.chatScopeFilter,
        totalMessages: input.chatMessageCount,
      },
    },
    liveNodesAndOrchestra: {
      telemetryStatus: input.liveTelemetry?.status ?? 'offline',
      lastUpdatedAt: input.liveTelemetry?.lastUpdatedAt ?? null,
      odinsEye: odinsEye
        ? {
            source: odinsEye.source,
            epistemic_tag: odinsEye.epistemic_tag,
            gates_passed: odinsEye.gates_passed,
            gates_total: odinsEye.gates_total,
            r0: odinsEye.r0,
            omega1766: odinsEye.omega1766,
            pi1772: odinsEye.pi1772,
            rf_ratio: odinsEye.rf_ratio,
          }
        : null,
      orchestraStatus: orch
        ? {
            sourceRoute: '/api/odinos/orchestra/status',
            epistemic_tag: orch.epistemic_tag,
            ledger_file: orch.ledger_file,
            total_events: orch.total_events,
            total_saved_cloud_tokens: orch.total_saved_cloud_tokens,
            tiers: orch.tiers,
            chain_valid: orch.chain.valid,
            chain_checked: orch.chain.checked,
            head_hash: orch.chain.head_hash,
            recent_events: orch.recent_events,
          }
        : {
            sourceRoute: '/api/odinos/orchestra/status',
            epistemic_tag: '[DER]' as const,
            status: 'offline_fallback',
          },
      liveAgents: {
        sourceRoute: '/api/odinos/agents',
        defaultEngine: agents?.default_engine ?? 'ajax',
        ajaxEnableThinking: false as const,
        nodes: agents ? agents.agents : FALLBACK_L2_AGENT_BOXES,
      },
    },
    taskQueueAndAudit: {
      prioritizedTasks: input.tasks,
      reprioritizationEvents: input.reprioEvents,
      recoveryCycles: input.records,
      simulationEvents: input.simEvents,
    },
  };
}
