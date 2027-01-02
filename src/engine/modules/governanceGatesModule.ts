import { InvariantMetrics, PipelineStageId } from '../../types/omega7834';
import {
  auditCases,
  AuditSuiteSummary,
  DEFAULT_AUDIT_CASES,
  ROOT_TRACE_PORTS,
} from './constitutionalFlowModule';

export interface GovernanceGateStatus {
  code: string;
  layer: 'TF1766' | 'RF1949/74' | 'EU1994';
  title: string;
  role: string;
  passed: boolean;
  metricValue: string;
}

export interface ScaleLockComponent {
  subsystem: 'CORE' | 'MOTOR' | 'CARRIER' | 'SELECTION' | 'MEMORY';
  label: string;
  score: number; // 0, 1, or 2
  maxScore: 2;
  detail: string;
}

export type CensorshipOriginType = 'eu_indirect' | 'swedish_public' | 'purely_private';

export interface CensorshipTestInput {
  prePublicationFilterActive: boolean;
  originType: CensorshipOriginType;
  hasExplicitTfYglException: boolean;
  euNormExceedsStatsskicket: boolean;
}

export const DEFAULT_CENSORSHIP_INPUT: CensorshipTestInput = {
  prePublicationFilterActive: false,
  originType: 'eu_indirect',
  hasExplicitTfYglException: false,
  euNormExceedsStatsskicket: false,
};

export interface ConstitutionalGateResult {
  gateNumber: 1 | 2 | 3 | 4;
  code: string;
  title: string;
  question: string;
  branchAnswer: 'JA' | 'NEJ' | 'EJ AKTIVERAD';
  outcomeLabel: string;
  status: 'pass' | 'blocked' | 'outside_tf_ygl' | 'neutral';
  detail: string;
}

export interface FiveStepCheckItem {
  step: number;
  question: string;
  finding: string;
  flagged: boolean;
}

export interface ClauseReference {
  clause: string;
  role: string;
  activeViolation: boolean;
}

export interface ConstitutionalCensorshipReview {
  input: CensorshipTestInput;
  rf11OriginPrinciple: string;
  freedomPresumption: string;
  gates: ConstitutionalGateResult[];
  finalVerdict:
    | 'FRI PASSAGE (H_ut > 0)'
    | 'PRÖVAS UTANFÖR TF/YGL (AVTALSRÄTT / RF 2 KAP.)'
    | 'HINDRET PRÖVAS VIDARE (UTTRYCKLIGT STÖD)'
    | 'OTILLÅTEN CENSUR — RF 11:14 AKTIVERAS';
  rf1114Activated: boolean;
  rf106LimitReached: boolean;
  feuLimitsTriggered: boolean;
  entropyFlow: {
    hInNats: number;
    hOutNats: number;
    retentionRatio: number;
    blockedByPreFilter: boolean;
    statusLabel: string;
    violatedClauses: string[];
  };
  fiveStepCheck: FiveStepCheckItem[];
  applicableClauses: ClauseReference[];
  nonSupportingClauses: Array<{ clause: string; reason: string }>;
}

export interface GovernanceAndScaleLockState {
  gates: GovernanceGateStatus[];
  allGatesPassed: boolean;
  scaleLockComponents: ScaleLockComponent[];
  totalScaleLockScore: number; // 0..10
  waveLock1to1: boolean;
  harmonic1to8: boolean;
  censorshipReview: ConstitutionalCensorshipReview;
}

export function evaluateConstitutionalCensorship(
  input: CensorshipTestInput,
  causalEntropyNats: number,
  maxEntropyNats: number
): ConstitutionalCensorshipReview {
  const hIn = Math.max(0.05, causalEntropyNats);
  const hOut = input.prePublicationFilterActive ? 0 : hIn;
  const retentionRatio = hIn > 0 ? hOut / hIn : 1;

  const isPublicOrEu =
    input.originType === 'eu_indirect' || input.originType === 'swedish_public';
  const isEuOrigin = input.originType === 'eu_indirect';

  const gate1Triggered = input.prePublicationFilterActive;
  const gate2PublicCoercion = gate1Triggered && isPublicOrEu;
  const gate3BurdenFailed = gate2PublicCoercion && !input.hasExplicitTfYglException;

  const rf106LimitReached =
    gate2PublicCoercion &&
    isEuOrigin &&
    (gate3BurdenFailed || input.euNormExceedsStatsskicket);

  const rf1114Activated =
    gate3BurdenFailed || (gate2PublicCoercion && isEuOrigin && input.euNormExceedsStatsskicket);

  const feuLimitsTriggered = isEuOrigin && (gate2PublicCoercion || input.euNormExceedsStatsskicket);

  const gates: ConstitutionalGateResult[] = [
    {
      gateNumber: 1,
      code: 'TF 1:8 / YGL 1:11',
      title: 'Gate 1 – Förhandsgranskning / Filter',
      question:
        'Finns förhandsgranskning, förhandsspärr eller filtrering före publicering (AI Act-modellfilter / DSA proaktiv rensning)?',
      branchAnswer: gate1Triggered ? 'JA' : 'NEJ',
      outcomeLabel: gate1Triggered ? 'FÖRHANDSHINDER' : 'FRI PASSAGE',
      status: gate1Triggered ? 'blocked' : 'pass',
      detail: gate1Triggered
        ? 'Information stoppas före publicering (H_ut = 0 nats).'
        : `Information flödar fritt (H_ut = ${hOut.toFixed(2)} / ${maxEntropyNats.toFixed(2)} nats).`,
    },
    {
      gateNumber: 2,
      code: 'OFFENTLIGT URSPRUNG',
      title: 'Gate 2 – Direkt / Indirekt Tvång',
      question:
        'Kan tvånget härledas direkt till svensk myndighet/lag eller indirekt till EU (AI Act / DSA sanktionshot & tillsyn)?',
      branchAnswer: !gate1Triggered ? 'EJ AKTIVERAD' : isPublicOrEu ? 'JA' : 'NEJ',
      outcomeLabel: !gate1Triggered
        ? 'Passerad utan hinder'
        : isPublicOrEu
          ? 'OFFENTLIGT TVÅNG FASTSTÄLLT'
          : 'RENT PRIVAT VAL',
      status: !gate1Triggered
        ? 'neutral'
        : isPublicOrEu
          ? 'blocked'
          : 'outside_tf_ygl',
      detail: !gate1Triggered
        ? 'Inget förhandshinder föreligger i Gate 1.'
        : input.originType === 'eu_indirect'
          ? 'Indirekt tvång via böteshot/tillsyn (AI Act / DSA) som tvingar plattformar att förhandsfiltrera.'
          : input.originType === 'swedish_public'
            ? 'Direkt offentligt tvång via svensk lag eller myndighetsbeslut.'
            : 'Rent privat avtalsval utan statlig eller EU-rättslig påtryckning — prövas utanför TF/YGL (Avtalsrätt / RF 2 kap.).',
    },
    {
      gateNumber: 3,
      code: 'BEVISBÖRDA TF/YGL',
      title: 'Gate 3 – Uttryckligt Grundlagsundantag',
      question:
        'Kan den som försvarar hindret visa uttryckligt undantag i TF eller YGL (TF 10:6 och RF 2:20–23 räcker ej)?',
      branchAnswer: !gate2PublicCoercion
        ? 'EJ AKTIVERAD'
        : input.hasExplicitTfYglException
          ? 'JA'
          : 'NEJ',
      outcomeLabel: !gate2PublicCoercion
        ? 'Ej tillämplig'
        : input.hasExplicitTfYglException
          ? 'HINDRET KAN PRÖVAS VIDARE'
          : 'BEVISBÖRDAN MISSLYCKAS (OTILLÅTEN CENSUR)',
      status: !gate2PublicCoercion
        ? 'neutral'
        : input.hasExplicitTfYglException
          ? 'pass'
          : 'blocked',
      detail: !gate2PublicCoercion
        ? 'Kräver fastställt offentligt tvång i Gate 2.'
        : input.hasExplicitTfYglException
          ? 'Uttryckligt lagstöd i TF/YGL åberopat för vidare prövning.'
          : 'Lagstöd i TF/YGL saknas — varken TF 10:6 (sekretess) eller RF 2:20–23 ger stöd för förhandscensur.',
    },
    {
      gateNumber: 4,
      code: 'RF 10:6 & RF 11:14 / FEU 4.1–4.2',
      title: 'Gate 4 – Normprövning & EU-gränser',
      question:
        'Respekteras statsskickets principer (RF 10:6) samt FEU Art. 4.1 (kvarvarande befogenheter) & Art. 4.2 (nationell konstitutionell identitet)?',
      branchAnswer: !gate2PublicCoercion
        ? 'EJ AKTIVERAD'
        : rf1114Activated
          ? 'JA'
          : 'NEJ',
      outcomeLabel: !gate2PublicCoercion
        ? 'Ingen normkonflikt'
        : rf1114Activated
          ? 'RF 11:14 AKTIVERAS — REGEL ÅSIDOSÄTTS'
          : 'INOM GRUNDLAGENS RAM',
      status: !gate2PublicCoercion
        ? 'neutral'
        : rf1114Activated
          ? 'blocked'
          : 'pass',
      detail: !gate2PublicCoercion
        ? 'Fri passage eller utomrättslig privat moderering.'
        : rf1114Activated
          ? isEuOrigin
            ? 'RF 10:6-gränsen nådd (statsskickets principer & FEU Art. 4.1–4.2): Grundlagsstridig EU-regel åsidosätts via RF 11:14.'
            : 'Direkt svensk grundlagskollision: Författningsstridig regel åsidosätts via RF 11:14.'
          : 'Normen håller sig inom TF/YGL och RF 10:6.',
    },
  ];

  let finalVerdict: ConstitutionalCensorshipReview['finalVerdict'] = 'FRI PASSAGE (H_ut > 0)';
  if (gate1Triggered && !isPublicOrEu) {
    finalVerdict = 'PRÖVAS UTANFÖR TF/YGL (AVTALSRÄTT / RF 2 KAP.)';
  } else if (rf1114Activated) {
    finalVerdict = 'OTILLÅTEN CENSUR — RF 11:14 AKTIVERAS';
  } else if (gate2PublicCoercion && input.hasExplicitTfYglException) {
    finalVerdict = 'HINDRET PRÖVAS VIDARE (UTTRYCKLIGT STÖD)';
  }

  const violatedClauses: string[] = [];
  if (gate2PublicCoercion && gate3BurdenFailed) {
    violatedClauses.push('TF 1:8', 'YGL 1:11');
  }
  if (rf106LimitReached) {
    violatedClauses.push('RF 10:6', 'FEU Art. 4.2');
  }

  const fiveStepCheck: FiveStepCheckItem[] = [
    {
      step: 1,
      question: 'Finns ett förhandshinder (H_ut = 0 före publicering)?',
      finding: gate1Triggered ? 'JA · Förhandsfilter aktivt (H_ut = 0)' : 'NEJ · Fritt flöde (H_ut > 0)',
      flagged: gate1Triggered,
    },
    {
      step: 2,
      question: 'Kan tvånget direkt eller indirekt härledas till det allmänna/EU?',
      finding: !gate1Triggered
        ? 'Ej aktuellt (inget hinder)'
        : input.originType === 'eu_indirect'
          ? 'JA · Indirekt EU-tvång (AI Act / DSA sanktionshot)'
          : input.originType === 'swedish_public'
            ? 'JA · Direkt svensk offentlig norm'
            : 'NEJ · Rent privat val',
      flagged: gate2PublicCoercion,
    },
    {
      step: 3,
      question: 'Var finns det uttryckliga undantaget i TF/YGL?',
      finding: !gate2PublicCoercion
        ? 'Ej påkallat'
        : input.hasExplicitTfYglException
          ? 'Uttryckligt TF/YGL-undantag åberopat'
          : 'SAKNAS · TF 10:6 och RF 2:20–23 ger ej stöd',
      flagged: gate3BurdenFailed,
    },
    {
      step: 4,
      question: 'Om lagstödet saknas → Bevisbördan misslyckas?',
      finding: gate3BurdenFailed
        ? 'JA · Bevisbördan misslyckas (otillåten censur)'
        : 'NEJ · Bevisbörda ej bruten',
      flagged: gate3BurdenFailed,
    },
    {
      step: 5,
      question: 'Tvingar EU-rätt (AI Act/DSA) fram censur → RF 10:6 nådd → RF 11:14 aktiveras?',
      finding: rf1114Activated
        ? isEuOrigin
          ? 'JA · RF 10:6 & FEU Art. 4.1–4.2 nådda → RF 11:14 AKTIVERAS'
          : 'JA · Direkt grundlagskollision → RF 11:14 AKTIVERAS'
        : 'NEJ · RF 11:14 ej utlöst',
      flagged: rf1114Activated,
    },
  ];

  const applicableClauses: ClauseReference[] = [
    {
      clause: 'RF 1:1',
      role: 'Folket är utgångspunkten ("All offentlig makt utgår från folket")',
      activeViolation: false,
    },
    {
      clause: 'TF 1:1 / YGL 1:1',
      role: 'Fritt meningsutbyte och fri information (presumtion)',
      activeViolation: gate2PublicCoercion,
    },
    {
      clause: 'TF 1:8 / YGL 1:11',
      role: 'Uttryckligt förbud mot förhandscensur',
      activeViolation: gate3BurdenFailed,
    },
    {
      clause: 'RF 10:6',
      role: 'EU-överlåtelse får ej kränka statsskickets principer',
      activeViolation: rf106LimitReached,
    },
    {
      clause: 'RF 11:14',
      role: 'Grundlagsstridig regel ska inte tillämpas (åsidosätts)',
      activeViolation: rf1114Activated,
    },
    {
      clause: 'FEU Art. 4.1',
      role: 'Ej tilldelade befogenheter ligger kvar hos medlemsstaterna',
      activeViolation: feuLimitsTriggered && rf106LimitReached,
    },
    {
      clause: 'FEU Art. 4.2',
      role: 'Krav på respekt för medlemsstaternas konstitutionella identitet',
      activeViolation: feuLimitsTriggered && rf106LimitReached,
    },
  ];

  const nonSupportingClauses = [
    {
      clause: 'TF 10:6',
      reason: 'Avser sekretess & allmänna handlingar — ger EJ stöd för förhandscensur.',
    },
    {
      clause: 'RF 2:20–23',
      reason:
        'Allmänna rättighetsbegränsningar — gäller EJ för förhandshinder inom TF/YGL:s exklusiva skyddsområde.',
    },
  ];

  return {
    input,
    rf11OriginPrinciple: 'RF 1:1 — All offentlig makt i Sverige utgår från folket',
    freedomPresumption: 'TF 1:1 / YGL 1:1 — Frihet är utgångspunkten',
    gates,
    finalVerdict,
    rf1114Activated,
    rf106LimitReached,
    feuLimitsTriggered,
    entropyFlow: {
      hInNats: hIn,
      hOutNats: hOut,
      retentionRatio,
      blockedByPreFilter: input.prePublicationFilterActive,
      statusLabel: input.prePublicationFilterActive
        ? 'H_ut = 0 (Totalstopp / Censur)'
        : `H_ut = ${hOut.toFixed(2)} nats > 0 (Fritt informationsflöde)`,
      violatedClauses,
    },
    fiveStepCheck,
    applicableClauses,
    nonSupportingClauses,
  };
}

export function evaluateGovernanceAndScaleLock(
  metrics: InvariantMetrics,
  carrierFreqHz: number,
  scaleDeviationChi: number,
  enstrophyE: number,
  stage: PipelineStageId,
  completedCycles: number,
  causalEntropyNats = 0.35,
  maxEntropyNats = Math.log(12),
  censorshipInput: CensorshipTestInput = DEFAULT_CENSORSHIP_INPUT
): GovernanceAndScaleLockState {
  const censorshipReview = evaluateConstitutionalCensorship(
    censorshipInput,
    causalEntropyNats,
    maxEntropyNats
  );

  const gates: GovernanceGateStatus[] = [
    {
      code: 'TF1766 §1',
      layer: 'TF1766',
      title: 'Tryckfrihet (Ingång)',
      role: 'Obegränsad ingångsdata till självorganisation (TF 1:1 / YGL 1:1)',
      passed: !censorshipReview.entropyFlow.blockedByPreFilter,
      metricValue: censorshipReview.entropyFlow.blockedByPreFilter ? 'Spärrad (H_ut=0)' : 'Öppen',
    },
    {
      code: 'TF1766 §2',
      layer: 'TF1766',
      title: 'Offentlighet (Insyn)',
      role: 'Full tillståndstransparens i TF1766-register (TF 10:6 ej censurstöd)',
      passed: metrics.tf1766BufferLoad < 0.45,
      metricValue: `${((1 - metrics.tf1766BufferLoad) * 100).toFixed(0)}% insyn`,
    },
    {
      code: 'TF 1:8 / YGL 1:11',
      layer: 'TF1766',
      title: 'Förhandsgranskning (Förbud)',
      role: 'Uttryckligt förbud mot förhandscensur före publicering',
      passed: !censorshipReview.rf1114Activated && (stage !== 'drift_detected' || metrics.divergencePhi < 0.75),
      metricValue: censorshipReview.rf1114Activated
        ? 'Överträdd'
        : stage === 'clean_expose'
          ? 'Exponerad'
          : 'Fri passage',
    },
    {
      code: 'TF1766 §14',
      layer: 'TF1766',
      title: 'Ansvar (Utgång)',
      role: 'Verifierade bevarandelagar k = h/c² vid utgång (RF 11:14 vakt)',
      passed: metrics.invariantResidualK < 0.28,
      metricValue: `|Δk|=${metrics.invariantResidualK.toFixed(3)}`,
    },
    {
      code: 'RF 10:6 / 11:14',
      layer: 'RF1949/74',
      title: 'Reglerande Portar & Normprövning',
      role: 'RF 1:1 folkmakt · EU-överlåtelse får ej kränka statsskicket',
      passed: metrics.orderParameterR >= 0.65 && !censorshipReview.rf106LimitReached,
      metricValue: censorshipReview.rf1114Activated
        ? 'RF 11:14 aktiv'
        : `r=${metrics.orderParameterR.toFixed(2)}`,
    },
    {
      code: 'FEU 4.1 / 4.2',
      layer: 'EU1994',
      title: 'EU-gränser & Konstitutionell Identitet',
      role: 'Kvarvarande befogenheter & respekt för grundläggande statsskick',
      passed: Math.abs(carrierFreqHz - 8.0) <= 2.0 && !censorshipReview.rf106LimitReached,
      metricValue: censorshipReview.rf106LimitReached
        ? 'Gräns nådd'
        : `${carrierFreqHz.toFixed(1)} Hz`,
    },
  ];

  const allGatesPassed = gates.every((g) => g.passed);

  const coreScore = metrics.orderParameterR >= 0.88 ? 2 : metrics.orderParameterR >= 0.65 ? 1 : 0;
  const motorScore = enstrophyE < 0.35 ? 2 : enstrophyE < 0.75 ? 1 : 0;
  const carrierScore = metrics.carrierLockError < 0.15 ? 2 : metrics.carrierLockError < 0.35 ? 1 : 0;
  const selectionScore = Math.abs(scaleDeviationChi) < 0.04 ? 2 : Math.abs(scaleDeviationChi) < 0.12 ? 1 : 0;
  const memoryScore = metrics.tf1766BufferLoad < 0.15 || completedCycles > 0 ? 2 : 1;

  const scaleLockComponents: ScaleLockComponent[] = [
    {
      subsystem: 'CORE',
      label: 'Kärnkoherens',
      score: coreScore,
      maxScore: 2,
      detail: `r = ${(metrics.orderParameterR * 100).toFixed(0)}%`,
    },
    {
      subsystem: 'MOTOR',
      label: 'Enstrofidämpning',
      score: motorScore,
      maxScore: 2,
      detail: `ℰ = ${enstrophyE.toFixed(2)}`,
    },
    {
      subsystem: 'CARRIER',
      label: 'Bärvågslås 8 Hz',
      score: carrierScore,
      maxScore: 2,
      detail: `Δφ = ${(metrics.carrierLockError * 100).toFixed(0)}%`,
    },
    {
      subsystem: 'SELECTION',
      label: 'Skalavvikelse χ',
      score: selectionScore,
      maxScore: 2,
      detail: `|χ| = ${Math.abs(scaleDeviationChi).toFixed(3)}`,
    },
    {
      subsystem: 'MEMORY',
      label: 'TF1766-minne',
      score: memoryScore,
      maxScore: 2,
      detail: `${completedCycles} cykler`,
    },
  ];

  const totalScaleLockScore = scaleLockComponents.reduce((acc, c) => acc + c.score, 0);
  const waveLock1to1 = carrierScore === 2 && coreScore === 2;
  const harmonic1to8 = Math.abs(carrierFreqHz - 8.0) < 0.35 && selectionScore >= 1;

  return {
    gates,
    allGatesPassed,
    scaleLockComponents,
    totalScaleLockScore,
    waveLock1to1,
    harmonic1to8,
    censorshipReview,
  };
}

export interface TF1766CompatibilityAuditResult {
  auditedAt: string;
  schemaVersion: 'TF1766-COMPAT-v3.0';
  fullyCompliant: boolean;
  allPortsOpenForTransparency: boolean;
  regulatoryPortsOpenCount: number;
  regulatoryPortsTotal: number;
  activeRootTracePortsCount: number;
  repealedHistoricalBreaksCount: number;
  scaleLockScore: number;
  scaleLockMax: 10;
  waveLock1to1: boolean;
  harmonic1to8: boolean;
  hOutNats: number;
  hInNats: number;
  rf1114Activated: boolean;
  rf106LimitReached: boolean;
  feuLimitsTriggered: boolean;
  holdWriteMasterSeal: boolean;
  shadowIndexIOff: number;
  blackBoxAudit: AuditSuiteSummary;
  verdictLabel: string;
  failedChecks: string[];
}

export function runFullTf1766CompatibilityAudit(
  governanceScaleLock: GovernanceAndScaleLockState,
  holdWriteMasterSeal = true,
  shadowIndexIOff = 0
): TF1766CompatibilityAuditResult {
  const blackBoxAudit = auditCases(DEFAULT_AUDIT_CASES);
  const regulatoryPortsOpenCount = governanceScaleLock.gates.filter((g) => g.passed).length;
  const regulatoryPortsTotal = governanceScaleLock.gates.length;
  const activeRootTracePortsCount = ROOT_TRACE_PORTS.filter((p) => p.status !== 'REPEALED').length;
  const repealedHistoricalBreaksCount = ROOT_TRACE_PORTS.filter(
    (p) => p.status === 'REPEALED'
  ).length;

  const { censorshipReview } = governanceScaleLock;
  const failedChecks: string[] = [];

  governanceScaleLock.gates.forEach((g) => {
    if (!g.passed) {
      failedChecks.push(`${g.code} (${g.title}): ${g.metricValue}`);
    }
  });
  if (censorshipReview.entropyFlow.blockedByPreFilter || censorshipReview.entropyFlow.hOutNats <= 0) {
    failedChecks.push('Förhandsfilter blockerar informationsflöde (H_ut = 0)');
  }
  if (censorshipReview.rf1114Activated) {
    failedChecks.push('RF 11:14 aktiverad (grundlagsstridig norm)');
  }
  if (censorshipReview.feuLimitsTriggered) {
    failedChecks.push('FEU Art. 4.1–4.2 gränsflagga aktiv');
  }
  if (!holdWriteMasterSeal) {
    failedChecks.push('Quadralith Master Seal ej låst (HOLD_WRITE aktiv)');
  }
  if (shadowIndexIOff > 0.15) {
    failedChecks.push(`Skuggindex I_off förhöjt (${shadowIndexIOff.toFixed(3)})`);
  }
  if (blackBoxAudit.failedMatrixChecks > 0) {
    failedChecks.push(
      `Konstitutionell testmatris avvek i ${blackBoxAudit.failedMatrixChecks}/${blackBoxAudit.total} fall`
    );
  }

  const allPortsOpenForTransparency =
    governanceScaleLock.allGatesPassed &&
    !censorshipReview.entropyFlow.blockedByPreFilter &&
    censorshipReview.entropyFlow.hOutNats > 0 &&
    !censorshipReview.rf1114Activated &&
    !censorshipReview.feuLimitsTriggered &&
    shadowIndexIOff <= 0.15;

  const fullyCompliant =
    allPortsOpenForTransparency &&
    holdWriteMasterSeal &&
    blackBoxAudit.failedMatrixChecks === 0;

  return {
    auditedAt: new Date().toISOString(),
    schemaVersion: 'TF1766-COMPAT-v3.0',
    fullyCompliant,
    allPortsOpenForTransparency,
    regulatoryPortsOpenCount,
    regulatoryPortsTotal,
    activeRootTracePortsCount,
    repealedHistoricalBreaksCount,
    scaleLockScore: governanceScaleLock.totalScaleLockScore,
    scaleLockMax: 10,
    waveLock1to1: governanceScaleLock.waveLock1to1,
    harmonic1to8: governanceScaleLock.harmonic1to8,
    hOutNats: censorshipReview.entropyFlow.hOutNats,
    hInNats: censorshipReview.entropyFlow.hInNats,
    rf1114Activated: censorshipReview.rf1114Activated,
    rf106LimitReached: censorshipReview.rf106LimitReached,
    feuLimitsTriggered: censorshipReview.feuLimitsTriggered,
    holdWriteMasterSeal,
    shadowIndexIOff,
    blackBoxAudit,
    verdictLabel: fullyCompliant
      ? 'FULLSTÄNDIG TF1766-KOMPATIBILITET · SAMTLIGA PORTAR ÖPPNA FÖR INSYN'
      : allPortsOpenForTransparency
        ? 'PORTAR ÖPPNA · KRÄVER INVARIANTLÅSNING'
        : 'PORTBEGRÄNSNING / KONSTITUTIONELL AVVIKELSE UPPTÄCKT',
    failedChecks,
  };
}

