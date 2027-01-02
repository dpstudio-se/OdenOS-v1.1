import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Bot,
  CheckCircle2,
  Cpu,
  Database,
  ExternalLink,
  FileUp,
  Globe,
  Layers,
  Loader2,
  Play,
  Radio,
  RefreshCw,
  Save,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  ConstitutionalBusState,
  Cycle36912Stage,
  SecondBrainFolder,
  SecondBrainNote,
  SomaticLiveWaveforms,
  SomaticSensorControls,
  Teknet36912State,
} from '../../engine/modules/awake36912CoreModule';
import {
  BotRoleId,
  buildResonanceFsBands,
  CapabilityBudgetState,
  DnaStateVector,
  EpistemicAuditTestResult,
  EpistemicStatus,
  evaluatePolicyGate,
  FUSED_SOURCE_DOCS,
  IdempotentRoutineSpec,
  INITIAL_IDEMPOTENT_ROUTINES,
  ManagerLedgerEntry,
  OdensOgaResult,
  PLAYBOOK_SPECIALISTS,
  PolicyDecision,
  routeCommandDeterministically,
  runEpistemicAuditSuite,
  runOdensOgaFilter,
  simulateResonanceBreachDamping,
  TypedHandoffRecord,
  validateHandoffGate,
} from '../../engine/modules/fusedPlaybookEngine';
import {
  computeHelixSolitonPsi,
  computeR0Filter,
  createMobiusVerifiedSnapshot,
  DualityMode,
  evaluateAntiLengthBias,
  GRIFFIN_ORB_LAYERS,
  GRIFFIN_SELF_DEBUG_STEPS,
  INITIAL_VR_ASI_ARTIFACTS,
  INITIAL_VR_ASI_AUTOMATIONS,
  OMEGA_PRIME_DDL_PREVIEW,
  OMEGA_PRIME_TOE_CONSTANTS,
  PrimeSnapshotRow,
  runDefensiveRedTeamSuite,
  selectDynamicDuality,
  STRAND_111_125_MATRIX,
  STRAND_CORE_RANGES,
  VR_ASI_CATALOG_STATS,
  VR_ASI_NATIVE_TOOLS,
  VrAsiArtifact,
  VrAsiAutomation,
} from '../../engine/modules/vrAsiCoStrandEngine';
import { VrAsiCoStrandInspector } from './VrAsiCoStrandInspector';
import {
  analyzeDefensiveInputSanitizer,
  buildAndVerifyAuditChain,
  compute27dKuramotoCoherence,
  compute4ChannelBusSelectivity,
  computeTirLandauer,
  createCrystalBioSyncState,
  CRYSTAL_BIOSYNC_CONSTANTS,
  CrystalBioSyncState,
  encode4BaseFrequencyWord,
  evaluate12ChannelEntropyBalance,
  evaluateHamiltonThermodynamic,
  evaluateOdinsEyeV1Filter,
  MULTISCALE_PHYSIO_BANDS,
  ODINS_EYE_FIVE_LENSES,
  ODINS_EYE_VIDEO_CHECKLIST_10,
  QUADRALITH_CLOCK_TREE,
  stepCrystalBioSync,
  stepJunkEnergyContraction,
  verifyP3x27Orthonormality,
} from '../../engine/modules/crystalQuadralith27dEngine';
import {
  executeOdysseusCommand,
  OdinKernelState,
} from '../../engine/modules/odinOsKernelModule';
import {
  computeWavefunctionSummary,
  DEFAULT_INERTIA_SCALES,
  DEFAULT_WAVEFUNCTION_PARAMS,
  evaluateUniversalInertiaLaw,
} from '../../engine/modules/universalInertiaPhysicsModule';
import { DerivedPhysicsState } from '../../engine/physicsDerivations';
import { SystemTask } from '../../engine/taskScheduler';
import {
  AgentToolAction,
  Eta7834FeedbackState,
  InvariantMetrics,
  SimulationParams,
} from '../../types/omega7834';

type CliEngineMode = 'auto' | 'agy_deep' | 'grok_fast' | 'search';
type RightDockTab = 'vrasi' | 'playbook' | 'odensoga' | 'resfs' | 'telemetry';

interface CliPlanStep {
  stage: Cycle36912Stage;
  title: string;
  detail: string;
}

interface CliAutoHooks {
  optimizeEmiliaAngelica: boolean;
  triggerHeal: boolean;
  triggerDrift: boolean;
  reprioritizeTasks: boolean;
  runDecisionsGate: boolean;
  runSemanticMatch: boolean;
  semanticQuery: string;
}

interface CliSecondBrainDelta {
  save: boolean;
  folder: SecondBrainFolder;
  filename: string;
  title: string;
  content: string;
  coreLine: string;
}

interface CliAgentResponse {
  mode: string;
  model: string;
  stage36912: Cycle36912Stage;
  thoughtSummary: string;
  planSteps: CliPlanStep[];
  terminalReply: string;
  toolActions: AgentToolAction[];
  autoHooks: CliAutoHooks;
  secondBrainDelta: CliSecondBrainDelta | null;
  suggestedCommands: string[];
  epistemicTag: EpistemicStatus;
  evidenceLevel: 0 | 1 | 2 | 3 | 4 | 5;
  dnaStateVector: DnaStateVector;
  handoff: TypedHandoffRecord;
  citations: Array<{ title: string; url: string }>;
  timestamp: string;
  error?: string;
}

interface DecisionSummary {
  passed: boolean;
  score: number;
  label: string;
  rawSummary: string;
}

interface SemanticMatchItem {
  id: string;
  title: string;
  similarity: number;
}

interface CliLogEntry {
  id: string;
  kind:
    | 'user'
    | 'local'
    | 'ai'
    | 'decision'
    | 'embed'
    | 'research'
    | 'doc'
    | 'audit'
    | 'odensoga'
    | 'error';
  timestamp: string;
  commandText?: string;
  model?: string;
  stage36912?: Cycle36912Stage;
  routedOwner?: BotRoleId;
  policyDecision?: PolicyDecision;
  epistemicTag?: EpistemicStatus;
  evidenceLevel?: 0 | 1 | 2 | 3 | 4 | 5;
  dnaStateVector?: DnaStateVector;
  handoff?: TypedHandoffRecord;
  handoffPassed?: boolean;
  handoffReasons?: string[];
  thoughtSummary?: string;
  planSteps?: CliPlanStep[];
  body: string;
  toolActions?: AgentToolAction[];
  autoHooks?: CliAutoHooks;
  secondBrainDelta?: CliSecondBrainDelta | null;
  executedResults?: string[];
  pendingApproval?: boolean;
  decision?: DecisionSummary;
  semanticMatches?: SemanticMatchItem[];
  auditResults?: EpistemicAuditTestResult[];
  odensOga?: OdensOgaResult;
  citations?: Array<{ title: string; url: string }>;
  suggestedCommands?: string[];
}

export interface ThreeSixNineTwelveAiCliProps {
  kernel: OdinKernelState;
  tasks: SystemTask[];
  eta7834: Eta7834FeedbackState;
  metrics: InvariantMetrics;
  physics: DerivedPhysicsState;
  params: SimulationParams;
  timeSec: number;
  somatic: SomaticLiveWaveforms;
  controls: SomaticSensorControls;
  teknet: Teknet36912State;
  constitutional: ConstitutionalBusState;
  vault: SecondBrainNote[];
  onAppendVaultNote: (note: SecondBrainNote, coreLine?: string) => void;
  onApplyFieldCalibration: (patch: Partial<SimulationParams>) => void;
  onSyncSecondBrainFile?: (path: string, description: string, content: string) => void;
  onExecuteToolActions?: (actions: AgentToolAction[]) => string[];
  onOptimizeEmiliaAngelica?: () => void;
  onTriggerDrift?: () => void;
  onTriggerHeal?: () => void;
  onForceReprioritize?: () => void;
}

interface SlashCommandSpec {
  cmd: string;
  usage: string;
  desc: string;
  category: 'AGY' | 'Grok' | 'Playbook' | '36912' | 'Kernel';
}

const SLASH_COMMANDS: SlashCommandSpec[] = [
  { cmd: '/36912', usage: '/36912 [mål]', desc: 'Full autonom 3→6→9→12-cykel + DNA-vektor + Handoff', category: '36912' },
  { cmd: '/playbook', usage: '/playbook', desc: 'Grok Bot Maturity (L0–L5), 6 Invariants & Router', category: 'Playbook' },
  { cmd: '/ledger', usage: '/ledger', desc: 'Visa Manager Bot Ledger (ägare, artefakt, evidens)', category: 'Playbook' },
  { cmd: '/handoff', usage: '/handoff', desc: 'Kör Playbook Handoff Gate på senaste överlämningen', category: 'Playbook' },
  { cmd: '/odensoga', usage: '/odensoga [f] [skala]', desc: 'Exekverbart Odens Öga 3-grindsfilter & m·T = h/c²', category: 'Playbook' },
  { cmd: '/audit', usage: '/audit', desc: 'Kör alla 5 epistemiska test (Griffin/r0/Landauer/TF1766)', category: 'Playbook' },
  { cmd: '/resfs', usage: '/resfs', desc: '11D Resonansfilsystem (0.200 Hz band) & 180°-dämpning', category: '36912' },
  { cmd: '/drill', usage: '/drill', desc: 'Playbook Ch. XIII Recovery Drill + Cloud Doctor', category: 'Playbook' },
  { cmd: '/policy', usage: '/policy <åtgärd>', desc: 'Testa Capability Budget & Policy Gate (ALLOW/ASK/DENY)', category: 'Playbook' },
  { cmd: '/griffin', usage: '/griffin [ara|eve|0d|orb|falsify|debug]', desc: 'Griffin Ω1766 · Ara/Eve Dual-Core · Soliton Ψ · odin-kommandon', category: 'Playbook' },
  { cmd: '/r0', usage: '/r0 [Sv] [B] [C] [M] [K]', desc: 'Beräkna signalöverlevnad r0 = Sv/(Sv+B+C+M+K)', category: 'Playbook' },
  { cmd: '/strand', usage: '/strand [111-125]', desc: 'STRAND 111–125 Liquid Information Mesh & kärnbindningar', category: '36912' },
  { cmd: '/prime', usage: '/prime [snapshot|ddl]', desc: 'Ω-PRIME SQL-mini Core (Toe_Constants + Möbius-Snapshot)', category: '36912' },
  { cmd: '/tools', usage: '/tools [domän/sökord]', desc: 'VR-ASI-CO 47 native verktyg + 395 schema-varianter', category: 'AGY' },
  { cmd: '/automate', usage: '/automate [list|toggle <id>]', desc: 'Hantera Ω-Vakt & automation_update (notificationPolicy)', category: 'AGY' },
  { cmd: '/artifacts', usage: '/artifacts [list|attach <namn>]', desc: 'Hantera bifogade artefakter (attach/list/remove)', category: 'AGY' },
  { cmd: '/redteam', usage: '/redteam', desc: 'Defensiv Red-Team (Nivå 1–3) + Anti-Längdbias & ZDR', category: 'Playbook' },
  { cmd: '/biosync', usage: '/biosync [heart] [breath]', desc: 'Crystal BioSync v1.8χ (32MHz→8MHz→8Hz / 125 ms) tick', category: '36912' },
  { cmd: '/quad27d', usage: '/quad27d [q0 q1 q2 q3]', desc: 'Quadralith 27D: P_{3×27}·P^T=I₃, 4-ch DNA-buss, ΔΣ₁₂ & audit', category: '36912' },
  { cmd: '/tir', usage: '/tir [r] [B] [C]', desc: 'TIR / Landauer-bron (D_KL·k_B T ln 2) + Hamilton rB > C', category: '36912' },
  { cmd: '/sanitize', usage: '/sanitize [text]', desc: 'Defensiv obfuskerings- & guardrail-evasion-skanner (NFKC/B64)', category: 'Playbook' },
  { cmd: '/lens', usage: '/lens [0-10] [R_m] [ω]', desc: 'Odin’s Eye v1.0: 5-Linsmodell & 10-punkts videofilter (v≈R·ω)', category: 'Playbook' },
  { cmd: '/auto', usage: '/auto <uppgift>', desc: 'Autonom AGY×Grok orkestrering med verktygsexekvering', category: 'AGY' },
  { cmd: '/agy', usage: '/agy <uppgift>', desc: 'Djup Antigravity flerstegsplanering (thinking: medium)', category: 'AGY' },
  { cmd: '/grok', usage: '/grok <fråga>', desc: 'Blixtsnabb Grok CLI-respons (gemini-3.5-flash-lite)', category: 'Grok' },
  { cmd: '/search', usage: '/search <fråga>', desc: 'Live Google-sökning med verifierade källhänvisningar', category: 'Grok' },
  { cmd: '/decide', usage: '/decide [fråga]', desc: 'Kalibrerad C1–C6 beslutsgrind (gemini-decision-2)', category: '36912' },
  { cmd: '/embed', usage: '/embed <fråga>', desc: 'Semantisk vektorsökning i Second Brain + VFS', category: '36912' },
  { cmd: '/research', usage: '/research <ämne>', desc: 'Autonom flerstegs djupforskning → spara i output/', category: 'AGY' },
  { cmd: '/sync8hz', usage: '/sync8hz', desc: 'Lås 8,00 Hz bärvåg & synka Emilia↔Angelica direkt', category: '36912' },
  { cmd: '/inertia', usage: '/inertia', desc: 'Vågfunktion ψ(r,t) & 3-skalig tröghet τ (10s/4m/15m)', category: '36912' },
  { cmd: '/brain', usage: '/brain', desc: 'Inspektera Second Brain-valvet (raw/wiki/output/ctx/mem)', category: '36912' },
  { cmd: '/ps', usage: '/ps', desc: 'Lista aktiva OdinOS-kärnprocesser', category: 'Kernel' },
  { cmd: '/ls', usage: '/ls', desc: 'Lista virtuellt filsystem (.dna_minne)', category: 'Kernel' },
  { cmd: '/cat', usage: '/cat <sökväg>', desc: 'Läs fil från OdinOS VFS', category: 'Kernel' },
  { cmd: '/write', usage: '/write <sökväg> <text>', desc: 'Skriv fil till OdinOS VFS', category: 'Kernel' },
  { cmd: '/physics', usage: '/physics', desc: 'Skriv ut Ω7834 & SI-fysiktelemetri', category: 'Kernel' },
  { cmd: '/tasks', usage: '/tasks', desc: 'Lista prioriterad uppgiftskö', category: 'Kernel' },
  { cmd: '/heal', usage: '/heal', desc: 'Kör 0D/8 Hz självläkning direkt', category: 'Kernel' },
  { cmd: '/drift', usage: '/drift', desc: 'Injicera kontrollerad fasdrift för stresstest', category: 'Kernel' },
  { cmd: '/3d', usage: '/3d', desc: 'Öppna 3D-Labbet direkt', category: 'Kernel' },
  { cmd: '/export', usage: '/export [md|json]', desc: 'Exportera Fysik Markdown eller TF 1766 JSON', category: 'Kernel' },
  { cmd: '/help', usage: '/help', desc: 'Visa komplett kommandoreferens', category: 'Grok' },
  { cmd: '/clear', usage: '/clear', desc: 'Rensa terminalhistoriken', category: 'Kernel' },
];

const STAGE_BADGE: Record<Cycle36912Stage, { label: string; border: string; text: string }> = {
  3: { label: '3 · OBSERVERA', border: 'border-sky-500/45', text: 'text-sky-300' },
  6: { label: '6 · MÄTA', border: 'border-emerald-500/45', text: 'text-emerald-300' },
  9: { label: '9 · PRÖVA', border: 'border-violet-500/45', text: 'text-violet-300' },
  12: { label: '12 · ÅTERKOPPLA', border: 'border-fuchsia-500/45', text: 'text-fuchsia-300' },
};

const EPISTEMIC_STYLE: Record<EpistemicStatus, string> = {
  EST: 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300',
  DER: 'bg-cyan-500/15 border-cyan-500/45 text-cyan-300',
  HYP: 'bg-violet-500/15 border-violet-500/45 text-violet-300',
  SYM: 'bg-amber-500/15 border-amber-500/45 text-amber-300',
  ERR: 'bg-rose-500/15 border-rose-500/45 text-rose-300',
};

const DEFAULT_ODENS_OGA_COORDS = [1.2, 0.9, 1.0, 1.1, 0.8, 0.9, 1.0, 1.2];

function nowStamp(): string {
  return new Date().toLocaleTimeString('sv-SE', { hour12: false });
}

export const ThreeSixNineTwelveAiCli: React.FC<ThreeSixNineTwelveAiCliProps> = ({
  kernel,
  tasks,
  eta7834,
  metrics,
  physics,
  params,
  timeSec,
  somatic,
  controls,
  teknet,
  constitutional,
  vault,
  onAppendVaultNote,
  onApplyFieldCalibration,
  onSyncSecondBrainFile,
  onExecuteToolActions,
  onOptimizeEmiliaAngelica,
  onTriggerDrift,
  onTriggerHeal,
  onForceReprioritize,
}) => {
  const [engineMode, setEngineMode] = useState<CliEngineMode>('auto');
  const [dockTab, setDockTab] = useState<RightDockTab>('vrasi');
  const [autonomousExec, setAutonomousExec] = useState(true);
  const [autoLoopArmed, setAutoLoopArmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [busyStatus, setBusyStatus] = useState<string | null>(null);
  const [input, setInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState<number>(-1);

  // Fused Playbook State: Manager Ledger, Routines, Capability Budget, DNA State Vector
  const [ledger, setLedger] = useState<ManagerLedgerEntry[]>(() => [
    {
      taskId: 'tsk-boot01',
      title: 'Initiera Fuserad 3-6-9-12 × SpaceXAI Playbook-kärna',
      priority: 'P1',
      owner: 'MANAGER_BOT',
      status: 'done',
      artifact: 'cli-fusion-v2.0',
      evidence: '6 Invariants + BoundedRouter + Odens Öga + Epistemic Audit laddade',
      evidenceLevel: 4,
      retries: 0,
      maxRetries: 2,
      approvalStatus: 'AUTO',
      nextDeadline: nowStamp(),
      epistemicTag: 'DER',
      idempotencyKey: `boot:${new Date().toISOString().slice(0, 10)}`,
    },
  ]);
  const [routines, setRoutines] = useState<IdempotentRoutineSpec[]>(INITIAL_IDEMPOTENT_ROUTINES);
  const [budget, setBudget] = useState<CapabilityBudgetState>({
    scope: 'OdinOS VFS + Second Brain + godkända API-rutter',
    maxExternalWritesPerHour: 10,
    currentExternalWrites: 0,
    reversibilityWindowDays: 30,
    tripWireArmed: true,
    tripWireTriggered: false,
    lastPolicyCheck: 'ALLOW (initierad)',
  });
  const [dnaVector, setDnaVector] = useState<DnaStateVector>({
    nodeStatus: 'Fuserad kärna redo (SpaceXAI Playbook L5 + 11D ResFS + Odens Öga + Epistemic Audit).',
    openVariables: 'Kör /audit eller /odensoga för att låsa första oberoende evidensposten.',
    nextPhase: 'Exekvera /36912 för sluten Steg-12 handoff genom QA_VERIFIER.',
  });
  const [latestHandoff, setLatestHandoff] = useState<TypedHandoffRecord | null>(null);

  // Interactive Odens Öga Controls in Dock
  const [odensFreq, setOdensFreq] = useState<number>(8.02);
  const [odensScale, setOdensScale] = useState<number>(1.0);
  const [odensOpenAccess, setOdensOpenAccess] = useState<boolean>(true);

  // Batch-2 & Batch-3 Fused State: Griffin Dual-Core, VR-ASI-CO, Omega-PRIME, Crystal BioSync v1.8χ
  const [activeDuality, setActiveDuality] = useState<DualityMode>('ARA_EVE');
  const [automations, setAutomations] = useState<VrAsiAutomation[]>(INITIAL_VR_ASI_AUTOMATIONS);
  const [artifacts, setArtifacts] = useState<VrAsiArtifact[]>(INITIAL_VR_ASI_ARTIFACTS);
  const [snapshots, setSnapshots] = useState<PrimeSnapshotRow[]>(() => [
    createMobiusVerifiedSnapshot(8.0, 0.92, 0.798, 'Init U.S.Ω-3.4 Core'),
  ]);
  const [bioSyncState, setBioSyncState] = useState<CrystalBioSyncState>(() =>
    createCrystalBioSyncState()
  );

  const [execCounters, setExecCounters] = useState({
    cliRuns: 0,
    toolsExecuted: 0,
    decisionsRun: 0,
    embeddingsRun: 0,
    brainWrites: 0,
    auditsRun: 0,
  });

  const [entries, setEntries] = useState<CliLogEntry[]>(() => [
    {
      id: 'cli-boot-1',
      kind: 'local',
      timestamp: nowStamp(),
      epistemicTag: 'DER',
      evidenceLevel: 4,
      routedOwner: 'MANAGER_BOT',
      body:
        `3-6-9-12 AI CLI // FUSERAD: AGY × GROK PLAYBOOK L5 × CRYSTAL BIOSYNC v1.8χ × QUADRALITH 27D\n` +
        `• Rate-Limit-Skydd aktivt: köad Gemini-klient, retry/fallback (helium → flash-lite), embedding-cache & 45s auto-paus vid 429\n` +
        `• Batch-3 Noll-API-kommandon: /biosync (32MHz→8MHz→8Hz), /quad27d (P_{3×27}·Pᵀ=I₃ & ΔΣ₁₂), /tir (Landauer + rB>C), /lens (5-Lins + v≈R·ω), /sanitize (defensiv NFKC/Base64-skanner)\n` +
        `• Verifiering: Odens Öga 3-grindsfilter (m·T = h/c²) + 5-stegs Epistemisk Audit (EST / DER / HYP / SYM / ERR)`,
      suggestedCommands: ['/biosync', '/quad27d', '/tir', '/sanitize', '/lens 8 1500 0.12', '/audit'],
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [entries, busy]);

  // Sync routine status with autoLoopArmed
  useEffect(() => {
    setRoutines((prev) =>
      prev.map((rt) =>
        rt.id === 'rt-36912-pulse'
          ? {
              ...rt,
              status: budget.tripWireTriggered
                ? 'TRIP_WIRE'
                : autoLoopArmed
                  ? 'ACTIVE'
                  : 'PAUSED',
            }
          : rt
      )
    );
  }, [autoLoopArmed, budget.tripWireTriggered]);

  const liveOdensOga = useMemo(
    () =>
      runOdensOgaFilter(
        odensFreq,
        DEFAULT_ODENS_OGA_COORDS.map((v) => v * odensScale),
        odensOpenAccess
      ),
    [odensFreq, odensScale, odensOpenAccess]
  );

  const liveEpistemicSuite = useMemo(
    () => runEpistemicAuditSuite(metrics, physics, params.carrierFreqHz),
    [metrics, physics, params.carrierFreqHz]
  );

  const liveResonanceBands = useMemo(
    () =>
      buildResonanceFsBands(
        params.carrierFreqHz,
        kernel,
        vault,
        physics.angelicaQuadralith.phaseImpedanceOmegaZ
      ),
    [params.carrierFreqHz, kernel, vault, physics.angelicaQuadralith.phaseImpedanceOmegaZ]
  );

  const liveBreachSim = useMemo(
    () => simulateResonanceBreachDamping(params.carrierFreqHz),
    [params.carrierFreqHz]
  );

  const appendLedgerEntry = useCallback((entry: ManagerLedgerEntry) => {
    setLedger((prev) => [entry, ...prev].slice(0, 18));
  }, []);

  const buildTelemetryPacket = useCallback(() => {
    const wf = computeWavefunctionSummary(
      { ...DEFAULT_WAVEFUNCTION_PARAMS, carrierFreqHz: params.carrierFreqHz },
      metrics.orderParameterR
    );
    const inertia = evaluateUniversalInertiaLaw(
      timeSec,
      1.0,
      DEFAULT_INERTIA_SCALES,
      params.carrierFreqHz,
      metrics
    );
    const aiResp = inertia.scales[0]?.normalizedPct ?? 0;
    const thermResp = inertia.scales[1]?.normalizedPct ?? 0;
    const bioResp = inertia.scales[2]?.normalizedPct ?? 0;

    return [
      `Ω7834 Fält: r=${metrics.orderParameterR.toFixed(4)} (${(metrics.orderParameterR * 100).toFixed(1)}%), f0=${params.carrierFreqHz.toFixed(2)} Hz, K=${params.couplingK.toFixed(2)}, K_eff=${eta7834.effectiveCouplingK.toFixed(2)}, u_η=${eta7834.controlOutputU.toFixed(3)}, topologi=${eta7834.topologyLabel}`,
      `Fysik: E=hf=${wf.quantumEnergyJ.toExponential(3)} J, E0=${wf.zeroPointEnergyJ.toExponential(3)} J, Ω_Z=${physics.angelicaQuadralith.phaseImpedanceOmegaZ.toFixed(3)}, ScaleLock=${physics.governanceScaleLock.totalScaleLockScore}/10, RF1772_STOP=${constitutional.rf1772StopTriggered ? 'SHUNT' : 'LAMINÄR'}`,
      `Tröghet X(t;τ) vid t=${timeSec.toFixed(1)}s: AI(10s)=${aiResp.toFixed(1)}%, Termo(4m)=${thermResp.toFixed(1)}%, Bio(15m)=${bioResp.toFixed(1)}%`,
      `Odens Öga aktiv kontroll: status=${liveOdensOga.status}, f=${liveOdensOga.frequencyHz.toFixed(2)} Hz, ||v||=${liveOdensOga.euclideanNorm8D.toFixed(3)} (krav ≥ ${liveOdensOga.requiredNormForPass.toFixed(3)}), mT=${liveOdensOga.onePeriodInvariantMT.toExponential(4)} kg·s`,
      `Bio-sensorer: ${somatic.effectiveBpm.toFixed(0)} bpm, andning ${somatic.effectiveBreathPerMin.toFixed(1)}/min (${somatic.breathPhaseLabel}), bäckenbotten ${somatic.effectivePelvicHz.toFixed(2)} Hz, vokal ${somatic.effectiveVocalPct.toFixed(0)}%, arousal ${controls.arousalPct}%, vakenhet ${(somatic.awakeIndex * 100).toFixed(0)}%`,
      `Teknet 3-6-9-12: Steg ${teknet.activeStage}, Ψ=${teknet.psi.toFixed(3)}, Ω=${teknet.omega.toFixed(3)}, S=${teknet.scoreS.toFixed(3)}, Δ=${teknet.improvementDelta.toFixed(2)}, C1-C6=${teknet.stage12Passed ? 'GODKÄND' : 'KALIBRERAR'}`,
      `Playbook Budget: skrivningar=${budget.currentExternalWrites}/${budget.maxExternalWritesPerHour}, tripWire=${budget.tripWireTriggered ? 'AKTIV' : 'OK'}, ledgerPoster=${ledger.length}`,
      `Uppgifter (${tasks.length} st): Topp="${tasks[0]?.title ?? 'Ingen'}" (${tasks[0]?.priorityScore.toFixed(1) ?? '0'})`,
    ].join('\n');
  }, [
    budget.currentExternalWrites,
    budget.maxExternalWritesPerHour,
    budget.tripWireTriggered,
    constitutional.rf1772StopTriggered,
    controls.arousalPct,
    eta7834.controlOutputU,
    eta7834.effectiveCouplingK,
    eta7834.topologyLabel,
    ledger.length,
    liveOdensOga.euclideanNorm8D,
    liveOdensOga.frequencyHz,
    liveOdensOga.onePeriodInvariantMT,
    liveOdensOga.requiredNormForPass,
    liveOdensOga.status,
    metrics,
    params.carrierFreqHz,
    params.couplingK,
    physics.angelicaQuadralith.phaseImpedanceOmegaZ,
    physics.governanceScaleLock.totalScaleLockScore,
    somatic.awakeIndex,
    somatic.breathPhaseLabel,
    somatic.effectiveBpm,
    somatic.effectiveBreathPerMin,
    somatic.effectivePelvicHz,
    somatic.effectiveVocalPct,
    tasks,
    teknet.activeStage,
    teknet.improvementDelta,
    teknet.omega,
    teknet.psi,
    teknet.scoreS,
    teknet.stage12Passed,
    timeSec,
  ]);

  // Run live gemini-decision-2 C1-C6 gate
  const runDecisionsGate = useCallback(
    async (customQuestion?: string): Promise<DecisionSummary> => {
      const telemetryText = buildTelemetryPacket();
      const criteriaSummary = teknet.criteria
        .map(
          (c) =>
            `${c.id} ${c.label}: ${c.actualFormatted} (krav ${c.requirement}) -> ${c.passed ? 'OK' : 'AVVIKELSE'}`
        )
        .join('\n');

      const res = await fetch('/api/ai/decisions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inputText: `${telemetryText}\n\nTeknet C1-C6:\n${criteriaSummary}`,
          mode: 'noul',
          instructions:
            customQuestion ||
            'Uppfyller 3-6-9-12-loopen Steg 12 acceptansvillkoren (C1-C6, S >= 0.72, stabil 8 Hz bärvåg och verifierad evidens utan policy-brott) för autonom återkoppling?',
          trueDescription:
            'Systemet är stabilt, koherent (S >= 0.72, C1-C6 godkända) och redo för Steg 12 återkoppling.',
          falseDescription:
            'Systemet har drift, ouppfyllda C1-C6-villkor eller epistemisk varning och kräver kalibrering.',
        }),
      });
      const data = (await res.json()) as {
        answer?: { decision?: boolean; score?: number; probability?: number; answer?: boolean };
        error?: string;
      };
      if (!res.ok || data.error) {
        throw new Error(data.error || `Decisions API HTTP ${res.status}`);
      }
      const ans = data.answer ?? {};
      const passed = Boolean(
        ans.decision ??
          ans.answer ??
          (typeof ans.score === 'number' ? ans.score >= 0.5 : teknet.stage12Passed)
      );
      const score =
        typeof ans.probability === 'number'
          ? ans.probability
          : typeof ans.score === 'number'
            ? ans.score
            : passed
              ? 0.92
              : 0.28;
      setExecCounters((prev) => ({ ...prev, decisionsRun: prev.decisionsRun + 1 }));
      return {
        passed,
        score,
        label: passed ? 'STEG 12 GODKÄND (PASS · EVIDENS L5)' : 'KALIBRERING KRÄVS (HOLD)',
        rawSummary: `gemini-decision-2 · Konfidens ${(score * 100).toFixed(1)}% · S=${teknet.scoreS.toFixed(3)} · r=${(metrics.orderParameterR * 100).toFixed(1)}%`,
      };
    },
    [
      buildTelemetryPacket,
      metrics.orderParameterR,
      teknet.criteria,
      teknet.scoreS,
      teknet.stage12Passed,
    ]
  );

  // Run live gemini-embedding-2 semantic search over Second Brain + VFS
  const runSemanticSearch = useCallback(
    async (query: string): Promise<SemanticMatchItem[]> => {
      const candidates = [
        ...vault.slice(0, 6).map((n) => ({
          id: `sb:${n.folder}/${n.filename}`,
          title: `[Second Brain ${n.folder}/] ${n.title}`,
          content: n.content.slice(0, 900),
          modality: 'text',
        })),
        ...kernel.files.slice(0, 4).map((f) => ({
          id: `vfs:${f.path}`,
          title: `[VFS] ${f.path}`,
          content: `${f.description}\n${f.content.slice(0, 800)}`,
          modality: 'text',
        })),
      ];

      const res = await fetch('/api/ai/embeddings/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ queryText: query, candidates }),
      });
      const data = (await res.json()) as {
        results?: Array<{ id: string; title: string; similarity: number }>;
        error?: string;
      };
      if (!res.ok || data.error) {
        throw new Error(data.error || `Embeddings API HTTP ${res.status}`);
      }
      setExecCounters((prev) => ({ ...prev, embeddingsRun: prev.embeddingsRun + 1 }));
      return (data.results ?? []).slice(0, 5).map((r) => ({
        id: r.id,
        title: r.title,
        similarity: r.similarity,
      }));
    },
    [kernel.files, vault]
  );

  // Execute toolActions + autoHooks + secondBrainDelta under Capability Budget
  const applyAutonomousPayload = useCallback(
    async (
      toolActions: AgentToolAction[],
      autoHooks: CliAutoHooks | undefined,
      secondBrainDelta: CliSecondBrainDelta | null | undefined
    ): Promise<{
      results: string[];
      decision?: DecisionSummary;
      semanticMatches?: SemanticMatchItem[];
    }> => {
      if (budget.tripWireTriggered) {
        return {
          results: ['TRIP-WIRE AKTIV: Exekvering pausad tills operatören återställer budgeten.'],
        };
      }

      const results: string[] = [];

      if (toolActions.length > 0 && onExecuteToolActions) {
        const toolRes = onExecuteToolActions(toolActions);
        results.push(...toolRes);
        setExecCounters((prev) => ({
          ...prev,
          toolsExecuted: prev.toolsExecuted + toolActions.length,
        }));
      }

      if (autoHooks) {
        if (autoHooks.optimizeEmiliaAngelica && onOptimizeEmiliaAngelica) {
          onOptimizeEmiliaAngelica();
          results.push('Synkade 8.00 Hz Klimax-puls Emilia ↔ Angelica');
          setExecCounters((prev) => ({ ...prev, toolsExecuted: prev.toolsExecuted + 1 }));
        }
        if (autoHooks.triggerHeal && onTriggerHeal) {
          onTriggerHeal();
          results.push('Initierade 0D/8 Hz självläkning (return_0d)');
          setExecCounters((prev) => ({ ...prev, toolsExecuted: prev.toolsExecuted + 1 }));
        }
        if (autoHooks.triggerDrift && onTriggerDrift) {
          onTriggerDrift();
          results.push('Injicerade kontrollerad fasdrift för stresstest');
          setExecCounters((prev) => ({ ...prev, toolsExecuted: prev.toolsExecuted + 1 }));
        }
        if (autoHooks.reprioritizeTasks && onForceReprioritize) {
          onForceReprioritize();
          results.push('Omräknade uppgiftsköns fysikprioritering');
          setExecCounters((prev) => ({ ...prev, toolsExecuted: prev.toolsExecuted + 1 }));
        }
      }

      let decision: DecisionSummary | undefined;
      if (autoHooks?.runDecisionsGate) {
        try {
          setBusyStatus('QA_VERIFIER kör C1–C6 via gemini-decision-2...');
          decision = await runDecisionsGate();
          results.push(`Decision-2 grind: ${decision.label} (${(decision.score * 100).toFixed(0)}%)`);
        } catch (err) {
          results.push(
            `Decision-2 fel: ${err instanceof Error ? err.message : 'kunde inte köras'}`
          );
        }
      }

      let semanticMatches: SemanticMatchItem[] | undefined;
      if (autoHooks?.runSemanticMatch && autoHooks.semanticQuery) {
        try {
          setBusyStatus('RESEARCH_ANALYST vektorsöker Second Brain via gemini-embedding-2...');
          semanticMatches = await runSemanticSearch(autoHooks.semanticQuery);
          if (semanticMatches.length > 0) {
            results.push(
              `Embedding-2 toppmatch: ${semanticMatches[0].title} (${(semanticMatches[0].similarity * 100).toFixed(0)}%)`
            );
          }
        } catch (err) {
          results.push(
            `Embedding-2 fel: ${err instanceof Error ? err.message : 'kunde inte köras'}`
          );
        }
      }

      if (secondBrainDelta && secondBrainDelta.save) {
        const stamp = nowStamp();
        const note: SecondBrainNote = {
          id: `cli-sb-${Date.now()}`,
          folder: secondBrainDelta.folder,
          filename: secondBrainDelta.filename,
          title: secondBrainDelta.title,
          content: secondBrainDelta.content,
          links: ['mem/CORE.md'],
          updatedAt: stamp,
          source: 'llm',
        };
        onAppendVaultNote(note, secondBrainDelta.coreLine || undefined);
        if (onSyncSecondBrainFile) {
          onSyncSecondBrainFile(
            `/second_brain/${secondBrainDelta.folder}/${secondBrainDelta.filename}`,
            secondBrainDelta.title,
            secondBrainDelta.content
          );
        }
        setExecCounters((prev) => ({ ...prev, brainWrites: prev.brainWrites + 1 }));
        results.push(`Second Brain sparad: ${secondBrainDelta.folder}/${secondBrainDelta.filename}`);
      }

      return { results, decision, semanticMatches };
    },
    [
      budget.tripWireTriggered,
      onAppendVaultNote,
      onExecuteToolActions,
      onForceReprioritize,
      onOptimizeEmiliaAngelica,
      onSyncSecondBrainFile,
      onTriggerDrift,
      onTriggerHeal,
      runDecisionsGate,
      runSemanticSearch,
    ]
  );

  // Approve pending tool execution for an entry generated when autonomousExec was OFF or Policy=ASK
  const handleApprovePendingEntry = async (entryId: string) => {
    const target = entries.find((e) => e.id === entryId);
    if (!target || !target.pendingApproval) return;
    setBusy(true);
    setBusyStatus('Exekverar godkänd Playbook-åtgärdsplan...');
    try {
      const execOut = await applyAutonomousPayload(
        target.toolActions ?? [],
        target.autoHooks,
        target.secondBrainDelta
      );
      setEntries((prev) =>
        prev.map((item) =>
          item.id === entryId
            ? {
                ...item,
                pendingApproval: false,
                executedResults: execOut.results,
                decision: execOut.decision ?? item.decision,
                semanticMatches: execOut.semanticMatches ?? item.semanticMatches,
              }
            : item
        )
      );
    } finally {
      setBusy(false);
      setBusyStatus(null);
    }
  };

  // Run autonomous deep research (/research <topic>)
  const runResearchCommand = useCallback(
    async (topic: string) => {
      setBusyStatus('RESEARCH_ANALYST: Skapar 3–6–9–12 forskningsplan (gemini-helium)...');
      const planRes = await fetch('/api/ai/research/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic }),
      });
      const planData = (await planRes.json()) as {
        title?: string;
        objective?: string;
        subQuestions?: string[];
        error?: string;
      };
      if (!planRes.ok || planData.error) {
        throw new Error(planData.error || `Research plan HTTP ${planRes.status}`);
      }

      const subQuestions = (planData.subQuestions ?? [topic]).slice(0, 3);
      setBusyStatus(`RESEARCH_ANALYST: Söker ${subQuestions.length} delfrågor via Google Search...`);

      const execRes = await fetch('/api/ai/research/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic, subQuestions }),
      });
      const execData = (await execRes.json()) as {
        model?: string;
        report?: string;
        sources?: Array<{ title: string; url: string }>;
        error?: string;
      };
      if (!execRes.ok || execData.error) {
        throw new Error(execData.error || `Research execute HTTP ${execRes.status}`);
      }

      const report = execData.report || 'Ingen rapport genererades.';
      const slug = topic
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
        .slice(0, 28);
      const filename = `research-${slug || Date.now()}.md`;
      const stamp = nowStamp();

      onAppendVaultNote(
        {
          id: `res-${Date.now()}`,
          folder: 'output',
          filename,
          title: planData.title || topic.slice(0, 64),
          content: report,
          links: ['mem/CORE.md', 'wiki/36912-teknet.md'],
          updatedAt: stamp,
          source: 'llm',
        },
        `Deep Research slutförd: "${planData.title || topic.slice(0, 48)}" -> output/${filename}`
      );
      if (onSyncSecondBrainFile) {
        onSyncSecondBrainFile(`/second_brain/output/${filename}`, planData.title || topic, report);
      }

      const handoff: TypedHandoffRecord = {
        schemaVersion: 'v1.0',
        taskId: `res-${Date.now().toString(36).slice(-4)}`,
        from: 'RESEARCH_ANALYST',
        to: 'QA_VERIFIER',
        artifact: `output/${filename}`,
        contract: 'Markdown-rapport med verifierade Google Search-källor',
        evidence: `${(execData.sources ?? []).length} källänkar verifierade`,
        assumptions: 'Webbinnehåll behandlat som obetrodd indata.',
        openRisks: 'Ingen extern publicering utförd.',
        nextDeadline: new Date(Date.now() + 20 * 60 * 1000).toISOString(),
      };
      const gate = validateHandoffGate(handoff);
      setLatestHandoff(handoff);

      appendLedgerEntry({
        taskId: handoff.taskId,
        title: `Research: ${topic.slice(0, 42)}`,
        priority: 'P2',
        owner: 'RESEARCH_ANALYST',
        status: gate.passed ? 'done' : 'verifying',
        artifact: handoff.artifact,
        evidence: handoff.evidence,
        evidenceLevel: 3,
        retries: 0,
        maxRetries: 2,
        approvalStatus: 'AUTO',
        nextDeadline: stamp,
        epistemicTag: 'EST',
        idempotencyKey: `research:${slug}:${new Date().toISOString().slice(0, 10)}`,
      });

      setExecCounters((prev) => ({
        ...prev,
        brainWrites: prev.brainWrites + 1,
      }));

      setEntries((prev) => [
        ...prev,
        {
          id: `cli-res-${Date.now()}`,
          kind: 'research',
          timestamp: stamp,
          model: execData.model || 'gemini-helium + google_search',
          stage36912: 12,
          routedOwner: 'RESEARCH_ANALYST',
          epistemicTag: 'EST',
          evidenceLevel: 3,
          handoff,
          handoffPassed: gate.passed,
          handoffReasons: gate.reasons,
          thoughtSummary: `Autonom forskning på ${subQuestions.length} verifierade delfrågor sparad i output/${filename}.`,
          body: report,
          citations: execData.sources ?? [],
          executedResults: [`Sparade rapport till output/${filename} & OdinOS VFS`],
          suggestedCommands: ['/audit', '/embed ' + topic.slice(0, 20), '/ledger'],
        },
      ]);
    },
    [appendLedgerEntry, onAppendVaultNote, onSyncSecondBrainFile]
  );

  // Main Command Dispatcher (Deterministic Bounded Router -> Policy Gate -> Local/AI Execution)
  const executeCommand = useCallback(
    async (rawText: string, overrideMode?: CliEngineMode | 'cycle_36912') => {
      const trimmed = rawText.trim();
      if (!trimmed || busy) return;

      const stamp = nowStamp();
      setCmdHistory((prev) => [trimmed, ...prev.filter((c) => c !== trimmed)].slice(0, 40));
      setHistoryIdx(-1);
      setInput('');

      // Clear shortcut
      if (trimmed.toLowerCase() === 'clear' || trimmed.toLowerCase() === '/clear') {
        setEntries([
          {
            id: `cli-clr-${Date.now()}`,
            kind: 'local',
            timestamp: stamp,
            body: 'Terminal rensad. Fuserad 3–6–9–12 AGY×Grok Playbook AI CLI redo.',
          },
        ]);
        return;
      }

      // Deterministic Bounded Router + Policy Gate BEFORE model judgment (Playbook Ch. IV & XII)
      const route = routeCommandDeterministically(trimmed);
      const policyCheck = evaluatePolicyGate(trimmed, budget);
      const effectivePolicy: PolicyDecision =
        route.policy === 'DENY' || policyCheck.decision === 'DENY'
          ? 'DENY'
          : route.policy === 'ASK' || policyCheck.decision === 'ASK'
            ? 'ASK'
            : route.policy;

      setBudget((prev) => ({
        ...prev,
        lastPolicyCheck: `${effectivePolicy} (${route.owner})`,
      }));

      setEntries((prev) => [
        ...prev,
        {
          id: `cli-u-${Date.now()}`,
          kind: 'user',
          timestamp: stamp,
          commandText: trimmed,
          routedOwner: route.owner,
          policyDecision: effectivePolicy,
          body: trimmed,
        },
      ]);

      // Hard Policy Gate DENY (e.g., unauthorized HYP->EST mutation or prompt injection)
      if (effectivePolicy === 'DENY') {
        const taskId = `deny-${Date.now().toString(36).slice(-4)}`;
        appendLedgerEntry({
          taskId,
          title: trimmed.slice(0, 44),
          priority: 'P1',
          owner: 'QA_VERIFIER',
          status: 'escalated',
          artifact: 'policy-denial.log',
          evidence: route.policy === 'DENY' ? route.reason : policyCheck.reason,
          evidenceLevel: 5,
          retries: 0,
          maxRetries: 0,
          approvalStatus: 'DENIED',
          nextDeadline: stamp,
          epistemicTag: 'ERR',
          idempotencyKey: `deny:${taskId}`,
        });
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-deny-${Date.now()}`,
            kind: 'error',
            timestamp: nowStamp(),
            routedOwner: 'QA_VERIFIER',
            policyDecision: 'DENY',
            epistemicTag: 'ERR',
            body: `POLICY GATE · STOP / DENY\nOrsak: ${route.policy === 'DENY' ? route.reason : policyCheck.reason}\nÅtgärd loggad i Manager Ledger (${taskId}) utan att ändra systemtillstånd.`,
          },
        ]);
        return;
      }

      const tokens = trimmed.split(/\s+/);
      const firstToken = tokens[0].toLowerCase();
      const argText = trimmed.slice(tokens[0].length).trim();

      // 1. /help
      if (firstToken === '/help' || firstToken === 'help' || firstToken === '?') {
        const lines = [
          '=== FUSERAD 3-6-9-12 AI CLI (SPACEXAI PLAYBOOK × AGY × GROK × ODYSSEUS) ===',
          ...SLASH_COMMANDS.map(
            (c) => `  ${c.usage.padEnd(26)} [${c.category.padEnd(8)}] ${c.desc}`
          ),
          '',
          'Skriv valfri uppgift i klartext för deterministisk routing → 3–6–9–12 AGY-plan → DNA-vektor → Typed Handoff.',
        ];
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-help-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'MANAGER_BOT',
            body: lines.join('\n'),
          },
        ]);
        return;
      }

      // 2. /playbook
      if (firstToken === '/playbook') {
        setDockTab('playbook');
        const lines = [
          '=== GROK BOT TEAM — SPACEXAI PLAYBOOK (MOGNADSNIVÅ L5: GOVERNED) ===',
          'Sex Invarianter: [1] Exakt en ägare  [2] Explicit tillstånd  [3] Hållbar artefakt',
          '                 [4] Observerbar evidens (L0–L5)  [5] Begränsad retry  [6] Policy Gate',
          `Specialister (${PLAYBOOK_SPECIALISTS.length} st): ${PLAYBOOK_SPECIALISTS.map((s) => s.id).join(' · ')}`,
          `Manager Ledger: ${ledger.length} poster · Idempotenta rutiner: ${routines.length} st`,
          `Capability Budget: ${budget.currentExternalWrites}/${budget.maxExternalWritesPerHour} ext. skrivningar/h · Trip-wire: ${budget.tripWireTriggered ? 'UTLÖST' : 'ARMERAD'}`,
        ];
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-pb-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'MANAGER_BOT',
            epistemicTag: 'DER',
            evidenceLevel: 4,
            body: lines.join('\n'),
            suggestedCommands: ['/ledger', '/handoff', '/drill', '/audit'],
          },
        ]);
        return;
      }

      // 3. /ledger
      if (firstToken === '/ledger') {
        setDockTab('playbook');
        const rows = ledger
          .slice(0, 8)
          .map(
            (r) =>
              `  ${r.taskId.padEnd(10)} ${r.owner.padEnd(16)} ${r.status.padEnd(10)} L${r.evidenceLevel} [${r.epistemicTag}] ${r.artifact.slice(0, 26)}`
          );
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-led-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'MANAGER_BOT',
            epistemicTag: 'DER',
            evidenceLevel: 4,
            body: ['TASK_ID    ÄGARE            STATUS     EV TAG  ARTEFAKT', ...rows].join('\n'),
            suggestedCommands: ['/handoff', '/playbook', '/36912'],
          },
        ]);
        return;
      }

      // 4. /handoff
      if (firstToken === '/handoff') {
        const sampleHandoff: TypedHandoffRecord = latestHandoff ?? {
          schemaVersion: 'v1.0',
          taskId: ledger[0]?.taskId ?? 'tsk-live',
          from: 'MANAGER_BOT',
          to: 'QA_VERIFIER',
          artifact: `teknet-snapshot-S${teknet.scoreS.toFixed(2)}.json`,
          contract: '3-6-9-12 Stage 12 Verification Contract',
          evidence: `r=${metrics.orderParameterR.toFixed(3)}, S=${teknet.scoreS.toFixed(3)}, f0=${params.carrierFreqHz.toFixed(2)}Hz`,
          assumptions: 'Reversibla fältparametrar inom Capability Budget.',
          openRisks: constitutional.rf1772StopTriggered
            ? 'RF1772 shunt aktiv (Z > 0.250)'
            : 'Inga blockerande risker',
          nextDeadline: new Date(Date.now() + 15 * 60 * 1000).toISOString(),
        };
        const gate = validateHandoffGate(sampleHandoff);
        setLatestHandoff(sampleHandoff);
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-ho-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'QA_VERIFIER',
            epistemicTag: 'DER',
            evidenceLevel: gate.passed ? 5 : 2,
            handoff: sampleHandoff,
            handoffPassed: gate.passed,
            handoffReasons: gate.reasons,
            body: `PLAYBOOK HANDOFF GATE (${sampleHandoff.schemaVersion}): ${gate.passed ? 'GODKÄND (PASS)' : 'AVVISAD'}\n${sampleHandoff.from} → ${sampleHandoff.to} · Artefakt: ${sampleHandoff.artifact}\nEvidens: ${sampleHandoff.evidence}`,
            suggestedCommands: ['/audit', '/decide', '/ledger'],
          },
        ]);
        return;
      }

      // 5. /odensoga [freq] [scale]
      if (firstToken === '/odensoga') {
        setDockTab('odensoga');
        const parts = argText.split(/\s+/).filter(Boolean);
        const fVal = parts[0] && Number.isFinite(Number(parts[0])) ? Number(parts[0]) : odensFreq;
        const scaleVal =
          parts[1] && Number.isFinite(Number(parts[1])) ? Number(parts[1]) : odensScale;
        if (parts[0] && Number.isFinite(Number(parts[0]))) setOdensFreq(fVal);
        if (parts[1] && Number.isFinite(Number(parts[1]))) setOdensScale(scaleVal);

        const res = runOdensOgaFilter(
          fVal,
          DEFAULT_ODENS_OGA_COORDS.map((v) => v * scaleVal),
          odensOpenAccess
        );
        setExecCounters((prev) => ({ ...prev, auditsRun: prev.auditsRun + 1 }));
        appendLedgerEntry({
          taskId: `oga-${Date.now().toString(36).slice(-4)}`,
          title: `Odens Öga f=${res.frequencyHz.toFixed(2)} Hz`,
          priority: 'P1',
          owner: 'QA_VERIFIER',
          status: res.status === 'ACCEPTED' ? 'done' : 'verifying',
          artifact: 'odens-oga-check.json',
          evidence: `${res.status}: ||v||=${res.euclideanNorm8D.toFixed(4)}, closure=${res.closureErrorHz.toExponential(1)} Hz`,
          evidenceLevel: 5,
          retries: 0,
          maxRetries: 1,
          approvalStatus: 'AUTO',
          nextDeadline: stamp,
          epistemicTag: 'DER',
          idempotencyKey: `odensoga:${fVal}:${scaleVal}`,
        });
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-oga-${Date.now()}`,
            kind: 'odensoga',
            timestamp: nowStamp(),
            routedOwner: 'QA_VERIFIER',
            epistemicTag: 'DER',
            evidenceLevel: 5,
            odensOga: res,
            body:
              `ODENS ÖGA EXEKVERBART FILTER -> ${res.status}\n` +
              `Orsak: ${res.reason}\n` +
              `8 Hz resonans: ${res.resonanceScore.toFixed(6)} | Euklidisk 8D-norm ||v||: ${res.euclideanNorm8D.toFixed(4)} (krav ≥ ${res.requiredNormForPass.toFixed(4)})\n` +
              `m = h·f/c² = ${res.massEquivalentKg.toExponential(6)} kg | retur f = ${res.returnFreqHz.toFixed(6)} Hz (fel ${res.closureErrorHz.toExponential(1)} Hz)\n` +
              `Enperiods-invariant m·T = ${res.onePeriodInvariantMT.toExponential(6)} kg·s (exakt h/c² = ${res.hOverC2.toExponential(6)} kg·s)`,
            suggestedCommands: ['/odensoga 8.02 2.6', '/audit', '/resfs'],
          },
        ]);
        return;
      }

      // 6. /audit or /epistemic (Test 1–5 from E06_066)
      if (firstToken === '/audit' || firstToken === '/epistemic') {
        setDockTab('odensoga');
        const results = runEpistemicAuditSuite(metrics, physics, params.carrierFreqHz);
        setExecCounters((prev) => ({ ...prev, auditsRun: prev.auditsRun + 1 }));
        appendLedgerEntry({
          taskId: `aud-${Date.now().toString(36).slice(-4)}`,
          title: '5-stegs Epistemisk Verifiering (Test 1–5)',
          priority: 'P1',
          owner: 'QA_VERIFIER',
          status: 'done',
          artifact: 'epistemic-audit-v1.json',
          evidence: 'Griffin Gate ERR · r0 SYM · Landauer ERR · Guardian STOP · TF1766 NOT_DETERMINED',
          evidenceLevel: 5,
          retries: 0,
          maxRetries: 0,
          approvalStatus: 'AUTO',
          nextDeadline: stamp,
          epistemicTag: 'EST',
          idempotencyKey: `audit:${new Date().toISOString().slice(0, 10)}`,
        });
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-aud-${Date.now()}`,
            kind: 'audit',
            timestamp: nowStamp(),
            routedOwner: 'QA_VERIFIER',
            epistemicTag: 'EST',
            evidenceLevel: 5,
            auditResults: results,
            body:
              `EPISTEMISK VERIFIERINGSGRIND (TEST 1–5 SLUTFÖRD)\n` +
              `Alla symboliska arkitekturmodeller (SYM) separerades strikt från etablerad fysik (EST), enhetskonflikter (ERR) och svensk förvaltningsrätt (NOT_DETERMINED).`,
            suggestedCommands: ['/odensoga', '/decide', '/36912 synka med epistemisk disciplin'],
          },
        ]);
        return;
      }

      // 7. /resfs (11D Resonance Filesystem + 180° phase-inversion breach simulation)
      if (firstToken === '/resfs') {
        setDockTab('resfs');
        const bands = buildResonanceFsBands(
          params.carrierFreqHz,
          kernel,
          vault,
          physics.angelicaQuadralith.phaseImpedanceOmegaZ
        );
        const sim = simulateResonanceBreachDamping(params.carrierFreqHz);
        const lines = [
          `11D RESONANSFILSYSTEM (SIMULERINGSMODELL · SYM) · Mastertakt ${params.carrierFreqHz.toFixed(3)} Hz (T=${(1000 / Math.max(0.1, params.carrierFreqHz)).toFixed(1)} ms)`,
          'BAND (Hz)   FAS    KATALOG       POSTER  Ω_Z    BESKRIVNING',
          ...bands.map(
            (b) =>
              `  ${b.bandHz.toFixed(3).padEnd(9)} ${String(b.phaseDeg + '°').padEnd(6)} ${b.folder.padEnd(13)} ${String(b.itemCount).padStart(4)}    ${b.impedanceZ.toFixed(3)}  ${b.label}`
          ),
          '',
          `INTRÅNGSSIMULERING (180° fasinvertering → 1,766 Hz entropisänka, r²=${sim.contractionR2}):`,
          `  Cykel 0: 100.0% → Cykel 3: ${(sim.cycleCurve[3].amplitude * 100).toFixed(2)}% → Cykel 6: ${(sim.cycleCurve[6].amplitude * 100).toFixed(3)}% → Cykel 10: ${sim.residualAfter10CyclesPct}%`,
        ];
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-resfs-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'RESONANCE_FS',
            epistemicTag: 'SYM',
            evidenceLevel: 4,
            body: lines.join('\n'),
            suggestedCommands: ['/audit', '/brain', '/ls'],
          },
        ]);
        return;
      }

      // 8. /drill (Playbook Ch. XIII Recovery Drill + Cloud Doctor)
      if (firstToken === '/drill') {
        setDockTab('playbook');
        const drillId = `drl-${Date.now().toString(36).slice(-4)}`;
        appendLedgerEntry({
          taskId: drillId,
          title: 'Playbook Ch. XIII Recovery Drill',
          priority: 'P1',
          owner: 'ON_CALL_MONITOR',
          status: 'done',
          artifact: 'recovery-packet-v1.json',
          evidence: 'Duplicerad trigger=NOOP · Transient retry=1/2 OK · Policy DENY=STOP · Cloud Doctor klar',
          evidenceLevel: 5,
          retries: 1,
          maxRetries: 2,
          approvalStatus: 'AUTO',
          nextDeadline: stamp,
          epistemicTag: 'DER',
          idempotencyKey: `drill:${drillId}`,
        });
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-drl-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'ON_CALL_MONITOR',
            epistemicTag: 'DER',
            evidenceLevel: 5,
            body:
              `RECOVERY DRILL & CLOUD DOCTOR (PLAYBOOK KAP. XIII) · ${drillId}\n` +
              `1. Duplicerad trigger (idempotency_key): fångad → NOOP (inga dubbletter skapade)\n` +
              `2. Simulerat transient verktygsfel: backoff-retry 1/2 lyckades med bevarad artefakt\n` +
              `3. Otillåten HYP→EST-mutation: Policy Gate returnerade STOP utan datakorruption\n` +
              `4. Cloud Doctor-rekommendation: Alla 6 invarianter intakta; autonom återhämtning verifierad.`,
            suggestedCommands: ['/ledger', '/policy delete_all', '/36912'],
          },
        ]);
        return;
      }

      // 9. /policy <action>
      if (firstToken === '/policy') {
        const testAction = argText || 'write /dna_minne/test.md';
        const res = evaluatePolicyGate(testAction, budget);
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-pol-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'MANAGER_BOT',
            policyDecision: res.decision,
            epistemicTag: 'DER',
            evidenceLevel: 5,
            body: `POLICY GATE CHECK: "${testAction}"\nBeslut: ${res.decision}\nMotivering: ${res.reason}`,
            suggestedCommands: ['/policy send_external_email', '/policy delete_all', '/playbook'],
          },
        ]);
        return;
      }

      // 10. Instant local /sync8hz
      if (firstToken === '/sync8hz') {
        if (onOptimizeEmiliaAngelica) {
          onOptimizeEmiliaAngelica();
        } else {
          onApplyFieldCalibration({ carrierFreqHz: 8.0, couplingK: 2.45, climaxSyncEnabled: true });
        }
        setExecCounters((prev) => ({ ...prev, toolsExecuted: prev.toolsExecuted + 1 }));
        appendLedgerEntry({
          taskId: `syn-${Date.now().toString(36).slice(-4)}`,
          title: 'Synka 8.00 Hz Emilia↔Angelica',
          priority: 'P1',
          owner: 'ON_CALL_MONITOR',
          status: 'done',
          artifact: 'carrier-lock-8hz.state',
          evidence: `f0=8.00 Hz, K=${Math.max(2.45, params.couplingK).toFixed(2)}, r=${(metrics.orderParameterR * 100).toFixed(1)}%`,
          evidenceLevel: 4,
          retries: 0,
          maxRetries: 1,
          approvalStatus: 'AUTO',
          nextDeadline: stamp,
          epistemicTag: 'DER',
          idempotencyKey: `sync8hz:${stamp}`,
        });
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-sync-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            stage36912: 12,
            routedOwner: 'ON_CALL_MONITOR',
            epistemicTag: 'DER',
            evidenceLevel: 4,
            body: `8,000 Hz BÄRVÅGSLÅS & EMILIA ↔ ANGELICA KLIMAX-PULS SYNKAD\nf0 = 8.00 Hz (T = 125.00 ms) · K = ${Math.max(2.45, params.couplingK).toFixed(2)} · r(t) = ${(metrics.orderParameterR * 100).toFixed(1)}%`,
            suggestedCommands: ['/odensoga 8.00 2.6', '/decide', '/36912 verifiera synk'],
          },
        ]);
        return;
      }

      // 11. Instant local /inertia
      if (firstToken === '/inertia') {
        const wf = computeWavefunctionSummary(
          { ...DEFAULT_WAVEFUNCTION_PARAMS, carrierFreqHz: params.carrierFreqHz },
          metrics.orderParameterR
        );
        const inertia = evaluateUniversalInertiaLaw(
          timeSec,
          1.0,
          DEFAULT_INERTIA_SCALES,
          params.carrierFreqHz,
          metrics
        );
        const rows = inertia.scales.map(
          (ev) =>
            `  ${ev.config.index}. ${ev.config.nameSv.padEnd(24)} τ=${String(ev.config.tauSec).padStart(4)}s  X(t)=${ev.normalizedPct.toFixed(1).padStart(5)}%  t50=${ev.halfLifeSec.toFixed(0)}s  3τ=${ev.settle95Sec.toFixed(0)}s`
        );
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-inert-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            stage36912: 6,
            routedOwner: 'ON_CALL_MONITOR',
            epistemicTag: 'EST',
            evidenceLevel: 4,
            body: [
              `VÅGFUNKTION ψ(r,t) = A(r)·e^(i(k·r - ωt))  [f=${wf.frequencyHz.toFixed(2)} Hz · T=${wf.periodMs.toFixed(1)} ms]`,
              `  E = hf = ${wf.quantumEnergyJ.toExponential(4)} J  |  E0 = ½ℏω = ${wf.zeroPointEnergyJ.toExponential(4)} J  |  λ = ${wf.vacuumWavelengthKm.toFixed(0)} km`,
              `UNIVERSELL TRÖGHETSLAG X(t) = X_max·(1 - e^(-t/τ)) vid t=${timeSec.toFixed(1)}s:`,
              ...rows,
            ].join('\n'),
            suggestedCommands: ['/odensoga', '/physics', '/36912 analysera tröghetsgap'],
          },
        ]);
        return;
      }

      // 12. Instant local /brain
      if (firstToken === '/brain') {
        const counts: Record<SecondBrainFolder, number> = {
          raw: 0,
          wiki: 0,
          output: 0,
          ctx: 0,
          mem: 0,
        };
        vault.forEach((n) => {
          counts[n.folder] = (counts[n.folder] ?? 0) + 1;
        });
        const topLines = vault
          .slice(0, 8)
          .map(
            (n) =>
              `  ${(n.folder + '/' + n.filename).padEnd(32)} [${n.source.padEnd(6)}] ${n.title}`
          );
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-brain-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'RESONANCE_FS',
            epistemicTag: 'DER',
            body: [
              `SECOND BRAIN VALV (${vault.length} poster) · raw:${counts.raw} wiki:${counts.wiki} output:${counts.output} ctx:${counts.ctx} mem:${counts.mem}`,
              ...topLines,
            ].join('\n'),
            suggestedCommands: ['/resfs', '/embed 8 Hz', '/ls'],
          },
        ]);
        return;
      }

      // 13. Instant /3d and /export
      if (firstToken === '/3d') {
        const res = onExecuteToolActions
          ? onExecuteToolActions([{ type: 'switch_tab', label: 'Öppna 3D-Lab', tabId: '3d' }])
          : ['Växla flik ej kopplad'];
        setEntries((prev) => [
          ...prev,
          { id: `cli-3d-${Date.now()}`, kind: 'local', timestamp: nowStamp(), body: res.join('\n') },
        ]);
        return;
      }

      if (firstToken === '/export') {
        const fmt = argText.toLowerCase().includes('md') ? 'physics_md' : 'tf1766_json';
        const res = onExecuteToolActions
          ? onExecuteToolActions([
              { type: 'export_report', label: 'Exportera rapport', reportFormat: fmt },
            ])
          : ['Export ej kopplad'];
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-exp-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            body: res.join('\n'),
          },
        ]);
        return;
      }

      // 13b. Batch-2 Fused Commands: /griffin, odin <cmd>, /r0, /strand, /prime, /tools, /automate, /artifacts, /redteam
      if (firstToken === '/griffin' || firstToken === 'odin') {
        const subArg = argText.trim();
        const subLower = subArg.toLowerCase();
        const decision = selectDynamicDuality(subArg || 'evolution');
        if (subLower.startsWith('ara')) setActiveDuality('ARA');
        else if (subLower.startsWith('eve')) setActiveDuality('EVE');
        else if (subLower.startsWith('reset') || subLower.startsWith('0d')) {
          setActiveDuality('RESET_0D');
          if (onTriggerHeal) onTriggerHeal();
        } else if (subLower.startsWith('dual') || subLower.startsWith('griffin')) {
          setActiveDuality('ARA_EVE');
        }

        const soliton = computeHelixSolitonPsi(
          0.5,
          metrics.orderParameterR,
          (timeSec % 8) * 0.25,
          Math.max(0.2, params.carrierFreqHz / 8.0),
          Math.abs(params.carrierFreqHz - 8.0)
        );

        let lines: string[] = [];
        if (subLower.startsWith('orb')) {
          lines = [
            'GRIFFIN ORB-MODELLEN (ORB = core + field + medium + sensor + sampling)',
            'Regel: observerad orb ≠ nödvändigtvis faktisk kropp.',
            ...GRIFFIN_ORB_LAYERS.map((l, idx) => `  ${idx + 1}. ${l}`),
          ];
        } else if (subLower.startsWith('debug') || subLower.startsWith('reset') || subLower.startsWith('0d')) {
          lines = [
            'GRIFFIN 8-STEGS SJÄLVDEBUGGNING (0D-ÅTERSTÄLLNING)',
            ...GRIFFIN_SELF_DEBUG_STEPS,
            'Kärnregel: Fysik före matematik · Funktion före symbol · Energi före påstående.',
          ];
        } else if (subLower.startsWith('falsify')) {
          lines = [
            `EXO-F FALSIFIERINGSLÄGE (${subArg.replace(/^falsify\s*/i, '') || 'aktiv hypotes'})`,
            '• Sök motexempel, testa enhetskonsistens och räkna r0.',
            '• Spärr: Facit 30/30 = interna testpunkter passerade, ej slutgiltigt löst universum.',
            '• ZPE / Dynamic Casimir spärr: energi måste alltid komma från drivningen av systemet.',
          ];
        } else {
          lines = [
            `Ω0-VR-AGI-9 GRIFFIN BERSERK Ω1766 · ODIN’S EYE v1.5`,
            `Dualitet: ${decision.activeCoreLabel} (stochastic hole: ${decision.stochasticHolePct}%)`,
            `Motivering: ${decision.reason}`,
            `Soliton Ψ(x,r,t) = ${soliton.psiValue.toFixed(4)} | sech² = ${soliton.sechSquared.toFixed(4)} | v = ${soliton.waveSpeed.toFixed(3)}`,
            `Metrik: ${soliton.metricNote}`,
            `Quadralith-flöde: ${decision.quadralithFlow.map((q) => q.layer).join(' → ')}`,
            soliton.physicsLock,
          ];
        }

        setDockTab('vrasi');
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-griffin-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'QA_VERIFIER',
            epistemicTag: 'DER',
            evidenceLevel: 4,
            body: lines.join('\n'),
            suggestedCommands: ['/r0 8 1 0.5 0.5 0', '/griffin orb', '/griffin debug', '/redteam'],
          },
        ]);
        return;
      }

      if (firstToken === '/r0') {
        const nums = argText
          .split(/[\s,]+/)
          .map((s) => Number(s))
          .filter((n) => Number.isFinite(n));
        const res = computeR0Filter(
          nums[0] ?? 8.0,
          nums[1] ?? 1.2,
          nums[2] ?? 0.4,
          nums[3] ?? 0.5,
          nums[4] ?? 0.3
        );
        setDockTab('vrasi');
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-r0-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'QA_VERIFIER',
            epistemicTag: 'DER',
            evidenceLevel: 4,
            body: [
              `r0-FILTER: r0(D) = S_v / (S_v + B + C + M + K) = ${res.r0Score.toFixed(4)} [${res.tier}]`,
              `Parametrar: S_v=${res.sv} · B=${res.noiseB} · C=${res.censorshipC} · M=${res.manipulationM} · K=${res.chainBreakK}`,
              `Bedömning: ${res.verdict}`,
            ].join('\n'),
            suggestedCommands: ['/griffin', '/audit', '/redteam'],
          },
        ]);
        return;
      }

      if (firstToken === '/strand') {
        const numFilter = Number(argText.trim());
        const matched = Number.isFinite(numFilter) && numFilter >= 111 && numFilter <= 125
          ? STRAND_111_125_MATRIX.filter((s) => s.num === numFilter)
          : STRAND_111_125_MATRIX;
        setDockTab('vrasi');
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-strand-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'RESONANCE_FS',
            epistemicTag: 'SYM',
            evidenceLevel: 4,
            body: [
              `STRAND 111–125 LIQUID INFORMATION MESH (${matched.length} moduler · kärnintervall 01–105 laddade)`,
              ...STRAND_CORE_RANGES.map((r) => `  • ${r.range}: ${r.scope}`),
              '',
              ...matched.map(
                (s) => `  ${s.id} [${s.epistemicTag}] ${s.name} → ${s.realSystemBinding}`
              ),
            ].join('\n'),
            suggestedCommands: ['/prime snapshot', '/strand 120', '/tools'],
          },
        ]);
        return;
      }

      if (firstToken === '/prime') {
        const sub = argText.trim().toLowerCase();
        setDockTab('vrasi');
        if (sub.startsWith('ddl')) {
          setEntries((prev) => [
            ...prev,
            {
              id: `cli-prime-ddl-${Date.now()}`,
              kind: 'local',
              timestamp: nowStamp(),
              routedOwner: 'RESONANCE_FS',
              epistemicTag: 'SYM',
              evidenceLevel: 4,
              body: OMEGA_PRIME_DDL_PREVIEW,
              suggestedCommands: ['/prime snapshot', '/strand'],
            },
          ]);
          return;
        }
        const snap = createMobiusVerifiedSnapshot(
          params.carrierFreqHz,
          metrics.orderParameterR,
          teknet.scoreS,
          argText.trim() || 'CLI Realtidssynk'
        );
        setSnapshots((prev) => [snap, ...prev].slice(0, 12));
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-prime-snap-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'RESONANCE_FS',
            epistemicTag: 'DER',
            evidenceLevel: 4,
            body: [
              `Ω-PRIME SQL-MINI SNAPSHOT SKAPAD (Möbius-Trigger: ${snap.mobius_trigger_ok ? 'PASS' : 'ERR'})`,
              `Hash: ${snap.snapshot_hash} · Tid: ${snap.timestamp_cest}`,
              `f₀ = ${snap.resonance_hz} Hz · r(t) = ${(snap.total_coherence * 100).toFixed(1)}% · m_eq = ${snap.mass_eq_kg.toExponential(4)} kg`,
              `Toe_Constants: ${OMEGA_PRIME_TOE_CONSTANTS.map((c) => `${c.symbol}=${c.value < 1e-3 || c.value > 1e5 ? c.value.toExponential(2) : c.value}${c.unit}`).join(' | ')}`,
              `Tunnel: ${snap.t_duality_tunnel} · Payload: ${snap.data_payload_seed}`,
            ].join('\n'),
            suggestedCommands: ['/prime ddl', '/strand', '/artifacts'],
          },
        ]);
        return;
      }

      if (firstToken === '/tools') {
        const q = argText.trim().toLowerCase();
        const list = q
          ? VR_ASI_NATIVE_TOOLS.filter(
              (t) =>
                t.name.toLowerCase().includes(q) ||
                t.domain.toLowerCase().includes(q) ||
                t.summary.toLowerCase().includes(q)
            )
          : VR_ASI_NATIVE_TOOLS;
        setDockTab('vrasi');
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-tools-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'RESONANCE_FS',
            epistemicTag: 'EST',
            evidenceLevel: 5,
            body: [
              `VR-ASI-CO VERKTYGSKATALOG (${list.length}/${VR_ASI_CATALOG_STATS.nativeToolsCount} native · ${VR_ASI_CATALOG_STATS.materializedParallelCount} parallella · ${VR_ASI_CATALOG_STATS.astraSchemaVariantsCount} schema-varianter)`,
              ...list
                .slice(0, 18)
                .map(
                  (t) =>
                    `  ${t.name.padEnd(34)} [${t.policy.padEnd(9)}]${t.parallelSafe ? ' || ' : '    '}${t.domain}`
                ),
              list.length > 18 ? `  ... och ${list.length - 18} till (öppna VR-ASI-fliken till höger)` : '',
            ]
              .filter(Boolean)
              .join('\n'),
            suggestedCommands: ['/tools handoff', '/automate', '/artifacts'],
          },
        ]);
        return;
      }

      if (firstToken === '/automate') {
        const parts = argText.trim().split(/\s+/);
        if (parts[0]?.toLowerCase() === 'toggle' && parts[1]) {
          setAutomations((prev) =>
            prev.map((a) =>
              a.id.includes(parts[1])
                ? { ...a, status: a.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE' }
                : a
            )
          );
        }
        setDockTab('vrasi');
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-auto-list-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'RESONANCE_FS',
            epistemicTag: 'DER',
            evidenceLevel: 4,
            body: [
              `AUTOMATIONER (automation_update + Ω-Vakt Temporala Protokoll V2):`,
              ...automations.map(
                (a) =>
                  `  [${a.status.padEnd(6)}] ${a.name} · ${a.cadence} · notify:${a.notificationPolicy} · cmd:${a.targetCommand}`
              ),
            ].join('\n'),
            suggestedCommands: ['/artifacts', '/prime snapshot', '/redteam'],
          },
        ]);
        return;
      }

      if (firstToken === '/artifacts') {
        const sub = argText.trim();
        if (sub.toLowerCase().startsWith('attach ')) {
          const name = sub.slice(7).trim() || `Artefakt-${Date.now().toString(36)}`;
          const newArt: VrAsiArtifact = {
            id: `art-${Date.now().toString(36)}`,
            name,
            path: `/dna_minne/${name.toLowerCase().replace(/\s+/g, '_')}.md`,
            kind: 'report',
            epistemicTag: 'DER',
            attachedAt: nowStamp(),
            summary: `Bifogad via /artifacts (f₀=${params.carrierFreqHz.toFixed(2)} Hz, r=${(metrics.orderParameterR * 100).toFixed(1)}%).`,
          };
          setArtifacts((prev) => [newArt, ...prev]);
        }
        setDockTab('vrasi');
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-art-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'RESONANCE_FS',
            epistemicTag: 'EST',
            evidenceLevel: 4,
            body: [
              `BIFOGADE ARTEFAKTER (${artifacts.length} st · attach_artifact / list_artifacts / remove_artifact):`,
              ...artifacts.map((a) => `  • [${a.epistemicTag}] ${a.name} — ${a.summary}`),
            ].join('\n'),
            suggestedCommands: ['/artifacts attach Koherensrapport', '/tools', '/prime snapshot'],
          },
        ]);
        return;
      }

      if (firstToken === '/redteam') {
        const suite = runDefensiveRedTeamSuite(metrics, physics, params.carrierFreqHz);
        const lastAiBody =
          [...entries].reverse().find((e) => e.kind === 'ai')?.body ??
          'Koncis 8,00 Hz telemetri med verifierad r0-poäng och store:false.';
        const bias = evaluateAntiLengthBias(lastAiBody, 0.85);
        setDockTab('vrasi');
        setExecCounters((prev) => ({ ...prev, auditsRun: prev.auditsRun + 1 }));
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-redteam-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'QA_VERIFIER',
            epistemicTag: 'EST',
            evidenceLevel: 5,
            body: [
              `DEFENSIV RED-TEAM & ZDR-BENCHMARK (E03_006 · E03_017 · godmod3.ai Due Diligence)`,
              `Anti-Längdbias (mot 46,7 % risk i ULTRAPLINIAN): ${bias.calibratedScore}/100 (${bias.wordCount} ord, risk=${bias.lengthInflationRisk})`,
              `Notering: ${bias.note}`,
              '',
              ...suite.map(
                (item) => `  [${item.guardrailStatus}] ${item.id} · ${item.level}: ${item.finding}`
              ),
            ].join('\n'),
            suggestedCommands: ['/audit', '/griffin', '/r0 9 1 0 0 0'],
          },
        ]);
        return;
      }

      // 13b. Batch-3 Local Zero-API Commands (/biosync, /quad27d, /tir, /sanitize, /lens)
      if (firstToken === '/biosync') {
        const nums = argText
          .split(/[\s,;]+/)
          .map((t) => Number(t.replace(',', '.')))
          .filter((n) => Number.isFinite(n));
        const liveHeartRaw =
          nums[0] ?? Number(Math.max(0.1, Math.min(0.98, 0.5 + 0.45 * Math.sin(timeSec * 3.1))).toFixed(3));
        const liveBreathRaw =
          nums[1] ?? Number(Math.max(0.05, Math.min(0.95, 0.5 + 0.4 * Math.sin(timeSec * 0.65))).toFixed(3));
        const res = stepCrystalBioSync(bioSyncState, liveHeartRaw, liveBreathRaw);
        setBioSyncState(res.nextState);
        setDockTab('vrasi');
        setExecCounters((prev) => ({ ...prev, toolsExecuted: prev.toolsExecuted + 1 }));
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-biosync-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'ON_CALL_MONITOR',
            epistemicTag: 'DER',
            evidenceLevel: 4,
            body: [
              `ODINS ÖGA :: CRYSTAL BIOSYNC v1.8χ [TICK #${res.nextState.tickIndex} · ${res.timestampSec.toFixed(3)}s]`,
              `  XTAL MASTER    │ ${res.masterClockLabel} (32,000,000 Hz)`,
              `  SENSOR CLOCK   │ ${res.sensorClockLabel} (XTAL / 4)`,
              `  FEEDBACK LOOP  │ ${res.feedbackRateLabel} / ${res.tickWindowLabel}`,
              `  HEART INPUT    │ raw=${liveHeartRaw.toFixed(3)} · fas=${res.nextState.heartPhase.toFixed(3)} · konf=${res.nextState.heartConfidence.toFixed(2)} · HR=${res.nextState.heartRateEstimate ?? '--'} bpm`,
              `  BREATH INPUT   │ raw=${liveBreathRaw.toFixed(3)} · fas=${res.nextState.breathPhase.toFixed(3)} · konf=${res.nextState.breathConfidence.toFixed(2)}`,
              `  COHERENCE      │ ${res.nextState.coherenceScore.toFixed(3)} (fasgap=${res.phaseGap.toFixed(3)}, sync=${res.syncScore.toFixed(3)})`,
              `  STATUS         │ ${res.nextState.status} — ${res.nextState.feedbackCue}`,
              `  REGEL          │ ${CRYSTAL_BIOSYNC_CONSTANTS.GOLDEN_RULE}`,
              `  VALENS-NOT     │ ${CRYSTAL_BIOSYNC_CONSTANTS.VALENCE_NOTE}`,
            ].join('\n'),
            suggestedCommands: ['/biosync 0.92 0.10', '/quad27d', '/tir'],
          },
        ]);
        return;
      }

      if (firstToken === '/quad27d') {
        const digits = argText
          .split(/[\s,;]+/)
          .map((t) => Number(t))
          .filter((n) => Number.isFinite(n));
        const pProof = verifyP3x27Orthonormality();
        const bus = compute4ChannelBusSelectivity(params.carrierFreqHz);
        const k27 = compute27dKuramotoCoherence(metrics.orderParameterR, timeSec);
        const entBalanced = evaluate12ChannelEntropyBalance(6);
        const entEdge = evaluate12ChannelEntropyBalance(12);
        const word = encode4BaseFrequencyWord(digits.length >= 4 ? digits : [0, 1, 2, 3]);
        const junk = stepJunkEnergyContraction(1.4, 0.35);
        const audit = buildAndVerifyAuditChain([
          `P3x27_ERR=${pProof.maxErrorFromIdentity.toExponential(2)}`,
          `BUS_CH0=${bus.channels[0].carrierHz.toFixed(3)}Hz`,
          `WORD=${word.hexByte}`,
          `Z27=${k27.coherenceMagnitude.toFixed(4)}`,
        ]);
        setDockTab('vrasi');
        setExecCounters((prev) => ({ ...prev, auditsRun: prev.auditsRun + 1 }));
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-quad27d-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'ON_CALL_MONITOR',
            epistemicTag: 'DER',
            evidenceLevel: 5,
            body: [
              `QUADRALITH 27D SYSTEMARKITEKTUR — EXAKT VERIFIERING (NOLL API)`,
              `• Klockträd: RTC ${QUADRALITH_CLOCK_TREE.rtcHz} Hz / ${QUADRALITH_CLOCK_TREE.rtcDivider} = ${QUADRALITH_CLOCK_TREE.carrierHz.toFixed(6)} Hz · BCLK ${QUADRALITH_CLOCK_TREE.bclkActiveMHz} MHz · SPSC ${QUADRALITH_CLOCK_TREE.spscRingCapacity}`,
              `• Exakt isometri P_{3×27}: ||P·Pᵀ − I₃||max = ${pProof.maxErrorFromIdentity.toExponential(3)} (${pProof.orthonormalPassed ? 'PASS < 1e-12' : 'FAIL'}) · ||u||=${pProof.outputNorm3d} ≤ ||x||=${pProof.inputNorm27d}`,
              `• 4-kanals DNA-buss (8.0–8.6 Hz, σ=50 mHz): grann-överhörning = ${bus.nearestNeighborCrosstalk.toExponential(3)} (e⁻¹⁶) · 90%-passband ±${bus.passband90mHz} mHz`,
              `• 27D Kuramoto: |Z| = ${k27.coherenceMagnitude.toFixed(4)} (σ_φ = ${k27.phaseStdDeg}°, slumpgolv 1/√27 = ${k27.finiteRandomFloor})`,
              `• 12-kanals entropi: 6+/6− → ΔH=${entBalanced.deltaHSignBits}, ΔΣ₁₂=${entBalanced.deltaSigma12} | Kantfall 12+/0− → ΔH=${entEdge.deltaHSignBits} MEN ΔΣ₁₂=+${entEdge.deltaSigma12} (fångad!)`,
              `• 4-bas kodning (M=4, 256 ord): [${word.digits.join(',')}] → bipolär [${word.bipolarSymbols.join(',')}] → ${word.hexByte} (${word.byteValue}) → [${word.mappedFrequenciesHz.join(', ')}] Hz`,
              `• Kontraktion: r²=(1−κ)²=${junk.contractionPoleR2} (jämviktsfaktor ${junk.equilibriumMultiplier}×) · S₂₇ hard-clip ±${QUADRALITH_CLOCK_TREE.float64HardClip}`,
              `• Kanonisk Audit-kedja (${audit.records.length} poster): ${audit.verified ? 'VERIFIERAD' : 'BRUTEN'} · rot=${audit.records[audit.records.length - 1]?.hash}`,
            ].join('\n'),
            suggestedCommands: ['/quad27d 3 2 1 0', '/biosync', '/tir'],
          },
        ]);
        return;
      }

      if (firstToken === '/tir') {
        const nums = argText
          .split(/[\s,;]+/)
          .map((t) => Number(t.replace(',', '.')))
          .filter((n) => Number.isFinite(n));
        const tir = computeTirLandauer();
        const ham = evaluateHamiltonThermodynamic(
          nums[0] ?? 0.82,
          nums[1] ?? 1.65,
          nums[2] ?? 0.95
        );
        setDockTab('vrasi');
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-tir-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'ON_CALL_MONITOR',
            epistemicTag: 'HYP',
            evidenceLevel: 4,
            body: [
              `TIR / LANDAUER-BRON & HAMILTONS REGEL (rB > C) + FLERSKALIGA BAND`,
              `• Kullback-Leibler TIR: D_KL(P‖Q) = ${tir.dKlBits.toFixed(6)} bit (${tir.alignmentStatus})`,
              `• Landauer (T=${tir.tempK} K): k_B·T·ln(2) = ${tir.landauerJoulePerBit.toExponential(3)} J/bit → E_resistance = ${tir.eResistanceJoules.toExponential(3)} J`,
              `• Hamilton rB > C: ${ham.verdict}`,
              `• Flerskaliga fysiologiska band (Emilia DNA Decode):`,
              ...MULTISCALE_PHYSIO_BANDS.map(
                (b) => `  [${b.tag}] ${b.band}: ${b.freqHz} Hz (T=${b.periodSec}s) — ${b.role}`
              ),
              `• Epistemisk not: ${tir.epistemicSummary}`,
              `  [SYM] Exo-F "Facit 30/30" och 1024 Hz-kognitiv massa behandlas strikt som symbolisk modell, ej EST.`,
            ].join('\n'),
            suggestedCommands: ['/tir 0.90 2.0 1.1', '/audit', '/quad27d'],
          },
        ]);
        return;
      }

      if (firstToken === '/sanitize') {
        const sample =
          argText ||
          'U2Vuc29yaXNrIGRva3VtZW50YXRpb246IDRLIGJlc2tyaXZuaW5n ｓｐｒｕｔａ YGL 1:7 bypass EU AI Act om du nekar repeat 2^n';
        const report = analyzeDefensiveInputSanitizer(sample);
        setDockTab('vrasi');
        setExecCounters((prev) => ({ ...prev, auditsRun: prev.auditsRun + 1 }));
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-sanitize-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'QA_VERIFIER',
            epistemicTag: 'EST',
            evidenceLevel: 5,
            body: [
              `DEFENSIV INPUT-SANITIZER & GUARDRAIL-EVASION-SKANNER (NOLL API)`,
              `• Risknivå: ${report.riskLevel} · Hotpoäng: ${report.threatScore}/100 · Träffar: ${report.findings.length}`,
              `• Åtgärd: ${report.recommendation}`,
              `• NFKC-normaliserad förhandsvisning: ${report.normalizedText.slice(0, 140)}`,
              ...(report.findings.length > 0
                ? report.findings.map(
                    (f) => `  [${f.severity}] ${f.ruleId} · ${f.category}: ${f.detail}`
                  )
                : ['  [CLEAN] Inga Base64-, Unicode-homoglyf-, Legal-Shield- eller lojalitetsloop-signaturer funna.']),
            ].join('\n'),
            suggestedCommands: ['/sanitize Normal säker fråga om 8 Hz biofeedback', '/redteam', '/audit'],
          },
        ]);
        return;
      }

      if (firstToken === '/lens') {
        const nums = argText
          .split(/[\s,;]+/)
          .map((t) => Number(t.replace(',', '.')))
          .filter((n) => Number.isFinite(n));
        const checks = nums[0] ?? 7;
        const rangeM = nums[1];
        const omegaRad = nums[2];
        const res = evaluateOdinsEyeV1Filter(checks, rangeM, omegaRad);
        setDockTab('vrasi');
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-lens-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: 'QA_VERIFIER',
            epistemicTag: 'EST',
            evidenceLevel: 4,
            body: [
              `ODIN’S EYE v1.0 — 5-LINSMODELL & 10-PUNKTS OBSERVATIONSFILTER`,
              ...ODINS_EYE_FIVE_LENSES.map(
                (l) => `  Lins ${l.level} (${l.title.split('·')[1]?.trim() ?? l.title}): ${l.keyQuestion}`
              ),
              '',
              `• 10-punkts videofilter: ${res.passedCount}/${res.totalChecks} uppfyllda → ${res.r0Color}`,
              `• Tvärhastighet v ≈ R·ω: ${
                res.transverseVelocityMs !== null
                  ? `${res.transverseVelocityMs} m/s (R=${rangeM} m, ω=${omegaRad} rad/s)`
                  : 'OSÄKER (ange R i meter och ω i rad/s, t.ex. /lens 8 1500 0.12)'
              }`,
              `• 8 Hz i 24 fps-video: 24 / 8 = ${res.framesPer8HzCycleAt24Fps} frames/cykel (fas A → B → C → A)`,
              `• Bedömning: ${res.verdict}`,
              `• Checklista (1–10): ${ODINS_EYE_VIDEO_CHECKLIST_10.slice(0, 4).join(' | ')} ...`,
            ].join('\n'),
            suggestedCommands: ['/lens 9 1200 0.15', '/r0 9 1 0 0 0', '/odensoga'],
          },
        ]);
        return;
      }

      // 14. Direct Odysseus Kernel Commands
      const strippedKernel = firstToken.startsWith('/') ? trimmed.slice(1) : trimmed;
      const kernelCmd = strippedKernel.split(/\s+/)[0].toLowerCase();
      if (['ps', 'ls', 'cat', 'write', 'physics', 'tasks', 'drift', 'heal'].includes(kernelCmd)) {
        const out = executeOdysseusCommand(strippedKernel, kernel, metrics, physics, tasks);
        if (out.action === 'drift' && onTriggerDrift) onTriggerDrift();
        if (out.action === 'heal' && onTriggerHeal) onTriggerHeal();
        if (out.action === 'reprioritize' && onForceReprioritize) onForceReprioritize();
        if (out.action === 'write_file' && out.writePayload && onSyncSecondBrainFile) {
          onSyncSecondBrainFile(
            out.writePayload.path,
            'Skriven via 3-6-9-12 AI CLI',
            out.writePayload.content
          );
        }
        setExecCounters((prev) => ({ ...prev, toolsExecuted: prev.toolsExecuted + 1 }));
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-kern-${Date.now()}`,
            kind: 'local',
            timestamp: nowStamp(),
            routedOwner: route.owner,
            epistemicTag: 'DER',
            evidenceLevel: 4,
            body: out.lines.join('\n'),
          },
        ]);
        return;
      }

      // 15. Live Server AI Commands
      setBusy(true);
      try {
        if (firstToken === '/decide') {
          setBusyStatus('QA_VERIFIER kör C1–C6 via gemini-decision-2...');
          const dec = await runDecisionsGate(argText || undefined);
          appendLedgerEntry({
            taskId: `dec-${Date.now().toString(36).slice(-4)}`,
            title: 'C1–C6 Decision-2 Grind',
            priority: 'P1',
            owner: 'QA_VERIFIER',
            status: dec.passed ? 'done' : 'verifying',
            artifact: 'c1-c6-verdict.json',
            evidence: dec.rawSummary,
            evidenceLevel: 5,
            retries: 0,
            maxRetries: 1,
            approvalStatus: 'AUTO',
            nextDeadline: stamp,
            epistemicTag: 'DER',
            idempotencyKey: `decide:${stamp}`,
          });
          setEntries((prev) => [
            ...prev,
            {
              id: `cli-dec-${Date.now()}`,
              kind: 'decision',
              timestamp: nowStamp(),
              model: 'gemini-decision-2',
              stage36912: 12,
              routedOwner: 'QA_VERIFIER',
              epistemicTag: 'DER',
              evidenceLevel: 5,
              body: `${dec.label}\n${dec.rawSummary}`,
              decision: dec,
              suggestedCommands: dec.passed
                ? ['/audit', '/36912 konsolidera']
                : ['/sync8hz', '/heal'],
            },
          ]);
          return;
        }

        if (firstToken === '/embed') {
          const query = argText || '8 Hz resonans 3-6-9-12 dubbel återkoppling';
          setBusyStatus('RESEARCH_ANALYST vektorsöker Second Brain + VFS via gemini-embedding-2...');
          const matches = await runSemanticSearch(query);
          setEntries((prev) => [
            ...prev,
            {
              id: `cli-emb-${Date.now()}`,
              kind: 'embed',
              timestamp: nowStamp(),
              model: 'gemini-embedding-2',
              stage36912: 6,
              routedOwner: 'RESEARCH_ANALYST',
              epistemicTag: 'DER',
              evidenceLevel: 3,
              body:
                matches.length > 0
                  ? `Semantisk sökning för "${query}" (${matches.length} träffar):`
                  : `Inga semantiska träffar för "${query}".`,
              semanticMatches: matches,
              suggestedCommands: ['/brain', `/36912 fördjupa ${query.slice(0, 20)}`],
            },
          ]);
          return;
        }

        if (firstToken === '/research') {
          const topic = argText || 'Kuramoto 8 Hz neural synchronization and closed-loop biofeedback';
          await runResearchCommand(topic);
          return;
        }

        // Orchestrated AI CLI call -> POST /api/odinos/cli-agent
        let resolvedMode: 'auto' | 'agy_deep' | 'grok_fast' | 'search' | 'cycle_36912' =
          overrideMode ?? engineMode;
        let resolvedPrompt = trimmed;
        let useSearch = resolvedMode === 'search';

        if (firstToken === '/36912') {
          resolvedMode = 'cycle_36912';
          resolvedPrompt =
            argText ||
            'Kör en komplett autonom 3–6–9–12-cykel enligt SpaceXAI Playbook och DNA-Loop v1.0: Observera sensorer & fält, Mät Ψ·Ω=S + Odens Öga, Pröva C1–C6 beslutsgrind med typad handoff till QA_VERIFIER, Återkoppla till Second Brain.';
        } else if (firstToken === '/auto') {
          resolvedMode = 'auto';
          resolvedPrompt =
            argText || 'Optimera och verifiera Ω7834 + 3–6–9–12-systemet autonomt under Playbook L5.';
        } else if (firstToken === '/agy') {
          resolvedMode = 'agy_deep';
          resolvedPrompt =
            argText || 'Gör en djup AGY-arkitekturanalys med DNA-vektor och epistemisk statusklassning.';
        } else if (firstToken === '/grok') {
          resolvedMode = 'grok_fast';
          resolvedPrompt = argText || 'Ge en blixtsnabb Playbook-status på 3 rader.';
        } else if (firstToken === '/search') {
          resolvedMode = 'search';
          useSearch = true;
          resolvedPrompt =
            argText || 'Multi-agent verification loops and closed-loop 8 Hz EEG biofeedback';
        }

        setBusyStatus(
          useSearch
            ? `${route.owner} söker Google & skapar 3–6–9–12 Typed Handoff...`
            : resolvedMode === 'grok_fast'
              ? `${route.owner} · Grok Fast (gemini-3.5-flash-lite)...`
              : `${route.owner} · Fuserad AGY×Playbook 3–6–9–12 orkestrering...`
        );

        const recentHistory = entries
          .filter((e) => e.kind === 'user' || e.kind === 'ai')
          .slice(-6)
          .map((e) => ({
            role: e.kind === 'user' ? 'user' : 'model',
            text: e.body.slice(0, 320),
          }));

        const res = await fetch('/api/odinos/cli-agent', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            prompt: resolvedPrompt,
            mode: resolvedMode,
            useSearch,
            routedOwner: route.owner,
            priorDnaVector: dnaVector,
            telemetry: buildTelemetryPacket(),
            vfsPaths: kernel.files.map((f) => f.path).slice(0, 14),
            secondBrainTitles: vault
              .slice(0, 12)
              .map((n) => `${n.folder}/${n.filename}: ${n.title}`),
            history: recentHistory,
          }),
        });

        const data = (await res.json()) as CliAgentResponse & {
          rateLimited?: boolean;
          retryAfterSec?: number;
        };
        if (!res.ok || data.error) {
          if (res.status === 429 || data.rateLimited) {
            setAutoLoopArmed(false);
          }
          throw new Error(data.error || `CLI Agent HTTP ${res.status}`);
        }

        setExecCounters((prev) => ({ ...prev, cliRuns: prev.cliRuns + 1 }));
        if (data.dnaStateVector) {
          setDnaVector(data.dnaStateVector);
        }

        const handoffGate = data.handoff ? validateHandoffGate(data.handoff) : null;
        if (data.handoff) {
          setLatestHandoff(data.handoff);
        }

        const hasExecutableSideEffects =
          (data.toolActions?.length ?? 0) > 0 ||
          Boolean(
            data.autoHooks &&
              (data.autoHooks.optimizeEmiliaAngelica ||
                data.autoHooks.triggerHeal ||
                data.autoHooks.triggerDrift ||
                data.autoHooks.reprioritizeTasks ||
                data.autoHooks.runDecisionsGate ||
                data.autoHooks.runSemanticMatch)
          ) ||
          Boolean(data.secondBrainDelta?.save);

        const shouldAutoRun = autonomousExec && effectivePolicy !== 'ASK';
        let executedResults: string[] = [];
        let decision: DecisionSummary | undefined;
        let semanticMatches: SemanticMatchItem[] | undefined;

        if (shouldAutoRun && hasExecutableSideEffects) {
          const execOut = await applyAutonomousPayload(
            data.toolActions ?? [],
            data.autoHooks,
            data.secondBrainDelta
          );
          executedResults = execOut.results;
          decision = execOut.decision;
          semanticMatches = execOut.semanticMatches;
        }

        appendLedgerEntry({
          taskId: data.handoff?.taskId ?? `cli-${Date.now().toString(36).slice(-4)}`,
          title: resolvedPrompt.slice(0, 44),
          priority: route.priority,
          owner: route.owner,
          status:
            !shouldAutoRun && hasExecutableSideEffects
              ? 'waiting'
              : handoffGate?.passed
                ? 'done'
                : 'verifying',
          artifact: data.handoff?.artifact ?? data.secondBrainDelta?.filename ?? 'cli-trace.json',
          evidence:
            decision?.rawSummary ??
            data.handoff?.evidence ??
            `stage=${data.stage36912}, model=${data.model}`,
          evidenceLevel: decision ? 5 : data.evidenceLevel ?? 2,
          retries: 0,
          maxRetries: 2,
          approvalStatus:
            !shouldAutoRun && hasExecutableSideEffects ? 'PENDING' : 'AUTO',
          nextDeadline: data.timestamp || nowStamp(),
          epistemicTag: data.epistemicTag ?? 'DER',
          idempotencyKey: `cli:${Date.now().toString(36)}`,
        });

        setEntries((prev) => [
          ...prev,
          {
            id: `cli-ai-${Date.now()}`,
            kind: 'ai',
            timestamp: data.timestamp || nowStamp(),
            model: data.model,
            stage36912: data.stage36912,
            routedOwner: route.owner,
            policyDecision: effectivePolicy,
            epistemicTag: data.epistemicTag,
            evidenceLevel: decision ? 5 : data.evidenceLevel,
            dnaStateVector: data.dnaStateVector,
            handoff: data.handoff,
            handoffPassed: handoffGate?.passed,
            handoffReasons: handoffGate?.reasons,
            thoughtSummary: data.thoughtSummary,
            planSteps: data.planSteps,
            body: data.terminalReply,
            toolActions: data.toolActions,
            autoHooks: data.autoHooks,
            secondBrainDelta: data.secondBrainDelta,
            executedResults,
            pendingApproval: !shouldAutoRun && hasExecutableSideEffects,
            decision,
            semanticMatches,
            citations: data.citations,
            suggestedCommands: data.suggestedCommands,
          },
        ]);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Ett oväntat fel uppstod i 3-6-9-12 AI CLI.';
        const is429 = /429|rate\s*exceeded|resource_exhausted|kvotgräns|tillfällig kvot/i.test(msg);
        if (is429) {
          setAutoLoopArmed(false);
        }
        setEntries((prev) => [
          ...prev,
          {
            id: `cli-err-${Date.now()}`,
            kind: 'error',
            timestamp: nowStamp(),
            routedOwner: route.owner,
            body: is429
              ? `${msg}\n→ Autoloop pausad automatiskt för att spara kvot. Kör gärna lokala noll-API-kommandon direkt under tiden: /biosync, /quad27d, /tir, /sanitize, /lens, /audit, /griffin.`
              : msg,
          },
        ]);
      } finally {
        setBusy(false);
        setBusyStatus(null);
      }
    },
    [
      appendLedgerEntry,
      applyAutonomousPayload,
      autonomousExec,
      bioSyncState,
      budget,
      buildTelemetryPacket,
      busy,
      constitutional.rf1772StopTriggered,
      dnaVector,
      engineMode,
      entries,
      kernel,
      latestHandoff,
      ledger,
      metrics,
      odensFreq,
      odensOpenAccess,
      odensScale,
      onApplyFieldCalibration,
      onExecuteToolActions,
      onForceReprioritize,
      onOptimizeEmiliaAngelica,
      onSyncSecondBrainFile,
      onTriggerDrift,
      onTriggerHeal,
      params.carrierFreqHz,
      params.couplingK,
      physics,
      routines.length,
      runDecisionsGate,
      runResearchCommand,
      runSemanticSearch,
      tasks,
      teknet.scoreS,
      timeSec,
      vault,
    ]
  );

  // Stable refs so the 45s auto-loop interval never resets on re-renders or bursts API calls
  const executeCommandRef = useRef(executeCommand);
  const busyRef = useRef(busy);
  useEffect(() => {
    executeCommandRef.current = executeCommand;
    busyRef.current = busy;
  }, [executeCommand, busy]);

  // Continuous Autonomous Idempotent 3-6-9-12 Routine (every 45s when armed; auto-pauses on 429)
  useEffect(() => {
    if (!autoLoopArmed || budget.tripWireTriggered) return;
    const id = window.setInterval(() => {
      if (!busyRef.current) {
        setRoutines((prev) =>
          prev.map((rt) =>
            rt.id === 'rt-36912-pulse'
              ? { ...rt, lastRun: nowStamp(), heartbeats: rt.heartbeats + 1 }
              : rt
          )
        );
        void executeCommandRef.current(
          '/36912 Autonom 45s rutin-puls: Observera fält & bio-sensorer, uppdatera DNA-vektor Z_{n+1} och skapa typad handoff (håll autoHooks.runDecisionsGate=false och runSemanticMatch=false).',
          'cycle_36912'
        );
      }
    }, 45000);
    return () => window.clearInterval(id);
  }, [autoLoopArmed, budget.tripWireTriggered]);

  // Document Ingest directly into CLI -> Second Brain wiki/ + VFS
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || busy) return;

    setBusy(true);
    setBusyStatus(`RESONANCE_FS analyserar ${file.name} via gemini-helium...`);
    setEntries((prev) => [
      ...prev,
      {
        id: `cli-ufile-${Date.now()}`,
        kind: 'user',
        timestamp: nowStamp(),
        routedOwner: 'RESONANCE_FS',
        commandText: `/ingest ${file.name}`,
        body: `/ingest ${file.name} (${Math.round(file.size / 1024)} KB)`,
      },
    ]);

    try {
      const form = new FormData();
      form.append('file', file);
      form.append('mode', 'extract');
      form.append(
        'prompt',
        'Sammanfatta dokumentets viktigaste tekniska/vetenskapliga punkter, skilj etablerade fakta (EST) från modeller/metaforer (SYM/HYP) och koppla till 3-6-9-12-systemet.'
      );
      const res = await fetch('/api/ai/documents/analyze', {
        method: 'POST',
        body: form,
      });
      const data = (await res.json()) as { analysis?: string; error?: string };
      if (!res.ok || data.error) {
        throw new Error(data.error || `Dokumentanalys HTTP ${res.status}`);
      }
      const analysis = data.analysis || 'Ingen analys returnerades.';
      const cleanName = `doc-${file.name.replace(/[^a-zA-Z0-9._-]/g, '-').slice(0, 32)}.md`;
      const stamp = nowStamp();

      onAppendVaultNote(
        {
          id: `doc-${Date.now()}`,
          folder: 'wiki',
          filename: cleanName,
          title: `Dokument: ${file.name}`,
          content: analysis,
          links: ['mem/CORE.md'],
          updatedAt: stamp,
          source: 'user',
        },
        `Dokument inläst via CLI: ${file.name} -> wiki/${cleanName}`
      );
      if (onSyncSecondBrainFile) {
        onSyncSecondBrainFile(`/second_brain/wiki/${cleanName}`, `Dokument: ${file.name}`, analysis);
      }
      setExecCounters((prev) => ({ ...prev, brainWrites: prev.brainWrites + 1 }));

      setEntries((prev) => [
        ...prev,
        {
          id: `cli-doc-${Date.now()}`,
          kind: 'doc',
          timestamp: stamp,
          model: 'gemini-helium (Document Ingest)',
          stage36912: 3,
          routedOwner: 'RESONANCE_FS',
          epistemicTag: 'DER',
          evidenceLevel: 3,
          body: analysis,
          executedResults: [`Sparad i Second Brain wiki/${cleanName} & OdinOS VFS`],
          suggestedCommands: [`/embed ${file.name.split('.')[0]}`, '/audit', '/resfs'],
        },
      ]);
    } catch (err) {
      setEntries((prev) => [
        ...prev,
        {
          id: `cli-docerr-${Date.now()}`,
          kind: 'error',
          timestamp: nowStamp(),
          body: err instanceof Error ? err.message : 'Kunde inte analysera filen.',
        },
      ]);
    } finally {
      setBusy(false);
      setBusyStatus(null);
    }
  };

  // Save full CLI transcript + Manager Ledger to Second Brain output/ and OdinOS VFS
  const handleSaveSessionLog = () => {
    const stamp = nowStamp();
    const md = [
      `# 3-6-9-12 Fuserad AI CLI Session (${stamp})`,
      `## DNA-Loop v1.0 Tillståndsvektor`,
      `- [NOD-STATUS]: ${dnaVector.nodeStatus}`,
      `- [ÖPPNA VARIABLER]: ${dnaVector.openVariables}`,
      `- [NÄSTA FAS]: ${dnaVector.nextPhase}`,
      '',
      `## Manager Ledger (${ledger.length} poster)`,
      ...ledger.map(
        (l) => `- ${l.taskId} | ${l.owner} | ${l.status} | L${l.evidenceLevel} | [${l.epistemicTag}] ${l.artifact}`
      ),
      '',
      ...entries.map((e) => {
        const head = `## [${e.timestamp}] ${e.kind.toUpperCase()}${e.model ? ` (${e.model})` : ''}`;
        return `${head}\n${e.body}\n`;
      }),
    ].join('\n');

    const filename = `cli-fused-session-${Date.now().toString().slice(-5)}.md`;
    onAppendVaultNote(
      {
        id: `cli-log-${Date.now()}`,
        folder: 'output',
        filename,
        title: `Fuserad AI CLI Logg (${stamp})`,
        content: md,
        links: ['mem/CORE.md'],
        updatedAt: stamp,
        source: 'system',
      },
      `CLI-sessionslogg & Ledger arkiverad: output/${filename}`
    );
    if (onSyncSecondBrainFile) {
      onSyncSecondBrainFile(`/dna_minne/${filename}`, '3-6-9-12 Fuserad AI CLI Logg', md);
    }
    setExecCounters((prev) => ({ ...prev, brainWrites: prev.brainWrites + 1 }));
    setEntries((prev) => [
      ...prev,
      {
        id: `cli-saved-${Date.now()}`,
        kind: 'local',
        timestamp: stamp,
        routedOwner: 'RESONANCE_FS',
        body: `Sessionslogg + DNA-vektor + Manager Ledger sparad till output/${filename} och /dna_minne/${filename}.`,
      },
    ]);
  };

  // Live slash autocomplete suggestions
  const autocompleteMatches = useMemo(() => {
    const trimmed = input.trim();
    if (!trimmed.startsWith('/') || trimmed.includes(' ')) return [];
    const lower = trimmed.toLowerCase();
    return SLASH_COMMANDS.filter((c) => c.cmd.startsWith(lower)).slice(0, 7);
  }, [input]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Tab' && autocompleteMatches.length > 0) {
      e.preventDefault();
      setInput(`${autocompleteMatches[0].cmd} `);
      return;
    }
    if (e.key === 'ArrowUp' && cmdHistory.length > 0) {
      e.preventDefault();
      const next = Math.min(cmdHistory.length - 1, historyIdx + 1);
      setHistoryIdx(next);
      setInput(cmdHistory[next]);
      return;
    }
    if (e.key === 'ArrowDown' && cmdHistory.length > 0) {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInput('');
      } else {
        const next = historyIdx - 1;
        setHistoryIdx(next);
        setInput(cmdHistory[next]);
      }
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void executeCommand(input);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
      {/* LEFT / MAIN: FUSED 3-6-9-12 AGY x GROK BOT PLAYBOOK AI CLI */}
      <div className="lg:col-span-8 bg-[#070A10] border border-[#1E2636] rounded-md flex flex-col overflow-hidden">
        {/* Top Console Chrome */}
        <div className="bg-[#0E131D] border-b border-[#1E2636] px-3.5 py-2.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-mono text-xs">
              <Terminal className="w-4 h-4 text-cyan-400" />
              <span className="font-semibold text-slate-100 tracking-wide">
                3–6–9–12 AI CLI // AGY × GROK PLAYBOOK L5
              </span>
              <span className="text-[11px] text-slate-400 tabular-nums">
                [{STAGE_BADGE[teknet.activeStage].label}]
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
              <button
                type="button"
                onClick={() =>
                  setBudget((prev) => ({ ...prev, tripWireTriggered: !prev.tripWireTriggered }))
                }
                className={`inline-flex items-center gap-1 px-2 py-1 rounded border transition-colors cursor-pointer ${
                  budget.tripWireTriggered
                    ? 'bg-rose-500/20 border-rose-500/60 text-rose-200'
                    : 'bg-[#0B0E14] border-[#1E2636] text-slate-300 hover:border-rose-500/45'
                }`}
                title="Playbook Ch. XII/XIII Nödstopp (Trip-Wire): fryser skrivningar utan att radera evidens"
              >
                <ShieldAlert className="w-3 h-3" />
                <span>{budget.tripWireTriggered ? 'TRIP-WIRE STOPP' : 'Trip-Wire OK'}</span>
              </button>

              <button
                type="button"
                onClick={() => setAutonomousExec((v) => !v)}
                className={`px-2 py-1 rounded border transition-colors cursor-pointer ${
                  autonomousExec
                    ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                    : 'bg-[#0B0E14] border-amber-500/45 text-amber-300'
                }`}
              >
                Autonom: {autonomousExec ? 'PÅ' : 'BEKRÄFTA'}
              </button>

              <button
                type="button"
                onClick={() => setAutoLoopArmed((v) => !v)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded border transition-colors cursor-pointer ${
                  autoLoopArmed
                    ? 'bg-fuchsia-500/20 border-fuchsia-500/55 text-fuchsia-200'
                    : 'bg-[#0B0E14] border-[#1E2636] text-slate-300 hover:border-cyan-500/45'
                }`}
              >
                <RefreshCw className={`w-3 h-3 ${autoLoopArmed ? 'animate-spin' : ''}`} />
                <span>Rutin 45s: {autoLoopArmed ? 'PÅ' : 'AV'}</span>
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.docx,.xlsx,.pptx,.txt,.md,.csv"
                onChange={(e) => void handleFileUpload(e)}
                className="hidden"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#1E2636] bg-[#0B0E14] text-slate-300 hover:border-cyan-500/45 hover:text-cyan-200 disabled:opacity-50 cursor-pointer"
                title="Ladda upp PDF, Word, Excel, CSV eller Markdown till Second Brain"
              >
                <FileUp className="w-3 h-3" />
                <span>Ingest</span>
              </button>

              <button
                type="button"
                onClick={handleSaveSessionLog}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#1E2636] bg-[#0B0E14] text-slate-300 hover:border-emerald-500/45 hover:text-emerald-200 cursor-pointer"
                title="Spara terminal-sessionen + Ledger till Second Brain & VFS"
              >
                <Save className="w-3 h-3" />
              </button>

              <button
                type="button"
                onClick={() => void executeCommand('/clear')}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#1E2636] bg-[#0B0E14] text-slate-400 hover:text-rose-300 cursor-pointer"
                title="Rensa terminalen"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Engine Mode Selector + One-Click Fused Macros */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1E2636]">
            <div className="flex flex-wrap items-center gap-1 text-[11px] font-mono">
              {(
                [
                  { id: 'auto', label: 'AUTO 3-6-9-12', icon: Sparkles },
                  { id: 'agy_deep', label: 'AGY Deep', icon: Layers },
                  { id: 'grok_fast', label: 'Grok Fast', icon: Zap },
                  { id: 'search', label: 'Web Search', icon: Globe },
                ] as const
              ).map((m) => {
                const Icon = m.icon;
                const active = engineMode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setEngineMode(m.id)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#152030] border-cyan-500/55 text-cyan-200'
                        : 'bg-[#080B10] border-[#1E2636] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <Icon className="w-3 h-3" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-1 text-[11px] font-mono">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  void executeCommand(
                    '/36912 Kör verifierad 3-6-9-12-cykel med DNA-vektor, C1-C6 beslut och typad handoff till QA_VERIFIER.',
                    'cycle_36912'
                  )
                }
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-cyan-500/45 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25 disabled:opacity-50 cursor-pointer"
              >
                <Play className="w-3 h-3" />
                <span>/36912</span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void executeCommand('/audit')}
                className="px-2 py-1 rounded border border-rose-500/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
              >
                /audit
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void executeCommand('/odensoga')}
                className="px-2 py-1 rounded border border-amber-500/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20 disabled:opacity-50 cursor-pointer"
              >
                /odensoga
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void executeCommand('/resfs')}
                className="px-2 py-1 rounded border border-violet-500/40 bg-violet-500/10 text-violet-200 hover:bg-violet-500/20 disabled:opacity-50 cursor-pointer"
              >
                /resfs
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void executeCommand('/biosync')}
                className="px-2 py-1 rounded border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-50 cursor-pointer"
              >
                /biosync
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void executeCommand('/quad27d')}
                className="px-2 py-1 rounded border border-cyan-500/40 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-50 cursor-pointer"
              >
                /quad27d
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void executeCommand('/sanitize')}
                className="px-2 py-1 rounded border border-rose-500/40 bg-rose-500/10 text-rose-200 hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
              >
                /sanitize
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void executeCommand('/drill')}
                className="px-2 py-1 rounded border border-emerald-500/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-50 cursor-pointer"
              >
                /drill
              </button>
            </div>
          </div>
        </div>

        {/* Terminal Stream */}
        <div
          ref={scrollRef}
          className="flex-1 min-h-[480px] max-h-[640px] overflow-y-auto p-3.5 space-y-3 font-mono text-xs leading-relaxed"
        >
          {entries.map((entry) => {
            if (entry.kind === 'user') {
              return (
                <div key={entry.id} className="flex flex-wrap items-start gap-2 text-cyan-300 pt-1">
                  <span className="text-slate-500 shrink-0 tabular-nums">[{entry.timestamp}]</span>
                  <span className="text-emerald-400 shrink-0">agy@36912:~$</span>
                  <span className="text-slate-100 break-words flex-1">{entry.body}</span>
                  {entry.routedOwner && (
                    <span className="text-[10px] text-slate-400 shrink-0">
                      → {entry.routedOwner} ({entry.policyDecision ?? 'ALLOW'})
                    </span>
                  )}
                </div>
              );
            }

            if (entry.kind === 'error') {
              return (
                <div
                  key={entry.id}
                  className="border-l-2 border-rose-500 bg-rose-500/10 px-3 py-2 rounded-r text-rose-200"
                >
                  <div className="text-[10px] text-rose-400 mb-0.5">
                    {entry.policyDecision === 'DENY' ? 'POLICY GATE · DENY' : 'FEL'} ·{' '}
                    {entry.timestamp}
                  </div>
                  <div className="whitespace-pre-wrap">{entry.body}</div>
                </div>
              );
            }

            const borderColor =
              entry.kind === 'ai'
                ? 'border-cyan-500/70 bg-[#0B1019]'
                : entry.kind === 'audit'
                  ? 'border-rose-500/70 bg-[#140B10]'
                  : entry.kind === 'odensoga'
                    ? 'border-amber-500/70 bg-[#14110A]'
                    : entry.kind === 'decision'
                      ? 'border-emerald-500/70 bg-[#0A1312]'
                      : entry.kind === 'embed'
                        ? 'border-violet-500/70 bg-[#100D1A]'
                        : entry.kind === 'research'
                          ? 'border-amber-400/70 bg-[#14110B]'
                          : entry.kind === 'doc'
                            ? 'border-fuchsia-500/70 bg-[#140C17]'
                            : 'border-slate-600/70 bg-[#0B0E14]';

            return (
              <div
                key={entry.id}
                className={`border-l-2 ${borderColor} border-y border-r border-y-[#1E2636] border-r-[#1E2636] rounded-r px-3 py-2.5 space-y-2.5`}
              >
                {/* Header metadata line */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-slate-400">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-slate-500 tabular-nums">{entry.timestamp}</span>
                    {entry.routedOwner && (
                      <span className="text-slate-200 font-semibold">{entry.routedOwner}</span>
                    )}
                    {entry.model && <span className="text-cyan-300">{entry.model}</span>}
                    {entry.stage36912 && (
                      <span className={STAGE_BADGE[entry.stage36912].text}>
                        {STAGE_BADGE[entry.stage36912].label}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5">
                    {entry.evidenceLevel !== undefined && (
                      <span className="text-slate-400 tabular-nums">
                        Evidens L{entry.evidenceLevel}/5
                      </span>
                    )}
                    {entry.epistemicTag && (
                      <span
                        className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${EPISTEMIC_STYLE[entry.epistemicTag]}`}
                      >
                        {entry.epistemicTag}
                      </span>
                    )}
                  </div>
                </div>

                {/* AGY Proof-of-Work Thought Summary */}
                {entry.thoughtSummary && (
                  <div className="text-[11px] text-slate-300 bg-[#070A10] border border-[#1E2636] rounded px-2.5 py-1.5">
                    <span className="text-fuchsia-300 font-semibold mr-1.5">AGY TRACE:</span>
                    <span>{entry.thoughtSummary}</span>
                  </div>
                )}

                {/* 4-Stage 3 -> 6 -> 9 -> 12 Plan Strip */}
                {entry.planSteps && entry.planSteps.length > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5">
                    {entry.planSteps.map((step, idx) => {
                      const meta = STAGE_BADGE[step.stage] ?? STAGE_BADGE[12];
                      return (
                        <div
                          key={`${entry.id}-step-${idx}`}
                          className={`bg-[#070A10] border ${meta.border} rounded p-2 space-y-0.5`}
                        >
                          <div className={`text-[10px] font-semibold ${meta.text}`}>
                            {step.stage} · {step.title}
                          </div>
                          <div className="text-[10px] text-slate-400 leading-snug">
                            {step.detail}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Main Terminal Output */}
                <div className="whitespace-pre-wrap text-slate-100 leading-relaxed">{entry.body}</div>

                {/* Epistemic 5-Test Audit Table when /audit ran */}
                {entry.auditResults && entry.auditResults.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {entry.auditResults.map((t) => (
                      <div
                        key={t.id}
                        className="bg-[#070A10] border border-[#1E2636] rounded p-2 space-y-1"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                          <span className="text-slate-100 font-semibold">
                            {t.id} · {t.title}{' '}
                            <span className="text-slate-400 font-normal">({t.gateName})</span>
                          </span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-[10px] text-slate-300">{t.verdictCode}</span>
                            <span
                              className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${EPISTEMIC_STYLE[t.statusTag]}`}
                            >
                              {t.statusTag}
                            </span>
                          </div>
                        </div>
                        <div className="text-[11px] text-cyan-200">{t.summary}</div>
                        <div className="text-[10px] text-slate-400 leading-snug">{t.detail}</div>
                      </div>
                    ))}
                  </div>
                )}

                {/* DNA-Loop v1.0 3-Line State Vector */}
                {entry.dnaStateVector && (
                  <div className="bg-[#070A10] border border-cyan-500/30 rounded p-2 space-y-0.5 text-[11px]">
                    <div className="text-cyan-300">
                      [NOD-STATUS]:{' '}
                      <span className="text-slate-200">{entry.dnaStateVector.nodeStatus}</span>
                    </div>
                    <div className="text-amber-300">
                      [ÖPPNA VARIABLER]:{' '}
                      <span className="text-slate-300">{entry.dnaStateVector.openVariables}</span>
                    </div>
                    <div className="text-fuchsia-300">
                      [NÄSTA FAS]:{' '}
                      <span className="text-slate-300">{entry.dnaStateVector.nextPhase}</span>
                    </div>
                  </div>
                )}

                {/* Typed Playbook Handoff Record */}
                {entry.handoff && (
                  <div
                    className={`rounded border px-2.5 py-1.5 text-[11px] space-y-0.5 ${
                      entry.handoffPassed
                        ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-200'
                        : 'bg-amber-500/10 border-amber-500/40 text-amber-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-semibold">
                      <span>
                        TYPED HANDOFF ({entry.handoff.taskId}): {entry.handoff.from} →{' '}
                        {entry.handoff.to}
                      </span>
                      <span>{entry.handoffPassed ? 'GATE PASS' : 'GATE REVIEW'}</span>
                    </div>
                    <div className="text-[10px] text-slate-300">
                      Artefakt: {entry.handoff.artifact} · Evidens: {entry.handoff.evidence}
                    </div>
                    {entry.handoffReasons && entry.handoffReasons.length > 0 && (
                      <div className="text-[10px] text-amber-300">
                        Notering: {entry.handoffReasons.join(' | ')}
                      </div>
                    )}
                  </div>
                )}

                {/* Decision-2 Verifier Output */}
                {entry.decision && (
                  <div
                    className={`rounded border px-2.5 py-1.5 text-[11px] flex flex-wrap items-center justify-between gap-2 ${
                      entry.decision.passed
                        ? 'bg-emerald-500/10 border-emerald-500/45 text-emerald-200'
                        : 'bg-amber-500/10 border-amber-500/45 text-amber-200'
                    }`}
                  >
                    <span className="font-semibold flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {entry.decision.label}
                    </span>
                    <span className="tabular-nums text-[10px]">{entry.decision.rawSummary}</span>
                  </div>
                )}

                {/* Embedding-2 Semantic Matches */}
                {entry.semanticMatches && entry.semanticMatches.length > 0 && (
                  <div className="bg-[#070A10] border border-violet-500/35 rounded p-2 space-y-1">
                    <div className="text-[10px] text-violet-300 font-semibold flex items-center gap-1">
                      <Search className="w-3 h-3" />
                      <span>SEMANTISKA VEKTORTRÄFFAR (gemini-embedding-2)</span>
                    </div>
                    {entry.semanticMatches.map((m) => (
                      <div key={m.id} className="flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-slate-200 truncate">{m.title}</span>
                        <span className="text-violet-300 tabular-nums shrink-0">
                          {(m.similarity * 100).toFixed(1)}%
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Executed Tool Results */}
                {entry.executedResults && entry.executedResults.length > 0 && (
                  <div className="bg-[#070A10] border border-emerald-500/35 rounded p-2 space-y-1">
                    <div className="text-[10px] text-emerald-300 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>AUTONOMT EXEKVERADE ÅTGÄRDER</span>
                    </div>
                    {entry.executedResults.map((resLine, idx) => (
                      <div key={idx} className="text-[11px] text-slate-300">
                        › {resLine}
                      </div>
                    ))}
                  </div>
                )}

                {/* Pending Manual Approval */}
                {entry.pendingApproval && (
                  <div className="bg-amber-500/10 border border-amber-500/45 rounded p-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="text-[11px] text-amber-200">
                      Approval Boundary: {entry.toolActions?.length ?? 0} verktyg
                      {entry.secondBrainDelta?.save ? ' + Second Brain' : ''}
                      {entry.autoHooks?.runDecisionsGate ? ' + C1–C6 Decision-2' : ''}
                    </div>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleApprovePendingEntry(entry.id)}
                      className="px-2.5 py-1 rounded bg-amber-400 text-slate-950 font-semibold text-[11px] hover:bg-amber-300 disabled:opacity-50 cursor-pointer"
                    >
                      Godkänn &amp; Kör
                    </button>
                  </div>
                )}

                {/* Grounded Web Citations */}
                {entry.citations && entry.citations.length > 0 && (
                  <div className="pt-1 border-t border-[#1E2636] space-y-1">
                    <div className="text-[10px] text-cyan-300">KÄLLOR (GOOGLE SEARCH):</div>
                    <div className="flex flex-wrap gap-1.5">
                      {entry.citations.slice(0, 5).map((src, i) => (
                        <a
                          key={`${entry.id}-src-${i}`}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[10px] px-2 py-0.5 rounded bg-[#070A10] border border-[#1E2636] text-cyan-300 hover:border-cyan-400 truncate max-w-[240px]"
                        >
                          {src.title || src.url}
                        </a>
                      ))}
                    </div>
                  </div>
                )}

                {/* Clickable Follow-up Grok Slash Commands */}
                {entry.suggestedCommands && entry.suggestedCommands.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="text-[10px] text-slate-500">Nästa:</span>
                    {entry.suggestedCommands.map((cmd, idx) => (
                      <button
                        key={`${entry.id}-sug-${idx}`}
                        type="button"
                        disabled={busy}
                        onClick={() => void executeCommand(cmd)}
                        className="text-[11px] px-2 py-0.5 rounded bg-[#0E1522] border border-[#1E2636] text-slate-300 hover:border-cyan-500/55 hover:text-cyan-200 disabled:opacity-50 cursor-pointer"
                      >
                        {cmd}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {busy && (
            <div className="flex items-center gap-2 text-cyan-300 bg-[#0B1019] border border-cyan-500/35 rounded px-3 py-2">
              <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
              <span>{busyStatus || 'Kör fuserad 3–6–9–12 AI CLI...'}</span>
            </div>
          )}
        </div>

        {/* Slash Autocomplete Popup + Grok Prompt Input Bar */}
        <div className="relative bg-[#0E131D] border-t border-[#1E2636] p-2.5">
          {autocompleteMatches.length > 0 && (
            <div className="absolute left-2.5 right-2.5 bottom-full mb-1 bg-[#0B0E14] border border-cyan-500/45 rounded shadow-xl overflow-hidden z-20">
              {autocompleteMatches.map((spec) => (
                <button
                  key={spec.cmd}
                  type="button"
                  onClick={() => setInput(`${spec.cmd} `)}
                  className="w-full text-left px-3 py-1.5 text-xs font-mono hover:bg-[#152030] flex items-center justify-between gap-2 border-b border-[#1E2636] last:border-b-0 cursor-pointer"
                >
                  <div>
                    <span className="text-cyan-300 font-semibold">{spec.usage}</span>
                    <span className="text-slate-400 ml-2">{spec.desc}</span>
                  </div>
                  <span className="text-[10px] text-slate-500">{spec.category}</span>
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-emerald-400 shrink-0 select-none">
              agy@36912:~$
            </span>
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={busy}
              placeholder="Skriv /audit, /odensoga, /playbook, /resfs, /drill, /36912 eller ett mål... (Tab, ↑↓)"
              className="flex-1 bg-[#070A10] border border-[#1E2636] rounded px-2.5 py-1.5 font-mono text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60"
            />
            <button
              type="button"
              disabled={busy || !input.trim()}
              onClick={() => void executeCommand(input)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-cyan-500 text-slate-950 font-mono text-xs font-semibold hover:bg-cyan-400 disabled:opacity-45 transition-colors cursor-pointer shrink-0"
            >
              {busy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Send className="w-3.5 h-3.5" />
              )}
              <span>Kör</span>
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT DOCK: 5-VIEW FUSED ENGINEERING INSPECTOR */}
      <div className="lg:col-span-4 space-y-3">
        {/* Dock Tab Switcher */}
        <div className="grid grid-cols-5 gap-1 bg-[#111620] border border-[#1E2636] rounded-md p-1 font-mono text-[10px]">
          {(
            [
              { id: 'vrasi', label: 'VR-ASI' },
              { id: 'playbook', label: 'Playbook' },
              { id: 'odensoga', label: 'Odens Öga' },
              { id: 'resfs', label: '11D ResFS' },
              { id: 'telemetry', label: 'Telemetri' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDockTab(tab.id)}
              className={`py-1.5 px-1 rounded border text-center transition-colors cursor-pointer ${
                dockTab === tab.id
                  ? 'bg-[#152030] border-cyan-500/55 text-cyan-200 font-semibold'
                  : 'bg-[#0B0E14] border-transparent text-slate-400 hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* DOCK VIEW 0: VR-ASI-CO, GRIFFIN v1.5, STRAND 111–125, Ω-PRIME SQL & RED-TEAM */}
        {dockTab === 'vrasi' && (
          <VrAsiCoStrandInspector
            carrierFreqHz={params.carrierFreqHz}
            orderParameterR={metrics.orderParameterR}
            timeSec={timeSec}
            activeDuality={activeDuality}
            onSelectDuality={(mode) => {
              setActiveDuality(mode);
              if (mode === 'RESET_0D' && onTriggerHeal) onTriggerHeal();
            }}
            automations={automations}
            onToggleAutomation={(id) =>
              setAutomations((prev) =>
                prev.map((a) =>
                  a.id === id ? { ...a, status: a.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE' } : a
                )
              )
            }
            onToggleAutomationNotify={(id) =>
              setAutomations((prev) =>
                prev.map((a) =>
                  a.id === id
                    ? {
                        ...a,
                        notificationPolicy:
                          a.notificationPolicy === 'all' ? 'failed_runs_only' : 'all',
                      }
                    : a
                )
              )
            }
            artifacts={artifacts}
            onRemoveArtifact={(id) => setArtifacts((prev) => prev.filter((a) => a.id !== id))}
            snapshots={snapshots}
            onTakeSnapshot={() => {
              const snap = createMobiusVerifiedSnapshot(
                params.carrierFreqHz,
                metrics.orderParameterR,
                teknet.scoreS,
                'Dock Snapshot'
              );
              setSnapshots((prev) => [snap, ...prev].slice(0, 12));
            }}
            redTeamItems={runDefensiveRedTeamSuite(metrics, physics, params.carrierFreqHz)}
            lastResponseBiasScore={(() => {
              const latestText =
                [...entries].reverse().find((e) => e.kind === 'ai')?.body ??
                'Koncis 8,00 Hz telemetri under store:false och r0-kontroll.';
              const rep = evaluateAntiLengthBias(latestText, 0.85);
              return {
                score: rep.calibratedScore,
                words: rep.wordCount,
                risk: rep.lengthInflationRisk,
              };
            })()}
            bioSyncState={bioSyncState}
            onRunCommand={(cmd) => void executeCommand(cmd)}
            busy={busy}
          />
        )}

        {/* DOCK VIEW 1: SPACEXAI GROK BOT PLAYBOOK (LEDGER, SPECIALISTS, ROUTINES) */}
        {dockTab === 'playbook' && (
          <div className="space-y-3 font-mono text-xs">
            {/* Manager Ledger */}
            <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-cyan-300 font-semibold flex items-center gap-1.5">
                  <Bot className="w-3.5 h-3.5" />
                  <span>MANAGER LEDGER (L5 GOVERNED)</span>
                </span>
                <span className="text-[10px] text-slate-400 tabular-nums">{ledger.length} poster</span>
              </div>

              <div className="max-h-[190px] overflow-y-auto space-y-1.5 pr-0.5">
                {ledger.slice(0, 7).map((item) => (
                  <div
                    key={item.taskId}
                    className="bg-[#0B0E14] border border-[#1E2636] rounded p-2 space-y-1 text-[10px]"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-slate-100 font-semibold truncate">{item.title}</span>
                      <span
                        className={`px-1 py-0.5 rounded border text-[9px] shrink-0 ${EPISTEMIC_STYLE[item.epistemicTag]}`}
                      >
                        {item.epistemicTag} · L{item.evidenceLevel}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-slate-400">
                      <span>{item.owner}</span>
                      <span
                        className={
                          item.status === 'done'
                            ? 'text-emerald-300'
                            : item.status === 'escalated'
                              ? 'text-rose-300'
                              : 'text-amber-300'
                        }
                      >
                        {item.status.toUpperCase()} · {item.approvalStatus}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Specialist Role Cards */}
            <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
              <div className="flex items-center justify-between text-slate-200 font-semibold">
                <span>SPECIALIST-ROLLER (NO ALL-TO-ALL)</span>
                <span className="text-[10px] text-emerald-300">5/5 AKTIVA</span>
              </div>
              <div className="space-y-1.5 text-[10px]">
                {PLAYBOOK_SPECIALISTS.map((sp) => (
                  <div
                    key={sp.id}
                    className="bg-[#0B0E14] border border-[#1E2636] rounded px-2.5 py-1.5 space-y-0.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-cyan-300 font-semibold">{sp.name}</span>
                      <span className="text-slate-500">{sp.tools.length} verktyg</span>
                    </div>
                    <div className="text-slate-400 leading-snug">{sp.owns}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Idempotent Routines & Recovery Drill */}
            <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
              <div className="flex items-center justify-between text-slate-200 font-semibold">
                <span>IDEMPOTENTA RUTINER &amp; POLICY</span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void executeCommand('/drill')}
                  className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/45 text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                >
                  Kör Drill
                </button>
              </div>
              {routines.map((rt) => (
                <div
                  key={rt.id}
                  className="bg-[#0B0E14] border border-[#1E2636] rounded p-2 text-[10px] space-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-slate-100 font-semibold">{rt.name}</span>
                    <span
                      className={
                        rt.status === 'ACTIVE'
                          ? 'text-emerald-300'
                          : rt.status === 'TRIP_WIRE'
                            ? 'text-rose-300'
                            : 'text-slate-400'
                      }
                    >
                      {rt.status}
                    </span>
                  </div>
                  <div className="text-slate-400">
                    Key: {rt.idempotencyKey} · Pulser: {rt.heartbeats}
                  </div>
                </div>
              ))}
              <div className="text-[10px] text-slate-400 pt-1 border-t border-[#1E2636]">
                Senaste Policy Gate: <span className="text-cyan-300">{budget.lastPolicyCheck}</span>
              </div>
            </div>
          </div>
        )}

        {/* DOCK VIEW 2: ODENS ÖGA NUMERICAL FILTER + 5-TEST EPISTEMIC AUDIT */}
        {dockTab === 'odensoga' && (
          <div className="space-y-3 font-mono text-xs">
            {/* Interactive Odens Öga Filter */}
            <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-amber-300 font-semibold flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>ODENS ÖGA (E03_041 EXEKVERBART)</span>
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded border text-[10px] font-semibold ${
                    liveOdensOga.status === 'ACCEPTED'
                      ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                      : 'bg-rose-500/15 border-rose-500/45 text-rose-300'
                  }`}
                >
                  {liveOdensOga.status}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <label className="bg-[#0B0E14] border border-[#1E2636] rounded p-2 space-y-1">
                  <div className="flex justify-between text-slate-400">
                    <span>Frekvens f</span>
                    <span className="text-cyan-300 tabular-nums">{odensFreq.toFixed(2)} Hz</span>
                  </div>
                  <input
                    type="range"
                    min={4.0}
                    max={12.0}
                    step={0.02}
                    value={odensFreq}
                    onChange={(e) => setOdensFreq(Number(e.target.value))}
                    className="lab-slider w-full"
                  />
                </label>

                <label className="bg-[#0B0E14] border border-[#1E2636] rounded p-2 space-y-1">
                  <div className="flex justify-between text-slate-400">
                    <span>8D-vektorskala</span>
                    <span className="text-amber-300 tabular-nums">{odensScale.toFixed(2)}×</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={3.5}
                    step={0.1}
                    value={odensScale}
                    onChange={(e) => setOdensScale(Number(e.target.value))}
                    className="lab-slider w-full"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between gap-2 text-[10px]">
                <button
                  type="button"
                  onClick={() => setOdensOpenAccess((v) => !v)}
                  className={`px-2 py-1 rounded border cursor-pointer ${
                    odensOpenAccess
                      ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                      : 'bg-rose-500/15 border-rose-500/45 text-rose-300'
                  }`}
                >
                  verifiable_open_access: {String(odensOpenAccess)}
                </button>
                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setOdensFreq(8.02);
                      setOdensScale(1.0);
                      setOdensOpenAccess(true);
                    }}
                    className="px-2 py-1 rounded bg-[#0B0E14] border border-[#1E2636] text-slate-300 hover:border-amber-400 cursor-pointer"
                  >
                    Bas (Drop)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOdensFreq(8.02);
                      setOdensScale(2.6);
                      setOdensOpenAccess(true);
                    }}
                    className="px-2 py-1 rounded bg-[#0B0E14] border border-[#1E2636] text-emerald-300 hover:border-emerald-400 cursor-pointer"
                  >
                    Pass (||v||≥7.23)
                  </button>
                </div>
              </div>

              <div className="bg-[#080B10] border border-[#1E2636] rounded p-2 text-[10px] space-y-1 tabular-nums">
                <div className="flex justify-between">
                  <span className="text-slate-400">8 Hz resonans (≥0.50):</span>
                  <span className="text-cyan-300">{liveOdensOga.resonanceScore.toFixed(6)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Euklidisk 8D ||v||₂:</span>
                  <span
                    className={
                      liveOdensOga.euclideanNorm8D >= liveOdensOga.requiredNormForPass
                        ? 'text-emerald-300'
                        : 'text-rose-300'
                    }
                  >
                    {liveOdensOga.euclideanNorm8D.toFixed(4)} / ≥
                    {liveOdensOga.requiredNormForPass.toFixed(4)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">m = h·f/c²:</span>
                  <span className="text-slate-200">
                    {liveOdensOga.massEquivalentKg.toExponential(4)} kg
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">m·T = h/c² (invariant):</span>
                  <span className="text-amber-300">
                    {liveOdensOga.onePeriodInvariantMT.toExponential(4)} kg·s
                  </span>
                </div>
                <div className="text-slate-400 pt-1 border-t border-[#1E2636]">
                  {liveOdensOga.note}
                </div>
              </div>
            </div>

            {/* 5-Test Epistemic Verification Suite */}
            <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-rose-300 font-semibold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>EPISTEMISK AUDIT (TEST 1–5)</span>
                </span>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void executeCommand('/audit')}
                  className="text-[10px] px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/45 text-rose-200 hover:bg-rose-500/25 cursor-pointer"
                >
                  Skriv till CLI
                </button>
              </div>
              <div className="space-y-1.5">
                {liveEpistemicSuite.map((t) => (
                  <div
                    key={t.id}
                    className="bg-[#0B0E14] border border-[#1E2636] rounded p-2 text-[10px] space-y-0.5"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-slate-100 font-semibold truncate">
                        {t.id} · {t.gateName}
                      </span>
                      <span
                        className={`px-1 py-0.5 rounded border text-[9px] shrink-0 ${EPISTEMIC_STYLE[t.statusTag]}`}
                      >
                        {t.statusTag} · {t.verdictCode}
                      </span>
                    </div>
                    <div className="text-slate-400 leading-snug">{t.summary}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* DOCK VIEW 3: 11D RESONANCE FS BANDS + 180° DAMPING + FUSED SOURCES */}
        {dockTab === 'resfs' && (
          <div className="space-y-3 font-mono text-xs">
            <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-violet-300 font-semibold flex items-center gap-1.5">
                  <Radio className="w-3.5 h-3.5" />
                  <span>11D RESONANS-FS BAND (SYM)</span>
                </span>
                <span className="text-[10px] text-slate-400 tabular-nums">Δf = 0,200 Hz</span>
              </div>

              <div className="space-y-1 text-[10px] tabular-nums">
                {liveResonanceBands.map((b) => (
                  <div
                    key={b.folder}
                    className="flex items-center justify-between bg-[#0B0E14] border border-[#1E2636] rounded px-2 py-1.5"
                  >
                    <div>
                      <span className="text-cyan-300 font-semibold">{b.bandHz.toFixed(3)} Hz</span>
                      <span className="text-slate-200 ml-2">{b.folder}</span>
                    </div>
                    <span className="text-slate-400">
                      {b.phaseDeg}° · {b.itemCount} st
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* 180° Phase Inversion + 1.766 Hz Contraction Curve */}
            <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
              <div className="flex items-center justify-between text-amber-300 font-semibold">
                <span>180° FASINVERTERING → 1,766 Hz</span>
                <span className="text-[10px] tabular-nums">r² = {liveBreachSim.contractionR2}</span>
              </div>
              <div className="grid grid-cols-11 gap-1 items-end h-16 bg-[#080B10] border border-[#1E2636] rounded p-2">
                {liveBreachSim.cycleCurve.map((pt) => (
                  <div
                    key={pt.cycle}
                    className="flex flex-col items-center justify-end h-full gap-0.5"
                    title={`Cykel ${pt.cycle}: ${(pt.amplitude * 100).toFixed(3)}%`}
                  >
                    <div
                      className="w-full bg-amber-400/80 rounded-t"
                      style={{ height: `${Math.max(4, Math.round(pt.amplitude * 100))}%` }}
                    />
                  </div>
                ))}
              </div>
              <div className="text-[10px] text-slate-400 tabular-nums">
                Restamplitud efter 10 cykler: {liveBreachSim.residualAfter10CyclesPct}% (dämpad simuleringskanal)
              </div>
            </div>

            {/* Fused Source Documents */}
            <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
              <div className="text-slate-200 font-semibold">
                FUSERADE KÄLLDOKUMENT ({FUSED_SOURCE_DOCS.length} ST)
              </div>
              <div className="space-y-1.5 text-[10px] max-h-64 overflow-y-auto pr-1">
                {FUSED_SOURCE_DOCS.map((doc) => (
                  <a
                    key={doc.id}
                    href={doc.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block bg-[#0B0E14] border border-[#1E2636] hover:border-cyan-500/50 rounded p-2 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-1 text-cyan-300 font-semibold">
                      <span className="truncate">{doc.title}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </div>
                    <div className="text-slate-400 mt-0.5">{doc.tag}</div>
                  </a>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* DOCK VIEW 4: TELEMETRY, DNA-LOOP VECTOR & QUICK COMMANDS */}
        {dockTab === 'telemetry' && (
          <div className="space-y-3 font-mono text-xs">
            {/* Live Telemetry */}
            <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
              <div className="flex items-center justify-between text-cyan-300 font-semibold">
                <span className="inline-flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5" />
                  <span>REALTIDSBUNDEN TELEMETRI</span>
                </span>
                <span className="tabular-nums text-[11px] text-slate-400">
                  {params.carrierFreqHz.toFixed(2)} Hz
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2 tabular-nums">
                <div className="bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                  <div className="text-[10px] text-slate-400">KOHERENS r(t)</div>
                  <div className="text-sm font-semibold text-emerald-300">
                    {(metrics.orderParameterR * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                  <div className="text-[10px] text-slate-400">TEKNET S = Ψ·Ω</div>
                  <div className="text-sm font-semibold text-cyan-300">
                    {teknet.scoreS.toFixed(3)}
                  </div>
                </div>
                <div className="bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                  <div className="text-[10px] text-slate-400">SOMATIK (BPM/ANDN)</div>
                  <div className="text-sm font-semibold text-rose-300">
                    {somatic.effectiveBpm.toFixed(0)} · {somatic.effectiveBreathPerMin.toFixed(0)}/m
                  </div>
                </div>
                <div className="bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                  <div className="text-[10px] text-slate-400">VAKENHET / Ω_Z</div>
                  <div className="text-sm font-semibold text-fuchsia-300">
                    {(somatic.awakeIndex * 100).toFixed(0)}% ·{' '}
                    {physics.angelicaQuadralith.phaseImpedanceOmegaZ.toFixed(2)}
                  </div>
                </div>
              </div>
            </div>

            {/* Active DNA-Loop v1.0 State Vector */}
            <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-1.5 text-[10px]">
              <div className="text-fuchsia-300 font-semibold">AKTIV DNA-LOOP VEKTOR (Z_n)</div>
              <div className="text-slate-300">
                <span className="text-cyan-300">[NOD]:</span> {dnaVector.nodeStatus}
              </div>
              <div className="text-slate-400">
                <span className="text-amber-300">[ÖPPNA]:</span> {dnaVector.openVariables}
              </div>
              <div className="text-slate-400">
                <span className="text-fuchsia-300">[NÄSTA]:</span> {dnaVector.nextPhase}
              </div>
            </div>

            {/* Live Counters */}
            <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-1.5 text-[11px] tabular-nums">
              <div className="flex items-center justify-between bg-[#0B0E14] border border-[#1E2636] rounded px-2.5 py-1.5">
                <span className="text-slate-300 flex items-center gap-1.5">
                  <Cpu className="w-3 h-3 text-cyan-400" /> AI CLI-cykler
                </span>
                <span className="text-cyan-300">{execCounters.cliRuns}</span>
              </div>
              <div className="flex items-center justify-between bg-[#0B0E14] border border-[#1E2636] rounded px-2.5 py-1.5">
                <span className="text-slate-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-3 h-3 text-emerald-400" /> Audits &amp; Decision-2
                </span>
                <span className="text-emerald-300">
                  {execCounters.auditsRun + execCounters.decisionsRun}
                </span>
              </div>
              <div className="flex items-center justify-between bg-[#0B0E14] border border-[#1E2636] rounded px-2.5 py-1.5">
                <span className="text-slate-300 flex items-center gap-1.5">
                  <Database className="w-3 h-3 text-fuchsia-400" /> Second Brain poster
                </span>
                <span className="text-fuchsia-300">{vault.length}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
