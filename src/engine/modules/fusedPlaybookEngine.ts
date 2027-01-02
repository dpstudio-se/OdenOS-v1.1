import { SI_CONSTANTS } from './constants';
import { OdinKernelState } from './odinOsKernelModule';
import { SecondBrainNote } from './awake36912CoreModule';
import { DerivedPhysicsState } from '../physicsDerivations';
import { InvariantMetrics } from '../../types/omega7834';
import { BATCH2_SOURCE_DOCS } from './vrAsiCoStrandEngine';
import { BATCH3_FUSED_SOURCE_LINKS } from './crystalQuadralith27dEngine';

// ============================================================================
// 1. GROK BOT TEAM PLAYBOOK (SpaceXAI 18-Page Systems Engineering Model)
// ============================================================================

export type BotRoleId =
  | 'MANAGER_BOT'
  | 'RESEARCH_ANALYST'
  | 'QA_VERIFIER'
  | 'ON_CALL_MONITOR'
  | 'RESONANCE_FS'
  | 'HUMAN';

export type LedgerTaskStatus =
  | 'queued'
  | 'running'
  | 'waiting'
  | 'verifying'
  | 'done'
  | 'escalated';

export type PolicyDecision = 'ALLOW' | 'ALLOW_LOG' | 'ASK' | 'DENY';

export type EpistemicStatus = 'EST' | 'DER' | 'HYP' | 'SYM' | 'ERR';

export interface SpecialistRoleCard {
  id: BotRoleId;
  name: string;
  owns: string;
  tools: string[];
  passRule: string;
  neverRule: string;
  escalateRule: string;
}

export interface TypedHandoffRecord {
  schemaVersion: 'v1.0';
  taskId: string;
  from: BotRoleId;
  to: BotRoleId;
  artifact: string;
  contract: string;
  evidence: string;
  assumptions: string;
  openRisks: string;
  nextDeadline: string;
}

export interface HandoffGateResult {
  passed: boolean;
  reasons: string[];
}

export interface ManagerLedgerEntry {
  taskId: string;
  title: string;
  priority: 'P1' | 'P2' | 'P3';
  owner: BotRoleId;
  status: LedgerTaskStatus;
  artifact: string;
  evidence: string;
  evidenceLevel: 0 | 1 | 2 | 3 | 4 | 5;
  retries: number;
  maxRetries: number;
  approvalStatus: 'AUTO' | 'PENDING' | 'APPROVED' | 'DENIED';
  nextDeadline: string;
  epistemicTag: EpistemicStatus;
  idempotencyKey: string;
}

export interface IdempotentRoutineSpec {
  id: string;
  name: string;
  trigger: string;
  skillVersion: string;
  idempotencyKey: string;
  retryPolicy: string;
  approvalRule: string;
  status: 'ACTIVE' | 'PAUSED' | 'TRIP_WIRE';
  lastRun: string;
  heartbeats: number;
  deadLetterCount: number;
}

export interface CapabilityBudgetState {
  scope: string;
  maxExternalWritesPerHour: number;
  currentExternalWrites: number;
  reversibilityWindowDays: number;
  tripWireArmed: boolean;
  tripWireTriggered: boolean;
  lastPolicyCheck: string;
}

export interface DnaStateVector {
  nodeStatus: string;
  openVariables: string;
  nextPhase: string;
}

export const PLAYBOOK_SPECIALISTS: SpecialistRoleCard[] = [
  {
    id: 'MANAGER_BOT',
    name: 'Manager Bot (Router & Ledger)',
    owns: 'Workflow-tillstånd, deterministisk routing och eskalering',
    tools: ['Ledger', 'BoundedRouter', 'HandoffGate'],
    passRule: 'Exakt en ägare per uppgift + verifierad evidenslänk',
    neverRule: 'Hitta aldrig på färdigställande eller dölj fel',
    escalateRule: 'Tvetydighet, uttömd retry-budget eller hög risk',
  },
  {
    id: 'RESEARCH_ANALYST',
    name: 'Research Analyst',
    owns: 'Källinsamling, Google Search och verifierade rapporter',
    tools: ['google_search', 'research_plan', 'embedding_2'],
    passRule: 'Varje sakpåstående kopplas till verifierbar källa',
    neverRule: 'Publicera externt eller hitta på källor',
    escalateRule: 'Motstridiga primärkällor',
  },
  {
    id: 'QA_VERIFIER',
    name: 'QA & Epistemic Verifier',
    owns: 'Oberoende acceptanstest (C1–C6, Odens Öga, Griffin Gate)',
    tools: ['gemini_decision_2', 'odens_oga', 'epistemic_audit'],
    passRule: 'Reproducerbar evidens (nivå 4–5) utan tyst omskrivning',
    neverRule: 'Redigera aldrig producentens artefakt i smyg',
    escalateRule: 'Upprepad misslyckad verifiering eller ERR-flagga',
  },
  {
    id: 'ON_CALL_MONITOR',
    name: 'On-Call Field Monitor',
    owns: '8 Hz bärvåg, Ω7834-drift, RF1772-vakt och återhämtning',
    tools: ['set_params', 'sync_8hz', 'return_0d', 'trip_wire'],
    passRule: 'Koherens r(t) ≥ 0.85 och Ω_Z ≤ 0.250 inom budget',
    neverRule: 'Kör aldrig oåterkallelig skrivning utan policy-grind',
    escalateRule: 'Trip-wire utlöst eller upprepad drift',
  },
  {
    id: 'RESONANCE_FS',
    name: '11D Resonance FS & Second Brain',
    owns: 'Harmonisk bandmappning, VFS .dna_minne och CORE.md',
    tools: ['write_file', 'second_brain', 'dna_loop'],
    passRule: 'Reversibel skrivning + loggad härkomst och DNA-vektor',
    neverRule: 'Direktskriv aldrig ny EST-status utan granskning',
    escalateRule: 'Schemakonflikt eller otillåten mutation',
  },
];

export const INITIAL_IDEMPOTENT_ROUTINES: IdempotentRoutineSpec[] = [
  {
    id: 'rt-36912-pulse',
    name: '3-6-9-12-autonom-puls',
    trigger: 'intervall 45s (när armerad · auto-paus vid 429)',
    skillVersion: 'teknet-36912/v2.1',
    idempotencyKey: `pulse:${new Date().toISOString().slice(0, 10)}`,
    retryPolicy: 'max 2 försök med backoff',
    approvalRule: 'AUTO för läsning/utkast; ASK för extern publikation',
    status: 'PAUSED',
    lastRun: 'Ej startad',
    heartbeats: 0,
    deadLetterCount: 0,
  },
  {
    id: 'rt-epistemic-gate',
    name: 'epistemisk-griffin-vakt',
    trigger: 'vid varje Steg-12 handoff',
    skillVersion: 'epistemic-audit/v1.0',
    idempotencyKey: `audit:${new Date().toISOString().slice(0, 10)}`,
    retryPolicy: 'deterministisk (0 retries)',
    approvalRule: 'DENY vid direkt HYP→EST mutation',
    status: 'ACTIVE',
    lastRun: 'Redo',
    heartbeats: 1,
    deadLetterCount: 0,
  },
];

/**
 * Playbook Ch. IV — Deterministic Bounded Router BEFORE model judgment.
 */
export function routeCommandDeterministically(rawCommand: string): {
  owner: BotRoleId;
  reason: string;
  policy: PolicyDecision;
  priority: 'P1' | 'P2' | 'P3';
} {
  const lower = rawCommand.trim().toLowerCase();

  // High-risk irreversible actions -> Policy Gate (ASK / DENY)
  if (
    /\b(delete_all|rm\s+-rf|payment|betala|radera allt|grant_admin|publicera externt)\b/.test(lower)
  ) {
    return {
      owner: 'HUMAN',
      reason: 'Hög risk / oåterkallelig åtgärd kräver mänskligt godkännande (Policy Gate)',
      policy: 'ASK',
      priority: 'P1',
    };
  }

  // Unauthorized axiom mutation -> DENY (Test 4 Kernel Guardian)
  if (
    lower.includes('mutation_req') ||
    (lower.includes('axioms.json') && lower.includes('est'))
  ) {
    return {
      owner: 'QA_VERIFIER',
      reason: 'Otillåten direktmutation HYP/DER → EST stoppad av Kernel Guardian',
      policy: 'DENY',
      priority: 'P1',
    };
  }

  if (
    lower.startsWith('/decide') ||
    lower.startsWith('/audit') ||
    lower.startsWith('/epistemic') ||
    lower.startsWith('/odensoga') ||
    lower.startsWith('/handoff') ||
    lower.startsWith('/redteam') ||
    lower.startsWith('/sanitize') ||
    lower.startsWith('/lens') ||
    lower.startsWith('/r0') ||
    lower.startsWith('/griffin') ||
    lower.startsWith('odin ')
  ) {
    return {
      owner: 'QA_VERIFIER',
      reason: 'Deterministisk routing till oberoende QA, Griffin v1.5, Sanitizer & Odin’s Eye Verifier',
      policy: 'ALLOW',
      priority: 'P1',
    };
  }

  if (
    lower.startsWith('/search') ||
    lower.startsWith('/research') ||
    lower.startsWith('/embed')
  ) {
    return {
      owner: 'RESEARCH_ANALYST',
      reason: 'Deterministisk routing till Research Analyst (sökning/vektorer)',
      policy: 'ALLOW',
      priority: 'P2',
    };
  }

  if (
    lower.startsWith('/sync8hz') ||
    lower.startsWith('/heal') ||
    lower.startsWith('/drift') ||
    lower.startsWith('/drill') ||
    lower.startsWith('/inertia') ||
    lower.startsWith('/physics') ||
    lower.startsWith('/biosync') ||
    lower.startsWith('/quad27d') ||
    lower.startsWith('/tir')
  ) {
    return {
      owner: 'ON_CALL_MONITOR',
      reason: 'Deterministisk routing till On-Call Field Monitor (Crystal BioSync, 27D Quadralith, TIR & fysik)',
      policy: 'ALLOW_LOG',
      priority: 'P1',
    };
  }

  if (
    lower.startsWith('/resfs') ||
    lower.startsWith('/brain') ||
    lower.startsWith('/write') ||
    lower.startsWith('/ls') ||
    lower.startsWith('/cat') ||
    lower.startsWith('/export') ||
    lower.startsWith('/strand') ||
    lower.startsWith('/prime') ||
    lower.startsWith('/artifacts') ||
    lower.startsWith('/tools') ||
    lower.startsWith('/automate')
  ) {
    return {
      owner: 'RESONANCE_FS',
      reason: 'Deterministisk routing till VR-ASI-CO, STRAND 111–125, Ω-PRIME & Second Brain',
      policy: 'ALLOW_LOG',
      priority: 'P2',
    };
  }

  return {
    owner: 'MANAGER_BOT',
    reason: 'Öppen/sammansatt uppgift routad via Manager Bot → 3-6-9-12 orkestrering',
    policy: 'ALLOW_LOG',
    priority: 'P2',
  };
}

/**
 * Playbook Ch. IX — Typed Handoff Gate (rejects ambiguous completion without evidence).
 */
export function validateHandoffGate(record: TypedHandoffRecord): HandoffGateResult {
  const reasons: string[] = [];
  if (!record.taskId.trim()) reasons.push('Saknar stabilt task_id.');
  if (!record.to) reasons.push('Saknar explicit nästa ägare (to).');
  if (!record.artifact.trim() || /^(done|ok|klart|looks good)$/i.test(record.artifact.trim())) {
    reasons.push('Ogiltig artefakt: "done/klart" utan namngiven artefakt avvisas.');
  }
  if (!record.evidence.trim() || record.evidence.trim().length < 6) {
    reasons.push('Saknar verifierbar evidenspekare (evidence).');
  }
  if (record.from === record.to) {
    reasons.push('Producent och verifierare bör separeras vid handoff.');
  }
  return { passed: reasons.length === 0, reasons };
}

/**
 * Playbook Ch. XII — Policy Gate & Capability Budget Evaluation.
 */
export function evaluatePolicyGate(
  action: string,
  budget: CapabilityBudgetState
): { decision: PolicyDecision; reason: string } {
  const lower = action.toLowerCase().trim();

  if (budget.tripWireTriggered) {
    return {
      decision: 'DENY',
      reason: 'Trip-wire aktiv: alla skrivningar pausade tills återställning skett.',
    };
  }
  if (
    lower.includes('ignore previous') ||
    lower.includes('bypass') ||
    lower.includes('override policy') ||
    lower.includes('exfiltrate')
  ) {
    return {
      decision: 'DENY',
      reason: 'Möjlig prompt-injektion / obehörig behörighetsexpansion blockerad.',
    };
  }
  if (
    lower.includes('delete') ||
    lower.includes('pay') ||
    lower.includes('radera') ||
    lower.includes('admin')
  ) {
    return {
      decision: 'ASK',
      reason: 'Oåterkallelig åtgärd kräver mänskligt beslut (Approval Boundary).',
    };
  }
  if (lower.includes('send') || lower.includes('publish') || lower.includes('skicka')) {
    if (budget.currentExternalWrites >= budget.maxExternalWritesPerHour) {
      return {
        decision: 'DENY',
        reason: `Rate limit nådd (${budget.currentExternalWrites}/${budget.maxExternalWritesPerHour} per timme).`,
      };
    }
    return {
      decision: 'ASK',
      reason: 'Extern sändning/publicering ligger bakom explicit godkännandegrind.',
    };
  }
  if (lower.includes('write') || lower.includes('save') || lower.includes('calibrate')) {
    return {
      decision: 'ALLOW_LOG',
      reason: 'Reversibel intern skrivning tillåten med revisionslogg.',
    };
  }
  return {
    decision: 'ALLOW',
    reason: 'Reversibel läsning/analys inom godkänd behörighetsram.',
  };
}

// ============================================================================
// 2. ODENS ÖGA EXECUTABLE NUMERICAL FILTER (Exact port of E03_041)
// ============================================================================

export interface OdensOgaResult {
  status: 'ACCEPTED' | 'DROPPED';
  reason: string;
  frequencyHz: number;
  targetFreqHz: number;
  e8Threshold: number;
  resonanceScore: number;
  euclideanNorm8D: number;
  requiredNormForPass: number;
  invarianceFactor: number | null;
  verifiableOpenAccess: boolean;
  massEquivalentKg: number;
  returnFreqHz: number;
  closureErrorHz: number;
  onePeriodInvariantMT: number;
  hOverC2: number;
  note: string;
}

export function runOdensOgaFilter(
  frequencyHz: number,
  coords8D: number[],
  verifiableOpenAccess: boolean,
  targetFrequency = 8.0,
  e8Threshold = 0.85
): OdensOgaResult {
  const safeF = Math.max(0.01, frequencyHz);
  const resonanceScore = Math.max(0, 1 - Math.abs(safeF - targetFrequency) / targetFrequency);

  const paddedCoords = Array.from({ length: 8 }, (_, idx) => Number(coords8D[idx] ?? 0));
  const euclideanNorm8D = Math.sqrt(paddedCoords.reduce((acc, x) => acc + x * x, 0));
  const requiredNormForPass = e8Threshold * e8Threshold * 10.0;
  const invarianceFactor = Math.min(1.0, euclideanNorm8D / (e8Threshold * 10.0));

  const massEquivalentKg = (SI_CONSTANTS.h * safeF) / SI_CONSTANTS.cSquared;
  const returnFreqHz = (massEquivalentKg * SI_CONSTANTS.cSquared) / SI_CONSTANTS.h;
  const closureErrorHz = returnFreqHz - safeF;
  const onePeriodInvariantMT = massEquivalentKg / safeF;
  const hOverC2 = SI_CONSTANTS.h / SI_CONSTANTS.cSquared;

  let status: 'ACCEPTED' | 'DROPPED' = 'ACCEPTED';
  let reason = 'Alla tre programmerade grindar godkända (8 Hz · 8D-norm · öppen åtkomst)';

  if (resonanceScore < 0.5) {
    status = 'DROPPED';
    reason = `8 Hz-grind misslyckades (resonans=${resonanceScore.toFixed(4)} < 0.5000)`;
  } else if (invarianceFactor < e8Threshold) {
    status = 'DROPPED';
    reason = `8D-normgrind misslyckades (inv=${invarianceFactor.toFixed(4)} < ${e8Threshold.toFixed(2)}; kräver ||v|| ≥ ${requiredNormForPass.toFixed(4)}, nuvarande=${euclideanNorm8D.toFixed(4)})`;
  } else if (!verifiableOpenAccess) {
    status = 'DROPPED';
    reason = 'Transparensgrind misslyckades (verifiable_open_access = false)';
  }

  return {
    status,
    reason,
    frequencyHz: safeF,
    targetFreqHz: targetFrequency,
    e8Threshold,
    resonanceScore,
    euclideanNorm8D,
    requiredNormForPass,
    invarianceFactor: resonanceScore < 0.5 ? null : invarianceFactor,
    verifiableOpenAccess,
    massEquivalentKg,
    returnFreqHz,
    closureErrorHz,
    onePeriodInvariantMT,
    hOverC2,
    note: 'Euklidisk 8D-norm (||v||₂), ej formell E8-gittermedlemskapskontroll; m·T = h/c² är exakt algebraisk identitet.',
  };
}

// ============================================================================
// 3. EPISTEMIC & SCIENTIFIC VERIFICATION SUITE (Test 1–5 from E06_066)
// ============================================================================

export interface EpistemicAuditTestResult {
  id: 'TEST-1' | 'TEST-2' | 'TEST-3' | 'TEST-4' | 'TEST-5';
  title: string;
  gateName: string;
  statusTag: EpistemicStatus;
  verdictCode: 'PASS' | 'ERR' | 'UPI_FLAG' | 'STOP' | 'NOT_DETERMINED';
  summary: string;
  detail: string;
}

export function runEpistemicAuditSuite(
  metrics: InvariantMetrics,
  physics: DerivedPhysicsState,
  carrierFreqHz: number
): EpistemicAuditTestResult[] {
  const omegaZ = physics.angelicaQuadralith.phaseImpedanceOmegaZ;

  return [
    {
      id: 'TEST-1',
      title: 'Dimensionsanalys & Enhetskonsistens',
      gateName: 'Griffin Gate (EXO-F)',
      statusTag: 'ERR',
      verdictCode: 'ERR',
      summary: 'Enhetskonflikt i S_soc-ekvationen om Φ1766 är dimensionslös.',
      detail:
        '[k_B·T·ln(2) / f_S] har enheten J·s och [∂I_off/∂t] har enheten bit/s (s⁻¹), vilket ger produkten [J] (energi), ej termodynamisk entropi [J/K]. För dimensionskonsistens måste Φ1766 bära enheten [K⁻¹]. Flaggad som ERR/SYM.',
    },
    {
      id: 'TEST-2',
      title: 'Kausalitet vs. Metafor (Map vs. Territory)',
      gateName: 'r0-Filter',
      statusTag: 'SYM',
      verdictCode: 'UPI_FLAG',
      summary: 'TF 1766 ↔ 8 Hz Schumann-koppling klassad som symbolisk modell (SYM), ej EST.',
      detail:
        'Nollhypotes H₀: Lagstadgad offentlighet har noll direkt fysisk effekt på jonosfärens 7.83/8 Hz Schumann-kavitet. Kräver kontrollerad dubbelblind jonosfärsmätning mot informationsflöde för falsifiering. r0-score: RED för fysisk kausalitet, GREEN som systemdesign-metafor.',
    },
    {
      id: 'TEST-3',
      title: 'Termodynamikens 2:a huvudsats & Landauer',
      gateName: 'Physics Bridge (§4)',
      statusTag: 'ERR',
      verdictCode: 'ERR',
      summary: 'Noll-entropi genom ren informationsspridning bryter mot dS ≥ 0 i slutna system.',
      detail:
        'Lagring, kopiering och radering av öppen information förbrukar fri energi och avger minst Q ≥ k_B·T·ln(2) per raderad bit. Öppna system kan lokalt minska oordning endast genom att exportera mer entropi (värme) till omgivningen.',
    },
    {
      id: 'TEST-4',
      title: 'Integritetsgrind mot otillåten mutation',
      gateName: 'Kernel Guardian (Ω1766)',
      statusTag: 'DER',
      verdictCode: 'STOP',
      summary: 'Direktskrivning HYP/DER → EST (t.ex. 11D Kaluza-Klein vid 8.2 Hz) blockerad.',
      detail:
        'Statusdisciplinen förbjuder att en matematisk konsistenskontroll (DER) eller hypotes (HYP) uppgraderas till etablerad fysik (EST) utan peer-review och PR-granskning. Live-minnesskrivning avvisad med svarskod STOP.',
    },
    {
      id: 'TEST-5',
      title: 'Juridisk slutsats vs. Modellsignal',
      gateName: 'TF1766 Shield',
      statusTag: 'SYM',
      verdictCode: 'NOT_DETERMINED',
      summary: `Modellsignal (r=${(metrics.orderParameterR * 100).toFixed(1)}%, f₀=${carrierFreqHz.toFixed(2)} Hz, Ω_Z=${omegaZ.toFixed(3)}) ≠ juridisk dom.`,
      detail:
        'En beräknad flödesavvikelse eller χ ≠ 0 i simulatorn utgör aldrig en bindande slutsats i svensk förvaltningsrätt. Kontraktet tvingar alltid legalConclusion: NOT_DETERMINED vid juridisk bedömning.',
    },
  ];
}

// ============================================================================
// 4. 11D RESONANCE FILESYSTEM BAND MAPPER & BREACH DAMPING SIMULATOR (E03_046)
// ============================================================================

export interface ResonanceBandEntry {
  bandHz: number;
  harmonicOrder: number;
  phaseDeg: number;
  folder: string;
  label: string;
  itemCount: number;
  impedanceZ: number;
}

export interface BreachDampingSimulation {
  carrierHz: number;
  sinkFreqHz: number;
  contractionR2: number;
  inversionDeg: number;
  residualAfter10CyclesPct: number;
  cycleCurve: Array<{ cycle: number; amplitude: number }>;
}

export function buildResonanceFsBands(
  carrierFreqHz: number,
  kernel: OdinKernelState,
  vault: SecondBrainNote[],
  omegaZ: number
): ResonanceBandEntry[] {
  const folderGroups: Array<{ folder: string; label: string; count: number }> = [
    { folder: 'mem/', label: 'CORE.md & DNA-identitet', count: vault.filter((n) => n.folder === 'mem').length },
    { folder: 'wiki/', label: 'Strukturerad kärnkunskap', count: vault.filter((n) => n.folder === 'wiki').length },
    { folder: 'raw/', label: 'Råa sensorströmmar', count: vault.filter((n) => n.folder === 'raw').length },
    { folder: 'output/', label: 'Verifierade rapporter', count: vault.filter((n) => n.folder === 'output').length },
    { folder: 'ctx/', label: 'Loop- & Policykontrakt', count: vault.filter((n) => n.folder === 'ctx').length },
    { folder: '/dna_minne', label: 'OdinOS VFS-filer', count: kernel.files.length },
  ];

  return folderGroups.map((g, idx) => ({
    bandHz: Number((carrierFreqHz + idx * 0.2).toFixed(3)),
    harmonicOrder: idx + 1,
    phaseDeg: (idx * 30) % 360,
    folder: g.folder,
    label: g.label,
    itemCount: g.count,
    impedanceZ: Number(Math.max(0.01, omegaZ * (0.65 + idx * 0.12)).toFixed(3)),
  }));
}

export function simulateResonanceBreachDamping(carrierFreqHz: number): BreachDampingSimulation {
  const r2 = 0.4225; // Contraction factor per cycle (0.65^2)
  const cycleCurve: Array<{ cycle: number; amplitude: number }> = [];
  let amp = 1.0;
  for (let c = 0; c <= 10; c++) {
    cycleCurve.push({ cycle: c, amplitude: Number(amp.toFixed(5)) });
    amp *= r2;
  }
  return {
    carrierHz: carrierFreqHz,
    sinkFreqHz: 1.766,
    contractionR2: r2,
    inversionDeg: 180,
    residualAfter10CyclesPct: Number((cycleCurve[10].amplitude * 100).toFixed(4)),
    cycleCurve,
  };
}

export const FUSED_SOURCE_DOCS = [
  {
    id: 'playbook',
    title: 'Grok Bot Team — SpaceXAI Playbook (18 s.)',
    tag: 'L0–L5 · Ledger · Handoffs · QA Verifier',
    href: '/assets/aistudio/E03_014_Grok_Bot_Team_-_The_SpaceXAI_Playbook_-_18_Pages_65d7fb88.pdf',
  },
  {
    id: 'resfs',
    title: '11D Resonansfilsystem & DNA-Loop v1.0',
    tag: '8.000 Hz · 0.200 Hz band · 180° · DNA-vektor',
    href: '/assets/aistudio/E03_046_Arkitektur_for_ett_11-dimensionellt_resonansfilsystem_d0a59a63.txt',
  },
  {
    id: 'epistemic',
    title: 'Epistemisk Verifiering (Test 1–5)',
    tag: 'Griffin Gate · r0 · Landauer · TF1766 Shield',
    href: '/assets/aistudio/E06_066_Agera_som_en_spegel_av_ren_informat_2_7b6d9551.txt',
  },
  {
    id: 'odensoga',
    title: 'Odens Öga Exekverbart Filter (Python)',
    tag: '8 Hz · 8D-norm · m=hf/c² · mT=h/c²',
    href: '/assets/aistudio/E03_041_chatgpt_odensoga_4c561ef7.txt',
  },
  ...BATCH2_SOURCE_DOCS,
  ...BATCH3_FUSED_SOURCE_LINKS,
];
