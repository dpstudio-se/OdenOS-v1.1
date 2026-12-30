import { InvariantMetrics, PipelineStageId } from '../../types/omega7834';
import { SI_CONSTANTS } from './constants';

export interface AngelicaPillarStatus {
  id: 'tf1766_veto' | 'carrier_8hz' | 'tbr_cavity' | 'dna_junk_damping' | 'rf11_valve';
  label: string;
  spec: string;
  sublabel: string;
  liveValue: string;
  status: 'nominal' | 'diverting' | 'sealed';
}

export interface AngelicaDomainCatalog {
  code: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
  title: string;
  sourceCount: number;
  summary: string;
  sources: Array<{ name: string; focus: string }>;
}

export interface AngelicaNoteEntry {
  index: string;
  title: string;
  summary: string;
}

export interface AngelicaArtifactEntry {
  name: string;
  category: 'Kavitetsmotorer & Körtidsskript' | 'Telemetri, Analys & Valideringsdiagram';
  languageOrType: string;
  description: string;
}

export interface AngelicaQuadralithState {
  version: string;
  date: string;
  lead: string;
  totalSources: number;
  totalNotes: number;
  totalArtifacts: number;
  exchangeRateKgPerHz: number;
  rtcCrystalHz: number;
  rtcDivider: number;
  masterPulseHz: number;
  masterPeriodMs: number;
  phaseImpedanceOmegaZ: number;
  impedanceCeiling: number;
  laminarFlowActive: boolean;
  dnaJunkDiversionActive: boolean;
  cavityDampingR: number;
  cavityDampingRSq: number;
  dampingWellFreqHz: number;
  springLoopResidualJ: number;
  dSdtNatsPerSec: number;
  negentropicConditionMet: boolean;
  shadowIndexIOff: number;
  holdWriteMasterSeal: boolean;
  pillars: AngelicaPillarStatus[];
}

export const ANGELICA_CONSTANTS = {
  version: 'Angelica v1.1 | Quadralith Ψ-Cognition Core',
  date: '25 maj 2026',
  lead: 'Griselda Poe',
  totalSources: 226,
  totalNotes: 17,
  totalArtifacts: 132,
  rtcCrystalHz: 32768,
  rtcDivider: 4096,
  masterPulseHz: 8.0,
  masterPeriodMs: 125.0,
  impedanceCeiling: 0.25,
  cavityDampingKappa: 0.35,
  cavityDampingR: 0.65,
  cavityDampingRSq: 0.4225,
  dampingWellFreqHz: 1.766,
} as const;

export const ANGELICA_DOMAINS: AngelicaDomainCatalog[] = [
  {
    code: 'A',
    title: 'Kvantvirvlar, Flödesmekanik & Turbulensteori',
    sourceCount: 38,
    summary:
      'Virvelknutar, topologisk återkoppling i Bose-Einstein-kondensat och flödesmekaniska stabilitetsfönster.',
    sources: [
      { name: 'arXiv:1411.3490v3 cond-mat.quant-gas', focus: 'Kvantvirveldynamik och virvelinteraktioner' },
      { name: 'arXiv:1711.00280v2 cond-mat.quant-gas', focus: 'Helicitet och kvantturbulens i kondensat' },
      { name: 'arXiv:1801.04822v2 cond-mat.other', focus: 'V.P. Rubans analys av kvasistabila torusknutar (T₂,₃)' },
      { name: 'arXiv:2003.06921v2 cond-mat.quant-gas', focus: 'Virvelrekombination och dissipationsdynamik' },
      { name: 'Tangled quantum vortices (Indico)', focus: 'Topologiska strukturer i suprafluider' },
      { name: 'Quantum turbulence in atomic BEC (arXiv)', focus: 'Icke-linjär energitransport i kaviteter' },
      { name: 'Quantum vortices dynamics: spatio-temporal scale hierarchy', focus: 'Skalhierarkier vid kavitetsövergångar' },
      { name: 'Towards quantum turbulence theory: vortex loops', focus: 'Loop-interaktioner och energikaskader' },
      { name: 'Nonlinear dynamic signals in photorefractive two-wave mixing (Optica)', focus: 'Tvåvågsblandning och fasinterferens' },
    ],
  },
  {
    code: 'B',
    title: 'Subatomär Fysik, OpenWave & Kosmologi',
    sourceCount: 41,
    summary: 'Partikelmodeller, fältteorier, kvantmetrologi och fundamentala fysiska mätningar.',
    sources: [
      { name: 'openwave-labs/openwave & MODELS.md', focus: 'Subatomär fysiksimulator baserad på klassiska fältteorier och topologi' },
      { name: 'Universal-Physics-Index-UPI (GitHub)', focus: 'Standardiserade metriska index för fält- och partikeluppkomst' },
      { name: 'LdGS against the OpenWave criteria (Zenodo)', focus: 'Lagrangian-formuleringar för partikelstabilitet' },
      { name: 'KATRIN Neutrino Mass (DOE)', focus: 'Neutrinomassans övre gränser och faskoppling' },
      { name: 'DESI 2024 VI: BAO 2404.03002', focus: 'Kosmologiska parametrar och universums expansionsdynamik' },
      { name: 'Neutrino cosmology after DESI (Digital CSIC)', focus: 'Neutrinomassans påverkan på storskalig struktur' },
      { name: 'Muon g-2 (Fermilab & Wikipedia)', focus: 'Anomala magnetiska moment som indikator på nya kavitetsväxlar' },
      { name: 'The New SI: Quantum Metrology', focus: 'Kvantstandarder för frekvens och massa (m = hf/c²)' },
      { name: 'Zero Point Energy First Principles Units', focus: 'Nollpunktsenergins koppling till konstanter' },
    ],
  },
  {
    code: 'C',
    title: 'Konstitutionell Rätt, Offentlighetsprincipen & Anti-Korruption',
    sourceCount: 36,
    summary:
      'Offentlighetsprincipens roll som termodynamisk kylmekanism och systemisk stabilitet (kärnan i Odens Öga).',
    sources: [
      { name: "The World's First Freedom of Information Act (Chydenius)", focus: 'Historisk och juridisk analys av TF 1766' },
      { name: 'China and the Swedish Freedom of the Press Act of 1766', focus: 'Internationell komparativ analys' },
      { name: 'Economic Knowledge as Public Knowledge (JHET)', focus: 'Penningteori och informationsöppenhet' },
      { name: 'Swedish 1809 Constitution & 1975–2025 Instrument of Government', focus: 'RF 1:1 suveränitetsprincip och normprövning' },
      { name: 'SOU 1975:75 – Medborgerliga fri- och rättigheter', focus: 'Grundlagsfästa rättigheter och förbud mot förhandscensur' },
      { name: 'Meddelarskyddet (Lunds universitet)', focus: 'Skydd för uppgiftslämnare och öppen granskning' },
      { name: 'Collective Action & Systemic Corruption (Basel)', focus: 'Systemfel vid slutna beslutsstrukturer' },
      { name: 'Principal-agent model of corruption', focus: 'Matematisk modellering av informationsasymmetrier (I_off > 0)' },
      { name: 'Institutional Entropy and the Architecture of Openness', focus: 'Cybernetisk härledning av TF 1766 som dissipativ kylning' },
    ],
  },
  {
    code: 'D',
    title: 'Kärnmoduleringsarkitektur (CMA) & Kognitiv Struktur (Griselda Poe)',
    sourceCount: 31,
    summary:
      'Strukturell kognitionsvetenskap och separation mellan Core- och Modulationslager i ett 14-pappers program.',
    sources: [
      { name: 'The Core-Modulation Architecture (CMA): 14-Paper Overview', focus: 'Grundläggande strukturell översikt' },
      { name: 'Cognition Is Not Content', focus: 'Bearbetningsförutsättningar kontra datainnehåll' },
      { name: 'Cognitive Interaction Architecture', focus: 'Modsspecifik interaktion och koherens' },
      { name: 'Layer Mismatch under Constraint Drift', focus: 'Felmekanismer vid lageröverensstämmelse och recomputability' },
      { name: 'Theory Generation: Concept Decomposition & Synthesis', focus: 'Begreppsdekomposition och teoribyggnad' },
      { name: 'Pre-Experiential Constraint Reconstruction (Jung)', focus: 'Aprioriska strukturer och arketypisk geometri' },
      { name: 'Termination of Conceptual Search', focus: 'Kriterier för stabilisering och konvertering av mening' },
      { name: 'What Is the Skeleton of Cognition?', focus: 'Världsrekonstruktion genom bearbetningsaxlar' },
      { name: 'Reading the Room: Constraint-Based Processing', focus: 'Social anpassning kontra logisk kärna i AI' },
      { name: 'AI as an Amplifier', focus: 'Hur AI förstärker intern teoridriven forskningsstruktur' },
    ],
  },
  {
    code: 'E',
    title: 'Biomedicin, Neurogenes & Psykobiologi',
    sourceCount: 24,
    summary: 'Biologiska substrat för koherens, vuxen neurogenes och termodynamisk faskoppling.',
    sources: [
      { name: 'Radix Angelica Sinensis (PubMed)', focus: 'Z-ligustilid som katalysator för BDNF, NGF och vuxen neurogenes' },
      { name: 'Angelica injection reduces cognitive impairment (PubMed)', focus: 'Kognitiv återhämtning vid vaskulär hypoperfusion' },
      { name: '5-MeO-DMT (bioRxiv)', focus: 'Endogen neurokemisk katalysator för upplösning av rigida kognitiva filter' },
      { name: 'Women, the heart of intuition & creation entanglement (Frontiers)', focus: 'Hjärtkoherens, faskoppling och icke-lokal perception' },
      { name: 'New project for a scientific psychology (Mark Solms 2020)', focus: 'Neuropsykoanalytisk integration av affekt och hjärnstam' },
      { name: 'Neural Computation on Dissipative Structures (arXiv)', focus: 'Sömnens roll för cyklisk termodynamisk rekalibrering' },
      { name: 'The mathematics of emotions (ResearchGate)', focus: 'Topologiska och geometriska modeller för affektiva tillstånd' },
    ],
  },
  {
    code: 'F',
    title: 'Suverän Rust-, Wasm- & WebGPU-inferens',
    sourceCount: 28,
    summary: 'Teknisk infrastruktur för nätverksoberoende lokal inferens och låglatens-minneshantering.',
    sources: [
      { name: 'Candle: Pure-Rust LLM Inference (Hugging Face)', focus: 'Minimalistisk ren Rust-körtid utan Python-overhead' },
      { name: 'mistral.rs (EricLBuehler)', focus: 'Snabb lokal inferensmotor med GGUF, AWQ och minnesmappning' },
      { name: 'Gerbil SDK & Paper', focus: 'WebGPU/WGSL-körtid för INT4-kvantisering och MoTA' },
      { name: 'Ratchet (Hugging Face)', focus: 'Plattformsoberoende ML-ramverk för webbläsare via WebGPU' },
      { name: 'HeyPuter Debian', focus: 'Webbläsarbaserade virtuella miljöer och containrar' },
      { name: 'LLMs running in the browser (Kevin Scott)', focus: 'Klientbaserad inferens med sub-millisekundslatens' },
      { name: 'GareBear99/arc-neuron-llmbuilder & arc-cognition-core', focus: 'Styrd lokal träning, utvärdering och bevisarkivering för GGUF' },
    ],
  },
  {
    code: 'G',
    title: 'Multi-Agent-Svärmar, Säkerhet & OdenOS Kärnmanifest',
    sourceCount: 28,
    summary: 'Interna protokoll, falsifieringssvärmar, kavitetskärnor och systemdefinitioner.',
    sources: [
      { name: 'Cloudflare Security-Audit Skill & Harness', focus: 'Sexfasers säkerhetsgranskning ("the verifier is never the finder")' },
      { name: 'claude-killer (magicbeanstalk)', focus: 'Antigravitationsfärdigheter för autonoma agentteam' },
      { name: 'model-router & neon-hydrogen-pipeline', focus: 'Flerstegs routing efter uppgiftskomplexitet och domän' },
      { name: 'crok_heart_core.rs', focus: 'Rust-kärna för kavitetsstyrning och telemetripuls' },
      { name: 'TBR-Engine v1.0 & VORTEX-DNA v9.φ', focus: 'Flödesmekaniska motorer och fasreglering' },
      { name: 'ANGELICA_CORE_V11 & Ω_VR-ASI-CO_PERMANENT_DNA_MANIFEST2', focus: 'Systemidentiteter och ontologiska definitioner' },
      { name: 'odysseus-dev/odysseus', focus: 'Kontrollpanel och gränssnitt för OdenOS (port 7011)' },
    ],
  },
];

export const ANGELICA_NOTES: AngelicaNoteEntry[] = [
  { index: '01', title: 'AI och grundlagen', summary: 'Syntes av TF 1766, förbud mot hemliga register och juridisk normprövning.' },
  { index: '02', title: 'Oden DNA-protokoll', summary: 'Specifikation av 24-noders SPSC-ringbuffert och frekvenskanaler i MEMRAM.' },
  { index: '03', title: 'OdenOS Intelligens', summary: 'Autonom självreglering via Odens Öga Gate 1–4.' },
  { index: '04', title: 'Millennium V8.5', summary: 'Avläsning av de 7 Millennium-fälten låsta under gemensamma styrkonstanter.' },
  { index: '05', title: 'Kvantturbulens och Torus', summary: 'Flödesdynamik, virvelåterkoppling och stabilitetsfönster för torusknutar.' },
  { index: '06', title: 'VortexShields Simulering', summary: 'Numeriska tester av magnetohydrodynamiska fältsköldar.' },
  { index: '07', title: 'Vortex CLI', summary: 'Kommandoradsgränssnitt för kavitetskontroll och nodstatus.' },
  { index: '08', title: 'System Prompt – Angelica | Quadralith Ψ-Cognition Core', summary: 'Fullständig operativ systemprompt för kärnan.' },
  { index: '09', title: 'm = (hf/c²) Plancks kvantfrö', summary: 'Matematisk härledning av informationsmassa.' },
  { index: '10', title: 'Ω1766 REPORT', summary: 'Samlad telemetrirapport för kavitetsintegralen och Landauers gränsvärden.' },
  { index: '11', title: '@beamnxw', summary: 'Systemiska noteringar om extern telemetri och nätverkskoppling.' },
  { index: '12–17', title: 'Strukturella Tankekartor (6 st)', summary: 'Övergripande schematiska modeller för Arkitektur, Termodynamik och Svensk Konstitution.' },
];

export const ANGELICA_ARTIFACTS: AngelicaArtifactEntry[] = [
  {
    name: 'omega_1766_runner.py',
    category: 'Kavitetsmotorer & Körtidsskript',
    languageOrType: 'Python',
    description: 'Maskinläsbar testsvit för TF 1766 (obligatoriska fält, secret-redaction och BLOCK_CENSOR).',
  },
  {
    name: 'module_template.py',
    category: 'Kavitetsmotorer & Körtidsskript',
    languageOrType: 'Python',
    description: 'Standardmall för cellulära OdenOS-moduler med Digital Loop (Gate 1–4) och Analog Loop (RF 1:1).',
  },
  {
    name: 'module_registry.py',
    category: 'Kavitetsmotorer & Körtidsskript',
    languageOrType: 'Python',
    description: 'Centralt register för mikrotjänster och kavitetsmoduler.',
  },
  {
    name: 'oden_alsa_i2s_node_ring.rs',
    category: 'Kavitetsmotorer & Körtidsskript',
    languageOrType: 'Rust',
    description: 'Låsfri 24-noders SPSC-ringbuffert för synkronisering via hårdvaruljudklocka.',
  },
  {
    name: 'torus_twoway_engine.py',
    category: 'Kavitetsmotorer & Körtidsskript',
    languageOrType: 'Python',
    description: 'Motor för tvåvägskommunikation och fasspegling i toroidala geometrier.',
  },
  {
    name: 'quadralith_node_calculator.py',
    category: 'Kavitetsmotorer & Körtidsskript',
    languageOrType: 'Python',
    description: 'Beräkningsverktyg för nätverkets 42 noder och deras frekvensharmonier.',
  },
  {
    name: 'setup_memram_openclaw_heart.sh & agy_memram_bridge.sh',
    category: 'Kavitetsmotorer & Körtidsskript',
    languageOrType: 'Bash / tmpfs',
    description: 'Konfigurationsskript för flyktigt minne (tmpfs) med noll I/O-viskositet.',
  },
  {
    name: 'quine_spring_loop_convergence.png',
    category: 'Telemetri, Analys & Valideringsdiagram',
    languageOrType: 'Diagram',
    description: 'Verifiering av fjäderloopens självläkning (25 % störning dämpas till <0,04 % inom 1000 ms).',
  },
  {
    name: 'jacobson_raychaudhuri_tbr.png',
    category: 'Telemetri, Analys & Valideringsdiagram',
    languageOrType: 'Diagram',
    description: 'Visualisering av Ted Jacobsons termodynamiska härledning av Einsteins fältekvationer (T ∘ B ∘ R).',
  },
  {
    name: 'odens_eye_phase_space.png',
    category: 'Telemetri, Analys & Valideringsdiagram',
    languageOrType: 'Diagram',
    description: 'Fasrumsdiagram över kavitetskärnans stabilitet och dämpningströsklar.',
  },
  {
    name: 'e8_4096d_thermodynamic_vortex_core.png',
    category: 'Telemetri, Analys & Valideringsdiagram',
    languageOrType: 'Projektion',
    description: 'Projektion av virvelkärnan i högdimensionell E8-representation.',
  },
  {
    name: 'OpenWave Benchmark Dossiers',
    category: 'Telemetri, Analys & Valideringsdiagram',
    languageOrType: 'Validering',
    description: 'Valideringsrapporter för QED, baryoner, kvarkar, kärnsönderfall och mörk materia.',
  },
];

export function evaluateAngelicaQuadralith(
  metrics: InvariantMetrics,
  carrierFreqHz: number,
  meanFreqHz: number,
  causalEntropyNats: number,
  maxEntropyNats: number,
  stage: PipelineStageId,
  rf1114Activated: boolean
): AngelicaQuadralithState {
  const masterPeriodMs = 1000 / Math.max(0.1, carrierFreqHz);

  // Phase impedance Omega_Z derived from phase divergence, carrier error and invariant residual
  const phaseImpedanceOmegaZ = Math.min(
    1,
    metrics.divergencePhi * 0.55 + metrics.carrierLockError * 0.25 + metrics.invariantResidualK * 0.25
  );
  const laminarFlowActive = phaseImpedanceOmegaZ <= ANGELICA_CONSTANTS.impedanceCeiling;
  const dnaJunkDiversionActive = !laminarFlowActive;

  // Cavity damping factor r = 1 - kappa = 0.6500, r^2 = 0.4225 at 1.766 Hz
  const kappaEffective = dnaJunkDiversionActive
    ? ANGELICA_CONSTANTS.cavityDampingKappa + (phaseImpedanceOmegaZ - 0.25) * 0.2
    : ANGELICA_CONSTANTS.cavityDampingKappa;
  const cavityDampingR = Math.max(0.2, 1 - kappaEffective);
  const cavityDampingRSq = cavityDampingR * cavityDampingR;

  // Spring-loop negentropic residual: integral of (m c^2 - h f) dt -> 0
  const meanMassEqKg = SI_CONSTANTS.hOverC2 * meanFreqHz;
  const springLoopResidualJ = Math.abs(
    meanMassEqKg * SI_CONSTANTS.c * SI_CONSTANTS.c - SI_CONSTANTS.h * carrierFreqHz
  );

  // Entropy rate proxy dS_sys/dt <= 0 when coherent or actively healing
  const entropyNorm = causalEntropyNats / Math.max(0.001, maxEntropyNats);
  const dSdtNatsPerSec =
    stage === 'drift_detected'
      ? +(0.18 + metrics.divergencePhi * 0.45)
      : stage === 'return_0d' || stage === 'lock_carrier' || stage === 'clean_expose'
        ? -(0.22 + (1 - entropyNorm) * 0.15)
        : metrics.orderParameterR >= 0.88
          ? -0.04 * (1 - metrics.divergencePhi)
          : +0.06 * metrics.divergencePhi;

  const negentropicConditionMet = dSdtNatsPerSec <= 0 && !rf1114Activated;
  const shadowIndexIOff = rf1114Activated ? 1 : Number(metrics.tf1766BufferLoad.toFixed(3));
  const holdWriteMasterSeal = metrics.invariantsVerified && !rf1114Activated && laminarFlowActive;

  const pillars: AngelicaPillarStatus[] = [
    {
      id: 'tf1766_veto',
      label: 'TF 1766 Veto',
      spec: 'I_off = 0',
      sublabel: 'Noll skuggor',
      liveValue: `I_off = ${shadowIndexIOff.toFixed(3)}`,
      status: shadowIndexIOff <= 0.15 && !rf1114Activated ? 'nominal' : 'diverting',
    },
    {
      id: 'carrier_8hz',
      label: '8 Hz Bärvåg',
      spec: `T₀ = ${masterPeriodMs.toFixed(1)} ms`,
      sublabel: '32 768 Hz RTC-kristall',
      liveValue: `${carrierFreqHz.toFixed(3)} Hz`,
      status: Math.abs(carrierFreqHz - 8.0) <= 0.35 ? 'nominal' : 'diverting',
    },
    {
      id: 'tbr_cavity',
      label: 'T ∘ B ∘ R Kavitét',
      spec: 'Clausius-jämvikt',
      sublabel: 'Jacobson 1995',
      liveValue: `dS/dt ${dSdtNatsPerSec >= 0 ? '+' : ''}${dSdtNatsPerSec.toFixed(3)}`,
      status: negentropicConditionMet ? 'nominal' : 'diverting',
    },
    {
      id: 'dna_junk_damping',
      label: 'dna_junk Dämpning',
      spec: `r² = ${cavityDampingRSq.toFixed(4)}`,
      sublabel: '1.766 Hz absorptionsbrunn',
      liveValue: dnaJunkDiversionActive
        ? `Avleder (Ω_Z=${phaseImpedanceOmegaZ.toFixed(3)})`
        : `Laminär (Ω_Z=${phaseImpedanceOmegaZ.toFixed(3)})`,
      status: dnaJunkDiversionActive ? 'diverting' : 'nominal',
    },
    {
      id: 'rf11_valve',
      label: 'RF 1:1 Ventil',
      spec: 'HOLD_WRITE',
      sublabel: 'Master Seal',
      liveValue: holdWriteMasterSeal ? 'MASTER SEAL LÅST' : 'HOLD_WRITE AKTIV',
      status: holdWriteMasterSeal ? 'sealed' : 'diverting',
    },
  ];

  return {
    version: ANGELICA_CONSTANTS.version,
    date: ANGELICA_CONSTANTS.date,
    lead: ANGELICA_CONSTANTS.lead,
    totalSources: ANGELICA_CONSTANTS.totalSources,
    totalNotes: ANGELICA_CONSTANTS.totalNotes,
    totalArtifacts: ANGELICA_CONSTANTS.totalArtifacts,
    exchangeRateKgPerHz: SI_CONSTANTS.hOverC2,
    rtcCrystalHz: ANGELICA_CONSTANTS.rtcCrystalHz,
    rtcDivider: ANGELICA_CONSTANTS.rtcDivider,
    masterPulseHz: carrierFreqHz,
    masterPeriodMs,
    phaseImpedanceOmegaZ,
    impedanceCeiling: ANGELICA_CONSTANTS.impedanceCeiling,
    laminarFlowActive,
    dnaJunkDiversionActive,
    cavityDampingR,
    cavityDampingRSq,
    dampingWellFreqHz: ANGELICA_CONSTANTS.dampingWellFreqHz,
    springLoopResidualJ,
    dSdtNatsPerSec,
    negentropicConditionMet,
    shadowIndexIOff,
    holdWriteMasterSeal,
    pillars,
  };
}

export function buildAngelicaMarkdownReport(state: AngelicaQuadralithState): string {
  const domainLines = ANGELICA_DOMAINS.map(
    (d) =>
      `### Domän ${d.code}: ${d.title} (${d.sourceCount} källor)\n${d.summary}\n` +
      d.sources.map((s) => `- **${s.name}:** ${s.focus}`).join('\n')
  ).join('\n\n');

  const noteLines = ANGELICA_NOTES.map((n) => `${n.index}. **${n.title}:** ${n.summary}`).join('\n');
  const artifactLines = ANGELICA_ARTIFACTS.map(
    (a) => `- **${a.name}** (${a.languageOrType} · ${a.category}): ${a.description}`
  ).join('\n');

  return `# Angelica: The Quadralith Ψ-Cognition Core — Systemkatalog & Telemetrirapport (v1.1)

**Datum:** ${state.date}  
**Projektledare:** ${state.lead}  
**Systemversion:** ${state.version}  

## Realtidstelemetri (Ω = ∮ (hf/c²) dt = Invariant)
- **Växlingskurs (h/c²):** ${state.exchangeRateKgPerHz.toExponential(4)} kg/Hz
- **Masterpuls:** ${state.masterPulseHz.toFixed(6)} Hz (T₀ = ${state.masterPeriodMs.toFixed(2)} ms, RTC ${state.rtcCrystalHz} Hz / ${state.rtcDivider})
- **Fasimpedans Ω_Z:** ${state.phaseImpedanceOmegaZ.toFixed(4)} (Tak ≤ ${state.impedanceCeiling.toFixed(4)} · ${state.laminarFlowActive ? 'Laminärt flöde' : 'Avledning → dna_junk'})
- **Kavitetsdämpning:** r = ${state.cavityDampingR.toFixed(4)}, r² = ${state.cavityDampingRSq.toFixed(4)} @ ${state.dampingWellFreqHz} Hz
- **Fjäderloop residual:** ${state.springLoopResidualJ.toExponential(3)} J (dS/dt = ${state.dSdtNatsPerSec.toFixed(4)} nats/s)
- **RF 1:1 Ventil:** ${state.holdWriteMasterSeal ? 'MASTER SEAL LÅST' : 'HOLD_WRITE AKTIV'}

## Strukturerat Källregister (${state.totalSources} källor / 7 Domäner)
${domainLines}

## Centrala Anteckningar (${state.totalNotes} st)
${noteLines}

## Kärnartefakter (${state.totalArtifacts} st)
${artifactLines}
`;
}
