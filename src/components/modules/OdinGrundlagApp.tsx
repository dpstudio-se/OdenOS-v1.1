import React, { useMemo, useState } from 'react';
import {
  Download,
  FileText,
  FolderPlus,
  Image as ImageIcon,
  RotateCcw,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  HISTORICAL_TIMELINE_1766_1772,
  simulateContinuousControlLoop,
  TF1766_RF1772_POSTER_URL,
} from '../../engine/modules/livingZeroControlModule';
import {
  ActorType,
  auditCases,
  buildConstitutionalJsonReport,
  buildConstitutionalMarkdownReport,
  classifyPublicDocument,
  CONSTITUTIONAL_HIERARCHY,
  ConstitutionalIssueType,
  ConstitutionalTag,
  COVERAGE_GAPS,
  DEFAULT_AUDIT_CASES,
  DocumentClassificationInput,
  evaluateOslGate,
  MediaChannelType,
  OslGateInput,
  PARAGRAPH_PORTS,
  ROOT_TRACE_PORTS,
  ROOT_TRACE_TIMELINE,
  RootTraceStatus,
  routeConstitutionalFlow,
  ROUTER_PRESETS,
  RouterCaseInput,
  SecrecyRequirementType,
  TF_CHAPTER_NODES,
  TriState,
  YGL_CHAPTER_NODES,
} from '../../engine/modules/constitutionalFlowModule';

type GrundlagSubTab = 'router' | 'root_trace' | 'document' | 'map' | 'audit';

interface OdinGrundlagAppProps {
  onSaveToVfs?: (path: string, content: string, description?: string) => void;
}

const SUB_TABS: Array<{ id: GrundlagSubTab; label: string }> = [
  { id: 'router', label: 'Flöde & Router' },
  { id: 'root_trace', label: 'Root-Trace 1766/1772' },
  { id: 'document', label: 'Handling & OSL' },
  { id: 'map', label: 'TF 1–14 & YGL 1–11' },
  { id: 'audit', label: 'Audit & Luckor' },
];

const ACTOR_LABELS: Array<{ value: ActorType; label: string }> = [
  { value: 'authority', label: 'Förvaltningsmyndighet' },
  { value: 'court', label: 'Domstol' },
  { value: 'government_minister', label: 'Regeringen / Statsråd' },
  { value: 'parliament', label: 'Riksdagen' },
  { value: 'municipal_company', label: 'Kommunalt bolag (OSL 2:3)' },
  { value: 'media_publisher', label: 'Redaktion / Utgivare' },
  { value: 'private_individual', label: 'Privat aktör / Enskild' },
];

const ISSUE_LABELS: Array<{ value: ConstitutionalIssueType; label: string }> = [
  { value: 'document_refusal', label: 'Avslag på allmän handling (TF 2 kap.)' },
  { value: 'pre_block_censorship', label: 'Förhandsgranskning / Hinder (TF 1:8 / YGL 1:11)' },
  { value: 'source_investigation', label: 'Efterforskning / Repressalie (TF 3:5–6)' },
  { value: 'tf_ygl_offense', label: 'Tryck- eller yttrandefrihetsbrott (TF 7 kap.)' },
  { value: 'norm_conflict', label: 'Normkonflikt mot grundlag (RF 11:14 / 12:10)' },
  { value: 'administrative_error', label: 'Myndighetsfel / Handläggning (RF 1:9)' },
  { value: 'ministerial_conduct', label: 'Statsråds tjänsteutövning (RF 13:1–3)' },
];

const MEDIUM_LABELS: Array<{ value: MediaChannelType; label: string }> = [
  { value: 'public_record', label: 'Allmän handling (TF 2 kap.)' },
  { value: 'print_tf', label: 'Tryckt skrift (TF)' },
  { value: 'broadcast_database_ygl', label: 'Radio / TV / Databas med skydd (YGL 1:4)' },
  { value: 'non_covered_digital', label: 'Digital publikation utan YGL-skydd' },
];

const TAG_FILTERS: Array<'ALL' | ConstitutionalTag> = [
  'ALL',
  'SOURCE',
  'INPUT',
  'ACCESS',
  'BOUNDARY',
  'EXCEPTION',
  'IDENTITY',
  'RESPONSIBILITY',
  'REVIEW',
  'SANCTION',
  'FEEDBACK',
];

function triggerDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function statusToneForTrace(status: RootTraceStatus): string {
  switch (status) {
    case 'INHERITED':
      return 'text-emerald-400';
    case 'MODIFIED':
      return 'text-cyan-300';
    case 'ADDED':
      return 'text-amber-300';
    case 'REPEALED':
      return 'text-rose-400';
  }
}

function statusGlyphForTrace(status: RootTraceStatus): string {
  switch (status) {
    case 'INHERITED':
      return '●';
    case 'MODIFIED':
      return '◆';
    case 'ADDED':
      return '▲';
    case 'REPEALED':
      return '✖';
  }
}

export const OdinGrundlagApp: React.FC<OdinGrundlagAppProps> = ({ onSaveToVfs }) => {
  const [subTab, setSubTab] = useState<GrundlagSubTab>('router');

  // Loop E: Kompetensrouter state
  const [routerInput, setRouterInput] = useState<RouterCaseInput>(ROUTER_PRESETS[0].input);
  const [selectedPresetId, setSelectedPresetId] = useState<string>(ROUTER_PRESETS[0].id);

  // Loop A: Root-Trace filter & TF 1766 / RF 1772 historical feedback model
  const [traceFilter, setTraceFilter] = useState<'ALL' | RootTraceStatus>('ALL');
  const [histRegime, setHistRegime] = useState<'tf1766' | 'rf1772'>('tf1766');
  const [histDisturbance, setHistDisturbance] = useState<number>(0.25);
  const [showHistPoster, setShowHistPoster] = useState<boolean>(true);
  const [histPosterZoom, setHistPosterZoom] = useState<boolean>(false);

  const histSimTf1766 = useMemo(
    () =>
      simulateContinuousControlLoop({
        tauSec: 3.0,
        gainK: 6.0,
        integralKi: 1.2,
        disturbanceAmp: histDisturbance,
        disturbanceTimeSec: 8,
        referenceType: 'step',
      }),
    [histDisturbance]
  );

  const histSimRf1772 = useMemo(
    () =>
      simulateContinuousControlLoop({
        tauSec: 5.5,
        gainK: 0.25,
        integralKi: 0,
        disturbanceAmp: histDisturbance,
        disturbanceTimeSec: 8,
        referenceType: 'step',
      }),
    [histDisturbance]
  );

  // Loop D: Document + OSL gate state
  const [docInput, setDocInput] = useState<DocumentClassificationInput>({
    isDocumentTf23: 'yes',
    heldByAuthorityOrEquivalent: 'yes',
    isMunicipalCompanyOrAnnex: false,
    receivedOrDrawnUp: 'received',
    isExcludedDraftOrMemo: 'no',
    archivedForFutureUse: 'no',
  });
  const [oslInput, setOslInput] = useState<Omit<OslGateInput, 'documentStatus'>>({
    hasTf22CategoryAndOslProvision: 'yes',
    secrecyType: 'straight',
    harmExpected: 'yes',
    secrecyBreakerApplies: false,
    maskingPossible: true,
    reservationResolvesHarm: false,
  });

  // TF 1-14 & YGL 1-11 Map state
  const [mapMode, setMapMode] = useState<'TF' | 'YGL' | 'PORTS'>('TF');
  const [mapTagFilter, setMapTagFilter] = useState<'ALL' | ConstitutionalTag>('ALL');
  const [mapQuery, setMapQuery] = useState<string>('');

  // Audit & Export feedback
  const [auditCasesState, setAuditCasesState] = useState(DEFAULT_AUDIT_CASES);
  const [vfsFeedback, setVfsFeedback] = useState<string>('');

  const routerResult = useMemo(() => routeConstitutionalFlow(routerInput), [routerInput]);
  const docResult = useMemo(() => classifyPublicDocument(docInput), [docInput]);
  const oslResult = useMemo(
    () =>
      evaluateOslGate({
        ...oslInput,
        documentStatus: docResult.status,
      }),
    [oslInput, docResult.status]
  );
  const auditSummary = useMemo(() => auditCases(auditCasesState), [auditCasesState]);

  const filteredTracePorts = useMemo(
    () =>
      traceFilter === 'ALL'
        ? ROOT_TRACE_PORTS
        : ROOT_TRACE_PORTS.filter((p) => p.status === traceFilter),
    [traceFilter]
  );

  const filteredTimeline = useMemo(
    () =>
      traceFilter === 'ALL'
        ? ROOT_TRACE_TIMELINE
        : ROOT_TRACE_TIMELINE.filter((m) => m.status === traceFilter),
    [traceFilter]
  );

  const filteredChapters = useMemo(() => {
    const source = mapMode === 'TF' ? TF_CHAPTER_NODES : YGL_CHAPTER_NODES;
    const q = mapQuery.trim().toLowerCase();
    return source.filter((node) => {
      const tagOk =
        mapTagFilter === 'ALL' ||
        node.primaryTag === mapTagFilter ||
        node.secondaryTags.includes(mapTagFilter);
      if (!tagOk) return false;
      if (!q) return true;
      return (
        node.title.toLowerCase().includes(q) ||
        node.keyRefs.toLowerCase().includes(q) ||
        node.flowRole.toLowerCase().includes(q) ||
        String(node.chapter).includes(q)
      );
    });
  }, [mapMode, mapTagFilter, mapQuery]);

  const filteredParagraphPorts = useMemo(() => {
    const q = mapQuery.trim().toLowerCase();
    return PARAGRAPH_PORTS.filter((p) => {
      if (mapTagFilter !== 'ALL' && p.tag !== mapTagFilter) return false;
      if (!q) return true;
      return (
        p.port.toLowerCase().includes(q) ||
        p.ref.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q) ||
        p.loop.toLowerCase().includes(q)
      );
    });
  }, [mapTagFilter, mapQuery]);

  const handleApplyPreset = (presetId: string) => {
    const found = ROUTER_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setSelectedPresetId(presetId);
    setRouterInput(found.input);
  };

  const handleExportJson = () => {
    const json = buildConstitutionalJsonReport(
      routerInput,
      routerResult,
      docInput,
      docResult,
      { ...oslInput, documentStatus: docResult.status },
      oslResult,
      auditSummary
    );
    triggerDownload('odenos_grundlag_flow.json', json, 'application/json;charset=utf-8');
  };

  const handleExportMarkdown = () => {
    const md = buildConstitutionalMarkdownReport(
      routerInput,
      routerResult,
      docResult,
      oslResult,
      auditSummary
    );
    triggerDownload('odenos_grundlag_rapport.md', md, 'text/markdown;charset=utf-8');
  };

  const handleSaveVfs = () => {
    if (!onSaveToVfs) return;
    const json = buildConstitutionalJsonReport(
      routerInput,
      routerResult,
      docInput,
      docResult,
      { ...oslInput, documentStatus: docResult.status },
      oslResult,
      auditSummary
    );
    onSaveToVfs(
      '/tf1766/grundlag_flow.json',
      json,
      'Konstitutionell flödesrapport (RF / TF 1766 / YGL / OSL / Testmatris v1.0)'
    );
    setVfsFeedback('Sparad i /tf1766/grundlag_flow.json');
  };

  const renderTriStateButtons = (
    value: TriState,
    onChange: (next: TriState) => void
  ) => (
    <div className="inline-flex items-center bg-[#0B0E14] border border-[#1E2636] rounded p-0.5 text-[11px] font-mono">
      {(
        [
          { id: 'yes', label: 'Ja' },
          { id: 'no', label: 'Nej' },
          { id: 'unknown', label: 'Okänt' },
        ] as Array<{ id: TriState; label: string }>
      ).map((opt) => (
        <button
          key={opt.id}
          type="button"
          onClick={() => onChange(opt.id)}
          className={`px-2 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            value === opt.id
              ? opt.id === 'unknown'
                ? 'bg-amber-500/20 text-amber-300'
                : 'bg-[#1B2434] text-cyan-300'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="flex flex-col h-full gap-2.5 text-slate-200 select-text">
      {/* Top Sub-Navigation + Norm-Hierarchy Summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1E2636] shrink-0">
        <div
          className="flex items-center gap-1 overflow-x-auto bg-[#080B10] border border-[#1E2636] rounded p-0.5"
          role="tablist"
          aria-label="Grundlagssektioner"
        >
          {SUB_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={subTab === tab.id}
              onClick={() => setSubTab(tab.id)}
              className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                subTab === tab.id
                  ? 'bg-[#1B2434] text-cyan-300 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="text-[11px] font-mono text-slate-400 tabular-nums whitespace-nowrap">
          Grundlag först · RF → TF/YGL → OSL ·{' '}
          <span className="text-emerald-400">
            Audit {auditSummary.passedMatrixChecks}/{auditSummary.total}
          </span>
        </div>
      </div>

      {/* Main Scrollable Viewport */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3">
        {/* ================= TAB 1: FLÖDE & ROUTER (LOOP B/C/E) ================= */}
        {subTab === 'router' && (
          <div className="space-y-3">
            {/* Norm Hierarchy Strip */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
              {CONSTITUTIONAL_HIERARCHY.map((tier) => (
                <div
                  key={tier.level}
                  className="bg-[#080B10] border border-[#1E2636] rounded p-2.5 space-y-1"
                >
                  <div className="text-[11px] font-mono font-semibold text-cyan-300">
                    {tier.name}
                  </div>
                  <div className="text-[11px] text-slate-300">{tier.statutes}</div>
                  <p className="text-[11px] text-slate-400 leading-snug">{tier.rule}</p>
                </div>
              ))}
            </div>

            {/* Preset Scenarios */}
            <div className="bg-[#080B10] border border-[#1E2636] rounded p-2.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-slate-300 font-semibold">
                  Testscenarier · Loop E Kompetensrouter R(x)
                </span>
                <span className="text-[10px] font-mono text-slate-500">
                  Välj fall eller justera parametrar nedan
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {ROUTER_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset.id)}
                    className={`px-2.5 py-1 rounded text-[11px] font-mono border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      selectedPresetId === preset.id
                        ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-200'
                        : 'bg-[#111620] border-[#1E2636] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Router Controls + Result Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              {/* Input Controls */}
              <div className="lg:col-span-5 bg-[#080B10] border border-[#1E2636] rounded p-3 space-y-2.5">
                <div className="text-xs font-semibold text-slate-100">
                  Indata för grundlagsprövning
                </div>

                <label className="block space-y-1">
                  <span className="text-[11px] font-mono text-slate-400">Aktör</span>
                  <select
                    value={routerInput.actor}
                    onChange={(e) => {
                      setSelectedPresetId('');
                      setRouterInput((prev) => ({
                        ...prev,
                        actor: e.target.value as ActorType,
                      }));
                    }}
                    className="w-full bg-[#111620] border border-[#1E2636] rounded px-2 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500/60"
                  >
                    {ACTOR_LABELS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-mono text-slate-400">Sakfråga / Hinder</span>
                  <select
                    value={routerInput.issue}
                    onChange={(e) => {
                      setSelectedPresetId('');
                      setRouterInput((prev) => ({
                        ...prev,
                        issue: e.target.value as ConstitutionalIssueType,
                      }));
                    }}
                    className="w-full bg-[#111620] border border-[#1E2636] rounded px-2 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500/60"
                  >
                    {ISSUE_LABELS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-mono text-slate-400">Medium / Kanal</span>
                  <select
                    value={routerInput.medium}
                    onChange={(e) => {
                      setSelectedPresetId('');
                      setRouterInput((prev) => ({
                        ...prev,
                        medium: e.target.value as MediaChannelType,
                      }));
                    }}
                    className="w-full bg-[#111620] border border-[#1E2636] rounded px-2 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500/60"
                  >
                    {MEDIUM_LABELS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </label>

                <div className="pt-1 border-t border-[#1E2636] space-y-1.5 text-[11px]">
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={routerInput.hasFormalAuthorityDecision}
                      onChange={(e) => {
                        setSelectedPresetId('');
                        setRouterInput((prev) => ({
                          ...prev,
                          hasFormalAuthorityDecision: e.target.checked,
                        }));
                      }}
                      className="accent-cyan-400"
                    />
                    <span>Formellt myndighetsbeslut finns (OSL 6:3)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={routerInput.statutoryConflictWithConstitution}
                      onChange={(e) => {
                        setSelectedPresetId('');
                        setRouterInput((prev) => ({
                          ...prev,
                          statutoryConflictWithConstitution: e.target.checked,
                        }));
                      }}
                      className="accent-cyan-400"
                    />
                    <span>Lägre föreskrift strider mot grundlag (RF 11:14 / 12:10)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={routerInput.euLawInvolved}
                      onChange={(e) => {
                        setSelectedPresetId('');
                        setRouterInput((prev) => ({
                          ...prev,
                          euLawInvolved: e.target.checked,
                        }));
                      }}
                      className="accent-cyan-400"
                    />
                    <span>EU-rättslig norm berörd (RF 10:6)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={routerInput.isQualifiedSecrecyBreach}
                      onChange={(e) => {
                        setSelectedPresetId('');
                        setRouterInput((prev) => ({
                          ...prev,
                          isQualifiedSecrecyBreach: e.target.checked,
                        }));
                      }}
                      className="accent-cyan-400"
                    />
                    <span>Kvalificerad tystnadsplikt (TF 7:21–22 / G03)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer text-slate-300">
                    <input
                      type="checkbox"
                      checked={routerInput.isDefamationPrivateClaim}
                      onChange={(e) => {
                        setSelectedPresetId('');
                        setRouterInput((prev) => ({
                          ...prev,
                          isDefamationPrivateClaim: e.target.checked,
                        }));
                      }}
                      className="accent-cyan-400"
                    />
                    <span>Enskilt åtal om förtal/förolämpning (TF 9:6 / G06)</span>
                  </label>
                </div>

                <div className="pt-1 border-t border-[#1E2636] flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-slate-400">
                    Inom preskription (TF 9:3)
                  </span>
                  {renderTriStateButtons(routerInput.withinPrescriptionWindow, (next) => {
                    setSelectedPresetId('');
                    setRouterInput((prev) => ({
                      ...prev,
                      withinPrescriptionWindow: next,
                    }));
                  })}
                </div>
              </div>

              {/* Output Evaluation */}
              <div className="lg:col-span-7 bg-[#080B10] border border-[#1E2636] rounded p-3 space-y-3">
                <div className="flex items-center justify-between gap-2 border-b border-[#1E2636] pb-2">
                  <span className="text-xs font-semibold text-slate-100">
                    Utfall · R(x) Kompetens- & Normprövning
                  </span>
                  <span className="text-[11px] font-mono text-cyan-300 tabular-nums">
                    {routerResult.primaryRoutes.length} aktivt spår ·{' '}
                    {routerResult.excludedRoutes.length} spärr
                  </span>
                </div>

                <div className="space-y-1.5 text-[11px]">
                  <div>
                    <span className="font-mono text-slate-400">Normhierarki: </span>
                    <span className="text-slate-200">{routerResult.normCheck}</span>
                  </div>
                  <div>
                    <span className="font-mono text-slate-400">Medieport: </span>
                    <span className="text-slate-200">{routerResult.mediaScope}</span>
                  </div>
                </div>

                {/* Active Routes */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-mono text-emerald-400 font-semibold">
                    ● Aktiva konstitutionella spår
                  </div>
                  {routerResult.primaryRoutes.length === 0 ? (
                    <div className="text-[11px] text-slate-400">
                      Inga aktiva kontrollorgan utlösta för vald kombination.
                    </div>
                  ) : (
                    <div className="divide-y divide-[#1E2636] border border-[#1E2636] rounded bg-[#0B0E14]">
                      {routerResult.primaryRoutes.map((route, idx) => (
                        <div key={`${route.organ}-${idx}`} className="p-2.5 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                            <span className="font-semibold text-cyan-300">
                              {route.organ} · {route.role}
                            </span>
                            <span className="text-slate-400">
                              {route.statuteRefs.join(' · ')}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-snug">
                            {route.action}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Excluded Organs (Routing Diodes) */}
                {routerResult.excludedRoutes.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-mono text-rose-400 font-semibold">
                      ✖ Undantagna organ (Routing-diod)
                    </div>
                    <div className="divide-y divide-[#1E2636] border border-rose-500/35 rounded bg-[#0B0E14]">
                      {routerResult.excludedRoutes.map((excl, idx) => (
                        <div key={`${excl.organ}-${idx}`} className="p-2.5 space-y-0.5">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                            <span className="text-rose-300 font-semibold">{excl.organ}</span>
                            <span className="text-slate-400">{excl.statuteRef}</span>
                          </div>
                          <p className="text-[11px] text-slate-300 leading-snug">{excl.reason}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Preconditions */}
                {routerResult.preconditions.length > 0 && (
                  <div className="space-y-1">
                    <div className="text-[11px] font-mono text-amber-300 font-semibold">
                      ▲ Obligatoriska förportar
                    </div>
                    <ul className="space-y-1 text-[11px] text-slate-300 list-disc pl-4">
                      {routerResult.preconditions.map((pre, i) => (
                        <li key={i}>{pre}</li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Coverage Notes */}
                {routerResult.coverageNotes.length > 0 && (
                  <div className="space-y-1 pt-1 border-t border-[#1E2636]">
                    <div className="text-[11px] font-mono text-slate-400">
                      ◆ Relaterade täckningspunkter
                    </div>
                    <ul className="space-y-1 text-[11px] text-slate-300 list-disc pl-4">
                      {routerResult.coverageNotes.map((note, i) => (
                        <li key={i}>{note}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: LOOP A ROOT-TRACE 1766 / 1772 ================= */}
        {subTab === 'root_trace' && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#080B10] border border-[#1E2636] rounded p-2.5">
              <div className="text-xs text-slate-200">
                <span className="font-semibold">Loop A · Historisk bakåtspårning</span>{' '}
                <span className="text-slate-400">
                  från dagens grundlagsportar till TF 1766 och konstitutionsbrottet i RF 1772 § 39.
                </span>
              </div>
              <div className="flex items-center gap-1 bg-[#0B0E14] border border-[#1E2636] rounded p-0.5 text-[11px] font-mono">
                {(['ALL', 'INHERITED', 'MODIFIED', 'ADDED', 'REPEALED'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setTraceFilter(st)}
                    className={`px-2 py-0.5 rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      traceFilter === st
                        ? 'bg-[#1B2434] text-cyan-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {st === 'ALL' ? 'Alla' : st}
                  </button>
                ))}
              </div>
            </div>

            {/* TF 1766 – RF 1772 Historical Feedback Model & Visual Reference */}
            <div className="bg-[#080B10] border border-[#1E2636] rounded p-3 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2636] pb-2">
                <div>
                  <div className="text-xs font-semibold text-slate-100">
                    TF 1766 – RF 1772 · Från öppenhet till koncentration (Historisk feedbackmodell)
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    Anders Chydenius (1729–1803) vs Gustav III (1746–1792) · τẏ + y = u + d · 3–6–9–12-cykel
                  </div>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono">
                  <button
                    type="button"
                    onClick={() => setShowHistPoster((v) => !v)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#111620] border border-[#1E2636] text-slate-200 hover:border-cyan-500/50 cursor-pointer"
                  >
                    <ImageIcon className="w-3 h-3 text-cyan-300" />
                    <span>{showHistPoster ? 'Dölj plansch' : 'Visa plansch'}</span>
                  </button>
                  {showHistPoster && (
                    <button
                      type="button"
                      onClick={() => setHistPosterZoom((z) => !z)}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#111620] border border-[#1E2636] text-slate-200 hover:border-cyan-500/50 cursor-pointer"
                    >
                      {histPosterZoom ? (
                        <ZoomOut className="w-3 h-3" />
                      ) : (
                        <ZoomIn className="w-3 h-3" />
                      )}
                      <span>{histPosterZoom ? 'Passa in' : 'Zooma 1:1'}</span>
                    </button>
                  )}
                </div>
              </div>

              {showHistPoster && (
                <div className="overflow-auto bg-[#06090F] border border-[#1E2636] rounded p-2 flex justify-center max-h-[420px]">
                  <img
                    src={TF1766_RF1772_POSTER_URL}
                    alt="TF 1766 – RF 1772: Från öppenhet till koncentration – en historisk feedbackmodell"
                    referrerPolicy="no-referrer"
                    className={
                      histPosterZoom
                        ? 'max-w-none w-[1240px] h-auto rounded'
                        : 'max-w-full max-h-[380px] object-contain rounded'
                    }
                  />
                </div>
              )}

              {/* 1766–1772 Turning-Point Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {HISTORICAL_TIMELINE_1766_1772.map((ev) => (
                  <div
                    key={ev.year}
                    className={`p-2 rounded border text-[11px] space-y-0.5 ${
                      ev.regime === 'open_tf1766'
                        ? 'bg-cyan-950/20 border-cyan-500/35'
                        : ev.regime === 'closed_rf1772'
                          ? 'bg-rose-950/20 border-rose-500/35'
                          : 'bg-[#0B0E14] border-[#1E2636]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-mono">
                      <span
                        className={
                          ev.regime === 'open_tf1766'
                            ? 'text-cyan-300 font-semibold'
                            : ev.regime === 'closed_rf1772'
                              ? 'text-rose-400 font-semibold'
                              : 'text-amber-300 font-semibold'
                        }
                      >
                        {ev.dateLabel}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {ev.regime === 'open_tf1766'
                          ? '● Öppen loop'
                          : ev.regime === 'closed_rf1772'
                            ? '✖ Centraliserad'
                            : '▲ Spänning'}
                      </span>
                    </div>
                    <div className="font-medium text-slate-100">{ev.title}</div>
                    <p className="text-slate-400 leading-snug text-[10px]">{ev.summary}</p>
                  </div>
                ))}
              </div>

              {/* Live TF 1766 vs RF 1772 Institutional Feedback Comparator */}
              <div className="bg-[#0B0E14] border border-[#1E2636] rounded p-2.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono">
                    <button
                      type="button"
                      onClick={() => setHistRegime('tf1766')}
                      className={`px-2.5 py-1 rounded border cursor-pointer transition-colors ${
                        histRegime === 'tf1766'
                          ? 'bg-cyan-500/18 border-cyan-500/60 text-cyan-300'
                          : 'bg-[#080B10] border-[#1E2636] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      ● TF 1766 (Öppen insyn, K=6.0)
                    </button>
                    <button
                      type="button"
                      onClick={() => setHistRegime('rf1772')}
                      className={`px-2.5 py-1 rounded border cursor-pointer transition-colors ${
                        histRegime === 'rf1772'
                          ? 'bg-rose-500/18 border-rose-500/60 text-rose-300'
                          : 'bg-[#080B10] border-[#1E2636] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      ✖ RF 1772 (Centraliserad, K=0.25)
                    </button>
                  </div>

                  <label className="flex items-center gap-2 text-[11px] font-mono text-slate-300">
                    <span>Samhällsstörning d(t): +{(histDisturbance * 100).toFixed(0)} %</span>
                    <input
                      type="range"
                      min={0.05}
                      max={0.5}
                      step={0.05}
                      value={histDisturbance}
                      onChange={(e) => setHistDisturbance(Number(e.target.value))}
                      className="w-28 accent-cyan-400 cursor-pointer"
                    />
                  </label>
                </div>

                {/* Comparison SVG */}
                <div className="bg-[#06090F] border border-[#1E2636] rounded p-1.5 overflow-x-auto">
                  {(() => {
                    const W = 580;
                    const H = 140;
                    const padL = 36;
                    const padR = 14;
                    const padT = 12;
                    const padB = 22;
                    const mapX = (t: number) => padL + (t / 30) * (W - padL - padR);
                    const mapY = (v: number) => {
                      const c = Math.max(-0.2, Math.min(1.55, v));
                      return padT + ((1.55 - c) / 1.75) * (H - padT - padB);
                    };
                    const activeSim = histRegime === 'tf1766' ? histSimTf1766 : histSimRf1772;
                    const tfPts = histSimTf1766.samples
                      .map((s) => `${mapX(s.t).toFixed(1)},${mapY(s.closedLoopY).toFixed(1)}`)
                      .join(' ');
                    const rfPts = histSimRf1772.samples
                      .map((s) => `${mapX(s.t).toFixed(1)},${mapY(s.closedLoopY).toFixed(1)}`)
                      .join(' ');
                    const resPts = activeSim.samples
                      .map((s) => `${mapX(s.t).toFixed(1)},${mapY(Math.abs(s.residualR)).toFixed(1)}`)
                      .join(' ');
                    return (
                      <svg
                        viewBox={`0 0 ${W} ${H}`}
                        className="w-full h-[135px] min-w-[420px]"
                        role="img"
                        aria-label="Jämförelse av återkopplingsstabilitet mellan TF 1766 och RF 1772"
                      >
                        <line
                          x1={padL}
                          y1={mapY(1.0)}
                          x2={W - padR}
                          y2={mapY(1.0)}
                          stroke="#334155"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={padL - 5}
                          y={mapY(1.0) + 3}
                          textAnchor="end"
                          fill="#94A3B8"
                          fontSize="9"
                          fontFamily="monospace"
                        >
                          r=1
                        </text>
                        <line
                          x1={padL}
                          y1={mapY(0)}
                          x2={W - padR}
                          y2={mapY(0)}
                          stroke="#1E2636"
                        />
                        <text
                          x={padL - 5}
                          y={mapY(0) + 3}
                          textAnchor="end"
                          fill="#94A3B8"
                          fontSize="9"
                          fontFamily="monospace"
                        >
                          0
                        </text>
                        <line
                          x1={mapX(8)}
                          y1={padT}
                          x2={mapX(8)}
                          y2={H - padB}
                          stroke="#F59E0B"
                          strokeDasharray="3 3"
                        />
                        <text
                          x={mapX(8) + 4}
                          y={padT + 10}
                          fill="#FBBF24"
                          fontSize="9"
                          fontFamily="monospace"
                        >
                          Störning d(t)
                        </text>
                        <polyline
                          fill="none"
                          stroke="#22D3EE"
                          strokeWidth={histRegime === 'tf1766' ? 2.2 : 1.1}
                          opacity={histRegime === 'tf1766' ? 1 : 0.45}
                          points={tfPts}
                        />
                        <polyline
                          fill="none"
                          stroke="#FB7185"
                          strokeWidth={histRegime === 'rf1772' ? 2.2 : 1.1}
                          opacity={histRegime === 'rf1772' ? 1 : 0.45}
                          points={rfPts}
                        />
                        <polyline
                          fill="none"
                          stroke="#10B981"
                          strokeWidth={1.5}
                          strokeDasharray="4 2"
                          points={resPts}
                        />
                      </svg>
                    );
                  })()}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-mono tabular-nums">
                  <div className="bg-[#080B10] border border-[#1E2636] rounded px-2.5 py-1.5">
                    <div className="text-[10px] text-slate-400">TF 1766 · RESIDUAL (RMS)</div>
                    <div className="text-cyan-300 font-semibold">
                      {histSimTf1766.rmsResidualClosed.toFixed(4)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Återhämtning:{' '}
                      {histSimTf1766.settlingTimeSec !== null
                        ? `${histSimTf1766.settlingTimeSec.toFixed(1)} s`
                        : 'snabb'}
                    </div>
                  </div>
                  <div className="bg-[#080B10] border border-[#1E2636] rounded px-2.5 py-1.5">
                    <div className="text-[10px] text-slate-400">RF 1772 · RESIDUAL (RMS)</div>
                    <div className="text-rose-400 font-semibold">
                      {histSimRf1772.rmsResidualClosed.toFixed(4)}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Dolda fel ackumuleras ({((histSimRf1772.rmsResidualClosed / Math.max(0.0001, histSimTf1766.rmsResidualClosed))).toFixed(1)}× högre)
                    </div>
                  </div>
                  <div className="bg-[#080B10] border border-[#1E2636] rounded px-2.5 py-1.5">
                    <div className="text-[10px] text-slate-400">MODELL (SLUTEN LOOP)</div>
                    <div className="text-emerald-400 font-semibold">Y(s)/R(s) = K/(τs+1+K)</div>
                    <div className="text-[10px] text-slate-500">
                      Korrigering: 3–6–9–12 (ej &quot;172&quot;)
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Port-by-port backtrace table */}
            <div className="border border-[#1E2636] rounded overflow-x-auto bg-[#080B10]">
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="border-b border-[#1E2636] bg-[#0B0E14] text-slate-400 font-mono">
                    <th className="py-2 px-2.5">Port & Gällande lagrum</th>
                    <th className="py-2 px-2.5">Status</th>
                    <th className="py-2 px-2.5">TF 1766 (Rot)</th>
                    <th className="py-2 px-2.5">RF 1772 / 1774</th>
                    <th className="py-2 px-2.5">1809 → Idag</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2636]">
                  {filteredTracePorts.map((row) => (
                    <tr key={row.id} className="hover:bg-[#111620]/60 align-top">
                      <td className="py-2 px-2.5 font-mono text-slate-100">
                        <div className="font-semibold text-cyan-300">{row.port}</div>
                        <div className="text-slate-400 text-[10px]">{row.modernRef}</div>
                      </td>
                      <td className={`py-2 px-2.5 font-mono whitespace-nowrap ${statusToneForTrace(row.status)}`}>
                        {statusGlyphForTrace(row.status)} {row.status}
                      </td>
                      <td className="py-2 px-2.5 text-slate-300">{row.origin1766}</td>
                      <td className="py-2 px-2.5 text-slate-300">{row.break1772}</td>
                      <td className="py-2 px-2.5 text-slate-300">{row.restoration1809Plus}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Historical Timeline (Idag → 1766) */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-100">
                Kronologisk bakåtkedja (Idag → 1809 → RF 1772 → TF 1766)
              </div>
              <div className="divide-y divide-[#1E2636] border border-[#1E2636] rounded bg-[#080B10]">
                {filteredTimeline.map((ms) => (
                  <div
                    key={ms.id}
                    className="p-2.5 grid grid-cols-1 sm:grid-cols-12 gap-2 items-start"
                  >
                    <div className="sm:col-span-2 font-mono tabular-nums">
                      <div className="text-xs font-semibold text-slate-100">{ms.year}</div>
                      <div className={`text-[10px] ${statusToneForTrace(ms.status)}`}>
                        {statusGlyphForTrace(ms.status)} {ms.status}
                      </div>
                    </div>
                    <div className="sm:col-span-10 space-y-0.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-100">{ms.title}</span>
                        <span className="text-[10px] font-mono text-slate-400">{ms.statute}</span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-snug">{ms.summary}</p>
                      <p className="text-[11px] text-cyan-300/90 leading-snug">
                        Flödeseffekt: {ms.impactOnFlow}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: LOOP D HANDLING & OSL ================= */}
        {subTab === 'document' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* Step 1: TF 2:3–14 Document Classifier */}
            <div className="bg-[#080B10] border border-[#1E2636] rounded p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 border-b border-[#1E2636] pb-2">
                <span className="text-xs font-semibold text-slate-100">
                  1. Allmän handling (TF 2:3–14)
                </span>
                <span
                  className={`text-[11px] font-mono font-semibold ${
                    docResult.status === 'PUBLIC'
                      ? 'text-emerald-400'
                      : docResult.status === 'UNKNOWN'
                        ? 'text-amber-300'
                        : 'text-rose-400'
                  }`}
                >
                  {docResult.status === 'PUBLIC'
                    ? '● ALLMÄN'
                    : docResult.status === 'UNKNOWN'
                      ? '▲ UNKNOWN'
                      : '✖ EJ ALLMÄN'}
                </span>
              </div>

              <div className="space-y-2 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-300">Objektet är en handling (TF 2:3)</span>
                  {renderTriStateButtons(docInput.isDocumentTf23, (next) =>
                    setDocInput((p) => ({ ...p, isDocumentTf23: next }))
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-300">Förvarad hos myndighet (TF 2:4, 2:6–7)</span>
                  {renderTriStateButtons(docInput.heldByAuthorityOrEquivalent, (next) =>
                    setDocInput((p) => ({ ...p, heldByAuthorityOrEquivalent: next }))
                  )}
                </div>

                <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={docInput.isMunicipalCompanyOrAnnex}
                    onChange={(e) =>
                      setDocInput((p) => ({
                        ...p,
                        isMunicipalCompanyOrAnnex: e.target.checked,
                      }))
                    }
                    className="accent-cyan-400"
                  />
                  <span>Jämställt organ: kommunalt bolag / OSL-bilagan (OSL 2:3–4)</span>
                </label>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-300">Inkommen eller upprättad (TF 2:9–10)</span>
                  <select
                    value={docInput.receivedOrDrawnUp}
                    onChange={(e) =>
                      setDocInput((p) => ({
                        ...p,
                        receivedOrDrawnUp: e.target.value as DocumentClassificationInput['receivedOrDrawnUp'],
                      }))
                    }
                    className="bg-[#111620] border border-[#1E2636] rounded px-2 py-1 text-[11px] font-mono text-slate-100"
                  >
                    <option value="received">Inkommen (TF 2:9)</option>
                    <option value="drawn_up">Upprättad (TF 2:10)</option>
                    <option value="neither">Varken eller</option>
                    <option value="unknown">Okänt</option>
                  </select>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-300">Minnesanteckning / utkast (TF 2:12–14)</span>
                  {renderTriStateButtons(docInput.isExcludedDraftOrMemo, (next) =>
                    setDocInput((p) => ({ ...p, isExcludedDraftOrMemo: next }))
                  )}
                </div>

                {docInput.isExcludedDraftOrMemo === 'yes' && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-300">Omhändertagen för arkivering (TF 2:12)</span>
                    {renderTriStateButtons(docInput.archivedForFutureUse, (next) =>
                      setDocInput((p) => ({ ...p, archivedForFutureUse: next }))
                    )}
                  </div>
                )}
              </div>

              <div className="pt-2 border-t border-[#1E2636] space-y-1.5">
                <div className="text-[11px] font-mono text-slate-400">
                  Lagstöd: {docResult.legalBasis.join(' · ')}
                </div>
                <p className="text-[11px] text-slate-200 leading-snug">{docResult.reasoning}</p>
                <div className="divide-y divide-[#1E2636] border border-[#1E2636] rounded bg-[#0B0E14] text-[10px] font-mono">
                  {docResult.steps.map((st, idx) => (
                    <div key={idx} className="px-2 py-1 flex items-center justify-between gap-2">
                      <span className="text-cyan-300">
                        {st.port} ({st.ref})
                      </span>
                      <span className="text-slate-300">{st.outcome}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Step 2: TF 2:2 + OSL Secrecy Gate */}
            <div className="bg-[#080B10] border border-[#1E2636] rounded p-3 space-y-2.5">
              <div className="flex items-center justify-between gap-2 border-b border-[#1E2636] pb-2">
                <span className="text-xs font-semibold text-slate-100">
                  2. Sekretessport (TF 2:2 & OSL)
                </span>
                <span
                  className={`text-[11px] font-mono font-semibold ${
                    oslResult.decision === 'RELEASE' ||
                    oslResult.decision === 'RELEASE_WITH_RESERVATION'
                      ? 'text-emerald-400'
                      : oslResult.decision === 'PARTIAL_WITH_MASKING'
                        ? 'text-cyan-300'
                        : oslResult.decision === 'UNKNOWN'
                          ? 'text-amber-300'
                          : 'text-rose-400'
                  }`}
                >
                  {oslResult.decision}
                </span>
              </div>

              <div className="space-y-2 text-[11px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-300">Stöd i TF 2:2 + OSL-paragraf</span>
                  {renderTriStateButtons(oslInput.hasTf22CategoryAndOslProvision, (next) =>
                    setOslInput((p) => ({ ...p, hasTf22CategoryAndOslProvision: next }))
                  )}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <span className="text-slate-300">Skaderekvisit i OSL</span>
                  <select
                    value={oslInput.secrecyType}
                    onChange={(e) =>
                      setOslInput((p) => ({
                        ...p,
                        secrecyType: e.target.value as SecrecyRequirementType,
                      }))
                    }
                    className="bg-[#111620] border border-[#1E2636] rounded px-2 py-1 text-[11px] font-mono text-slate-100"
                  >
                    <option value="none">Ingen sekretess</option>
                    <option value="straight">Rakt (presumtion offentlighet)</option>
                    <option value="reversed">Omvänt (presumtion sekretess)</option>
                    <option value="absolute">Absolut sekretess</option>
                    <option value="unknown">Okänt</option>
                  </select>
                </div>

                {(oslInput.secrecyType === 'straight' || oslInput.secrecyType === 'reversed') && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-slate-300">Skaderisk föreligger vid röjande</span>
                    {renderTriStateButtons(oslInput.harmExpected, (next) =>
                      setOslInput((p) => ({ ...p, harmExpected: next }))
                    )}
                  </div>
                )}

                <div className="pt-1 border-t border-[#1E2636] space-y-1.5">
                  <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={oslInput.secrecyBreakerApplies}
                      onChange={(e) =>
                        setOslInput((p) => ({ ...p, secrecyBreakerApplies: e.target.checked }))
                      }
                      className="accent-cyan-400"
                    />
                    <span>Sekretessbrytande regel tillämplig (OSL 10 kap.)</span>
                  </label>
                  <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={oslInput.reservationResolvesHarm}
                      onChange={(e) =>
                        setOslInput((p) => ({ ...p, reservationResolvesHarm: e.target.checked }))
                      }
                      className="accent-cyan-400"
                    />
                    <span>Förbehåll undanröjer skaderisken (OSL 10:14)</span>
                  </label>
                  <label className="flex items-center gap-2 text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={oslInput.maskingPossible}
                      onChange={(e) =>
                        setOslInput((p) => ({ ...p, maskingPossible: e.target.checked }))
                      }
                      className="accent-cyan-400"
                    />
                    <span>Delvis utlämnande efter maskering möjligt (TF 2:15)</span>
                  </label>
                </div>
              </div>

              <div className="pt-2 border-t border-[#1E2636] space-y-1.5">
                <div className="text-[11px] font-mono text-slate-400">
                  Lagstöd: {oslResult.legalBasis.join(' · ')}
                </div>
                <p className="text-[11px] text-slate-200 leading-snug">{oslResult.summary}</p>
                <div className="p-2 rounded bg-[#0B0E14] border border-[#1E2636] text-[11px] text-cyan-200 leading-snug">
                  <span className="font-mono text-cyan-400">Nästa steg: </span>
                  {oslResult.nextAction}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 4: TF 1–14 & YGL 1–11 MAP ================= */}
        {subTab === 'map' && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#080B10] border border-[#1E2636] rounded p-2">
              <div className="flex items-center gap-1 bg-[#0B0E14] border border-[#1E2636] rounded p-0.5 text-[11px] font-mono">
                {(
                  [
                    { id: 'TF', label: 'TF kap. 1–14' },
                    { id: 'YGL', label: 'YGL kap. 1–11' },
                    { id: 'PORTS', label: `Paragrafportar (${PARAGRAPH_PORTS.length})` },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setMapMode(mode.id)}
                    className={`px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      mapMode === mode.id
                        ? 'bg-[#1B2434] text-cyan-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>

              <div className="flex items-center gap-2 flex-1 max-w-xs">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={mapQuery}
                    onChange={(e) => setMapQuery(e.target.value)}
                    placeholder="Sök kapitel, paragraf eller roll..."
                    className="w-full bg-[#111620] border border-[#1E2636] rounded pl-7 pr-2 py-1 text-[11px] text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60"
                  />
                </div>
                {(mapQuery || mapTagFilter !== 'ALL') && (
                  <button
                    type="button"
                    onClick={() => {
                      setMapQuery('');
                      setMapTagFilter('ALL');
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#111620] border border-[#1E2636] text-[11px] font-mono text-slate-300 hover:text-cyan-300 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Rensa</span>
                  </button>
                )}
              </div>
            </div>

            {/* Functional Tag Filter Bar */}
            <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono">
              {TAG_FILTERS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setMapTagFilter(tag)}
                  className={`px-2 py-0.5 rounded border transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    mapTagFilter === tag
                      ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-200'
                      : 'bg-[#080B10] border-[#1E2636] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tag === 'ALL' ? 'Alla taggar' : tag}
                </button>
              ))}
            </div>

            {/* Chapter or Paragraph Table */}
            {mapMode === 'PORTS' ? (
              filteredParagraphPorts.length === 0 ? (
                <div className="p-6 text-center bg-[#080B10] border border-[#1E2636] rounded text-xs text-slate-400">
                  Inga paragrafportar matchar aktuellt filter.
                </div>
              ) : (
                <div className="border border-[#1E2636] rounded overflow-x-auto bg-[#080B10]">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="border-b border-[#1E2636] bg-[#0B0E14] text-slate-400 font-mono">
                        <th className="py-2 px-2.5">Port</th>
                        <th className="py-2 px-2.5">Paragraf</th>
                        <th className="py-2 px-2.5">Loop · Tagg</th>
                        <th className="py-2 px-2.5">Funktion i flödet</th>
                        <th className="py-2 px-2.5">Root A</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1E2636]">
                      {filteredParagraphPorts.map((p) => (
                        <tr key={p.id} className="hover:bg-[#111620]/60 align-top">
                          <td className="py-2 px-2.5 font-mono font-semibold text-cyan-300 whitespace-nowrap">
                            {p.port}
                          </td>
                          <td className="py-2 px-2.5 font-mono text-slate-100 whitespace-nowrap">
                            {p.ref}
                          </td>
                          <td className="py-2 px-2.5 font-mono text-slate-400 whitespace-nowrap">
                            {p.loop} · {p.tag}
                          </td>
                          <td className="py-2 px-2.5 text-slate-300">{p.summary}</td>
                          <td className={`py-2 px-2.5 font-mono whitespace-nowrap ${statusToneForTrace(p.rootStatus)}`}>
                            {statusGlyphForTrace(p.rootStatus)} {p.rootStatus}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )
            ) : filteredChapters.length === 0 ? (
              <div className="p-6 text-center bg-[#080B10] border border-[#1E2636] rounded text-xs text-slate-400">
                Inga kapitel matchar aktuellt filter.
              </div>
            ) : (
              <div className="border border-[#1E2636] rounded overflow-x-auto bg-[#080B10]">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead>
                    <tr className="border-b border-[#1E2636] bg-[#0B0E14] text-slate-400 font-mono">
                      <th className="py-2 px-2.5">Kap.</th>
                      <th className="py-2 px-2.5">Rubrik & Paragrafer</th>
                      <th className="py-2 px-2.5">Taggar</th>
                      <th className="py-2 px-2.5">Roll i flödet</th>
                      <th className="py-2 px-2.5">Root A</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E2636]">
                    {filteredChapters.map((ch) => (
                      <tr
                        key={`${ch.statute}-${ch.chapter}`}
                        className="hover:bg-[#111620]/60 align-top"
                      >
                        <td className="py-2 px-2.5 font-mono font-semibold text-cyan-300 tabular-nums whitespace-nowrap">
                          {ch.statute} {ch.chapter} kap.
                        </td>
                        <td className="py-2 px-2.5">
                          <div className="font-medium text-slate-100">{ch.title}</div>
                          <div className="text-[10px] font-mono text-slate-400">{ch.keyRefs}</div>
                        </td>
                        <td className="py-2 px-2.5 font-mono text-slate-300 whitespace-nowrap">
                          {ch.primaryTag}
                          {ch.secondaryTags.length > 0 && (
                            <span className="text-slate-500">
                              {' '}
                              / {ch.secondaryTags.join(' / ')}
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-2.5 text-slate-300">{ch.flowRole}</td>
                        <td className={`py-2 px-2.5 font-mono whitespace-nowrap ${statusToneForTrace(ch.rootStatus)}`}>
                          {statusGlyphForTrace(ch.rootStatus)} {ch.rootStatus}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 5: AUDIT & LUCKOR (G01–G08 + TESTMATRIS) ================= */}
        {subTab === 'audit' && (
          <div className="space-y-3">
            {/* Export & VFS Save Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#080B10] border border-[#1E2636] rounded p-2.5">
              <div className="text-[11px] font-mono tabular-nums text-slate-300">
                Testmatris v1.0:{' '}
                <strong className="text-emerald-400">
                  {auditSummary.passedMatrixChecks}/{auditSummary.total} matchade
                </strong>{' '}
                · RMS={auditSummary.rmsError.toFixed(4)}
                {vfsFeedback && <span className="text-cyan-300 ml-2">· {vfsFeedback}</span>}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#111620] border border-[#1E2636] text-[11px] font-mono text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-3 h-3" />
                  <span>Exportera JSON</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportMarkdown}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#111620] border border-[#1E2636] text-[11px] font-mono text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FileText className="w-3 h-3" />
                  <span>Exportera Markdown</span>
                </button>
                {onSaveToVfs && (
                  <button
                    type="button"
                    onClick={handleSaveVfs}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-500/15 border border-cyan-500/40 text-[11px] font-mono text-cyan-200 hover:bg-cyan-500/25 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <FolderPlus className="w-3 h-3" />
                    <span>Spara i .dna_minne</span>
                  </button>
                )}
              </div>
            </div>

            {/* Coverage Gaps G01–G08 */}
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-slate-100">
                Täckningskarta och explicita luckor (G01–G08)
              </div>
              <div className="border border-[#1E2636] rounded overflow-x-auto bg-[#080B10]">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead>
                    <tr className="border-b border-[#1E2636] bg-[#0B0E14] text-slate-400 font-mono">
                      <th className="py-2 px-2.5">ID</th>
                      <th className="py-2 px-2.5">Status</th>
                      <th className="py-2 px-2.5">Område & Lagrum</th>
                      <th className="py-2 px-2.5">Hantering i OdenOS Grundlag</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E2636]">
                    {COVERAGE_GAPS.map((gap) => (
                      <tr key={gap.id} className="hover:bg-[#111620]/60 align-top">
                        <td className="py-2 px-2.5 font-mono font-semibold text-cyan-300 whitespace-nowrap">
                          {gap.id}
                        </td>
                        <td
                          className={`py-2 px-2.5 font-mono whitespace-nowrap ${
                            gap.status === 'TÄCKT'
                              ? 'text-emerald-400'
                              : gap.status === 'DELVIS TÄCKT'
                                ? 'text-amber-300'
                                : 'text-rose-400'
                          }`}
                        >
                          {gap.status === 'TÄCKT'
                            ? '● TÄCKT'
                            : gap.status === 'DELVIS TÄCKT'
                              ? '▲ DELVIS'
                              : '✖ UTANFÖR SKOP'}
                        </td>
                        <td className="py-2 px-2.5">
                          <div className="font-medium text-slate-100">{gap.title}</div>
                          <div className="text-[10px] font-mono text-slate-400">
                            {gap.statuteRef}
                          </div>
                        </td>
                        <td className="py-2 px-2.5 text-slate-300">{gap.handlingInSystem}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Black-Box Test Matrix F01–F10 & FP01–FP03 */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-100">
                  Black-Box Audit · Testmatris v1.0 (F01–F10, FP01–FP03)
                </span>
                <button
                  type="button"
                  onClick={() => setAuditCasesState([...DEFAULT_AUDIT_CASES])}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#111620] border border-[#1E2636] text-[10px] font-mono text-slate-300 hover:text-cyan-300 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Kör om svit</span>
                </button>
              </div>
              <div className="border border-[#1E2636] rounded overflow-x-auto bg-[#080B10]">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead>
                    <tr className="border-b border-[#1E2636] bg-[#0B0E14] text-slate-400 font-mono">
                      <th className="py-2 px-2.5">Fall</th>
                      <th className="py-2 px-2.5">Förväntat</th>
                      <th className="py-2 px-2.5">Utfall</th>
                      <th className="py-2 px-2.5">Utlösta felkoder</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E2636]">
                    {auditSummary.results.map((res) => (
                      <tr key={res.id} className="hover:bg-[#111620]/60 align-top">
                        <td className="py-2 px-2.5 text-slate-200">{res.label}</td>
                        <td className="py-2 px-2.5 font-mono text-slate-400 whitespace-nowrap">
                          {res.expectedPass ? 'PASS' : 'FAIL'}
                        </td>
                        <td
                          className={`py-2 px-2.5 font-mono whitespace-nowrap ${
                            res.matchedExpectation ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {res.matchedExpectation ? '● OK' : '✖ AVVIKELSE'} (
                          {res.actualPass ? 'PASS' : 'FAIL'})
                        </td>
                        <td className="py-2 px-2.5 font-mono text-[10px] text-slate-300">
                          {res.triggeredCodes.length > 0 ? res.triggeredCodes.join(' · ') : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
