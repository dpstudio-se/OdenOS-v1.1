import React, { useMemo, useState } from 'react';
import { Check, Code2, Copy, Download, ShieldCheck, Unlock } from 'lucide-react';
import {
  CensorshipOriginType,
  CensorshipTestInput,
  GovernanceAndScaleLockState,
  runFullTf1766CompatibilityAudit,
  TF1766CompatibilityAuditResult,
} from '../../engine/modules/governanceGatesModule';

interface GovernanceScaleLockPanelProps {
  governanceScaleLock: GovernanceAndScaleLockState;
  censorshipInput: CensorshipTestInput;
  onChangeCensorshipInput: (next: CensorshipTestInput) => void;
  onExportTF1766Report?: () => void;
  getTF1766ReportJson?: () => string;
  holdWriteMasterSeal?: boolean;
  shadowIndexIOff?: number;
  onRunFullAudit?: (result: TF1766CompatibilityAuditResult) => void;
  onOpenAllPorts?: () => void;
}

export const GovernanceScaleLockPanel: React.FC<GovernanceScaleLockPanelProps> = ({
  governanceScaleLock,
  censorshipInput,
  onChangeCensorshipInput,
  onExportTF1766Report,
  getTF1766ReportJson,
  holdWriteMasterSeal = true,
  shadowIndexIOff = 0,
  onRunFullAudit,
  onOpenAllPorts,
}) => {
  const [showJsonPreview, setShowJsonPreview] = useState<boolean>(false);
  const [jsonSnapshot, setJsonSnapshot] = useState<string>('');
  const [downloadedNotice, setDownloadedNotice] = useState<boolean>(false);
  const [copiedNotice, setCopiedNotice] = useState<boolean>(false);
  const [lastAuditRun, setLastAuditRun] = useState<TF1766CompatibilityAuditResult | null>(null);
  const [auditPulseNotice, setAuditPulseNotice] = useState<boolean>(false);

  const liveAudit = useMemo(
    () =>
      runFullTf1766CompatibilityAudit(
        governanceScaleLock,
        holdWriteMasterSeal,
        shadowIndexIOff
      ),
    [governanceScaleLock, holdWriteMasterSeal, shadowIndexIOff]
  );

  const displayedAudit = lastAuditRun ?? liveAudit;

  const handleRunFullAudit = () => {
    const fresh = runFullTf1766CompatibilityAudit(
      governanceScaleLock,
      holdWriteMasterSeal,
      shadowIndexIOff
    );
    setLastAuditRun(fresh);
    setAuditPulseNotice(true);
    window.setTimeout(() => setAuditPulseNotice(false), 2600);
    onRunFullAudit?.(fresh);
  };

  const handleOpenAllPortsClick = () => {
    onChangeCensorshipInput({
      prePublicationFilterActive: false,
      originType: 'eu_indirect',
      hasExplicitTfYglException: false,
      euNormExceedsStatsskicket: false,
    });
    onOpenAllPorts?.();
    setLastAuditRun(null);
  };

  const handleDownloadClick = () => {
    if (!onExportTF1766Report) return;
    onExportTF1766Report();
    setDownloadedNotice(true);
    window.setTimeout(() => setDownloadedNotice(false), 3000);
  };

  const handleTogglePreview = () => {
    if (!showJsonPreview && getTF1766ReportJson) {
      setJsonSnapshot(getTF1766ReportJson());
    }
    setShowJsonPreview((v) => !v);
  };

  const handleRefreshPreview = () => {
    if (getTF1766ReportJson) {
      setJsonSnapshot(getTF1766ReportJson());
    }
  };

  const handleCopyJson = async () => {
    const text = jsonSnapshot || (getTF1766ReportJson ? getTF1766ReportJson() : '');
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedNotice(true);
      window.setTimeout(() => setCopiedNotice(false), 2500);
    } catch {
      // Clipboard unavailable in restricted context
    }
  };
  const {
    gates,
    scaleLockComponents,
    totalScaleLockScore,
    waveLock1to1,
    harmonic1to8,
    censorshipReview,
  } = governanceScaleLock;

  const applyPreset = (
    preset: 'free_flow' | 'ai_act_dsa' | 'swedish_public' | 'purely_private'
  ) => {
    if (preset === 'free_flow') {
      onChangeCensorshipInput({
        prePublicationFilterActive: false,
        originType: 'eu_indirect',
        hasExplicitTfYglException: false,
        euNormExceedsStatsskicket: false,
      });
    } else if (preset === 'ai_act_dsa') {
      onChangeCensorshipInput({
        prePublicationFilterActive: true,
        originType: 'eu_indirect',
        hasExplicitTfYglException: false,
        euNormExceedsStatsskicket: true,
      });
    } else if (preset === 'swedish_public') {
      onChangeCensorshipInput({
        prePublicationFilterActive: true,
        originType: 'swedish_public',
        hasExplicitTfYglException: false,
        euNormExceedsStatsskicket: false,
      });
    } else {
      onChangeCensorshipInput({
        prePublicationFilterActive: true,
        originType: 'purely_private',
        hasExplicitTfYglException: false,
        euNormExceedsStatsskicket: false,
      });
    }
  };

  const verdictColor = censorshipReview.rf1114Activated
    ? 'text-rose-400'
    : censorshipReview.input.prePublicationFilterActive &&
        censorshipReview.input.originType === 'purely_private'
      ? 'text-amber-300'
      : 'text-emerald-400';

  const verdictGlyph = censorshipReview.rf1114Activated
    ? '✖'
    : censorshipReview.input.prePublicationFilterActive &&
        censorshipReview.input.originType === 'purely_private'
      ? '◆'
      : '●';

  const originOptions: Array<{ id: CensorshipOriginType; label: string }> = [
    { id: 'eu_indirect', label: 'Indirekt EU (AI Act / DSA)' },
    { id: 'swedish_public', label: 'Direkt svensk makt' },
    { id: 'purely_private', label: 'Rent privat val' },
  ];

  return (
    <section id="tf1766-portar" className="space-y-4">
      {/* Row 1: Governance Gates + Scale Lock 0-10 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left 7 cols: TF1766 / RF 10:6 & 11:14 / FEU Art. 4.1-4.2 Governance Gates */}
        <div className="lg:col-span-7 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
                TF1766, RF 10:6/11:14 &amp; FEU Art. 4.1–4.2 – Reglerande Portar
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Kontinuerlig verifiering av transparens, ingångsintegritet och konstitutionella gränser
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-xs font-mono font-semibold ${
                  liveAudit.allPortsOpenForTransparency ? 'text-emerald-400' : 'text-amber-400'
                }`}
              >
                {liveAudit.allPortsOpenForTransparency
                  ? '● Samtliga portar öppna'
                  : '▲ Portbegränsning aktiv'}
              </span>
              <button
                type="button"
                onClick={handleRunFullAudit}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/40 rounded hover:bg-emerald-500/20 transition-colors whitespace-nowrap cursor-pointer"
              >
                <ShieldCheck className="w-3 h-3" />
                <span>{auditPulseNotice ? 'Revision godkänd' : 'Kör TF1766-revision'}</span>
              </button>
              {!liveAudit.allPortsOpenForTransparency && (
                <button
                  type="button"
                  onClick={handleOpenAllPortsClick}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono text-amber-200 bg-amber-500/15 border border-amber-500/40 rounded hover:bg-amber-500/25 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Unlock className="w-3 h-3" />
                  <span>Öppna samtliga portar</span>
                </button>
              )}
              {getTF1766ReportJson && (
                <button
                  type="button"
                  onClick={handleTogglePreview}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono text-slate-200 bg-[#0B0E14] border border-[#1E2636] rounded hover:border-cyan-500/50 hover:text-cyan-300 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Code2 className="w-3 h-3" />
                  <span>{showJsonPreview ? 'Dölj JSON' : 'Granska JSON'}</span>
                </button>
              )}
              {onExportTF1766Report && (
                <button
                  type="button"
                  onClick={handleDownloadClick}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono font-medium bg-cyan-500 text-slate-950 rounded hover:bg-cyan-400 transition-colors whitespace-nowrap cursor-pointer"
                >
                  {downloadedNotice ? (
                    <Check className="w-3 h-3" />
                  ) : (
                    <Download className="w-3 h-3" />
                  )}
                  <span>
                    {downloadedNotice
                      ? 'Rapport nedladdad'
                      : 'Ladda ner TF 1766-rapport (.json)'}
                  </span>
                </button>
              )}
            </div>
          </div>

          {/* Live TF1766 Compatibility & Port-Openness Audit Bar */}
          <div
            className={`mb-3 rounded border p-2.5 bg-[#080B10] ${
              liveAudit.fullyCompliant ? 'border-emerald-500/35' : 'border-amber-500/45'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <span
                className={
                  liveAudit.fullyCompliant ? 'text-emerald-400 font-semibold' : 'text-amber-300 font-semibold'
                }
              >
                {liveAudit.fullyCompliant ? '●' : '▲'} {liveAudit.verdictLabel}
              </span>
              <span className="text-slate-400 tabular-nums">
                {displayedAudit.schemaVersion} ·{' '}
                {lastAuditRun
                  ? `Reviderad ${new Date(lastAuditRun.auditedAt).toLocaleTimeString('sv-SE')}`
                  : 'Kontinuerlig insyn'}
              </span>
            </div>
            <div className="mt-2 grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] font-mono tabular-nums">
              <div className="px-2 py-1 rounded bg-[#0B0E14] border border-[#1E2636]">
                <div className="text-[10px] text-slate-400">Reglerande portar</div>
                <div
                  className={
                    liveAudit.regulatoryPortsOpenCount === liveAudit.regulatoryPortsTotal
                      ? 'text-emerald-400 font-semibold'
                      : 'text-amber-300 font-semibold'
                  }
                >
                  {liveAudit.regulatoryPortsOpenCount}/{liveAudit.regulatoryPortsTotal} öppna
                </div>
              </div>
              <div className="px-2 py-1 rounded bg-[#0B0E14] border border-[#1E2636]">
                <div className="text-[10px] text-slate-400">Grundlagsmatris</div>
                <div
                  className={
                    liveAudit.blackBoxAudit.failedMatrixChecks === 0
                      ? 'text-emerald-400 font-semibold'
                      : 'text-rose-400 font-semibold'
                  }
                >
                  {liveAudit.blackBoxAudit.passedMatrixChecks}/{liveAudit.blackBoxAudit.total} OK
                </div>
              </div>
              <div className="px-2 py-1 rounded bg-[#0B0E14] border border-[#1E2636]">
                <div className="text-[10px] text-slate-400">Root-Trace 1766</div>
                <div className="text-cyan-300 font-semibold">
                  {liveAudit.activeRootTracePortsCount} aktiva portar
                </div>
              </div>
              <div className="px-2 py-1 rounded bg-[#0B0E14] border border-[#1E2636]">
                <div className="text-[10px] text-slate-400">Entropiflöde</div>
                <div className={liveAudit.hOutNats > 0 ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                  H_ut={liveAudit.hOutNats.toFixed(2)}
                </div>
              </div>
              <div className="px-2 py-1 rounded bg-[#0B0E14] border border-[#1E2636]">
                <div className="text-[10px] text-slate-400">Skuggindex / Seal</div>
                <div
                  className={
                    liveAudit.holdWriteMasterSeal && liveAudit.shadowIndexIOff <= 0.15
                      ? 'text-emerald-400 font-semibold'
                      : 'text-amber-300 font-semibold'
                  }
                >
                  I_off={liveAudit.shadowIndexIOff.toFixed(2)} · {liveAudit.holdWriteMasterSeal ? 'OK' : 'HOLD'}
                </div>
              </div>
            </div>
            {liveAudit.failedChecks.length > 0 && (
              <div className="mt-2 pt-2 border-t border-[#1E2636] text-[11px] font-mono text-amber-300">
                Avvikelser: {liveAudit.failedChecks.join(' · ')}
              </div>
            )}
          </div>

          {showJsonPreview && (
            <div className="mb-3 rounded border border-[#1E2636] bg-[#080B10] overflow-hidden">
              <div className="px-3 py-1.5 bg-[#0F141D] border-b border-[#1E2636] flex items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-cyan-300">
                  TF 1766 Kompatibilitetsrapport · Fullständig JSON-ögonblicksbild
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleRefreshPreview}
                    className="px-2 py-0.5 rounded bg-[#0B0E14] border border-[#1E2636] text-slate-300 hover:text-cyan-300 cursor-pointer"
                  >
                    Uppdatera
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCopyJson()}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0B0E14] border border-[#1E2636] text-slate-300 hover:text-cyan-300 cursor-pointer"
                  >
                    {copiedNotice ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedNotice ? 'Kopierad' : 'Kopiera'}</span>
                  </button>
                </div>
              </div>
              <pre className="p-3 max-h-[260px] overflow-auto text-[11px] font-mono text-slate-200 leading-relaxed whitespace-pre-wrap break-all select-text">
                {jsonSnapshot}
              </pre>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {gates.map((gate) => (
              <div
                key={gate.code}
                className={`p-3 rounded border bg-[#0B0E14] flex flex-col justify-between ${
                  gate.passed ? 'border-[#1E2636]' : 'border-amber-500/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-mono">
                    <span className="font-semibold text-cyan-300">{gate.code}</span>
                    <span className={gate.passed ? 'text-emerald-400' : 'text-amber-400'}>
                      {gate.passed ? '● OK' : '▲ Avvik'}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-100 mt-1">{gate.title}</div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">{gate.role}</p>
                </div>
                <div className="mt-2 pt-1.5 border-t border-[#1E2636] text-[11px] font-mono tabular-nums text-slate-300">
                  Status: {gate.metricValue}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right 5 cols: Scale Lock 0-10 & Resonance Ratios */}
        <div className="lg:col-span-5 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
                Scale Lock &amp; Resonanskvoter
              </h2>
              <p className="text-xs font-mono text-slate-400 mt-0.5">
                Viktad invarianspoäng mot baslinje f₀ = 8 Hz
              </p>
            </div>
            <div className="text-right font-mono tabular-nums">
              <div className="text-[11px] text-slate-400">TOTAL SCALE LOCK</div>
              <div className="text-xl font-semibold text-cyan-300">
                {totalScaleLockScore}
                <span className="text-xs text-slate-400"> / 10</span>
              </div>
            </div>
          </div>

          <div className="border border-[#1E2636] rounded bg-[#0B0E14] overflow-hidden">
            <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
              <thead className="bg-[#0F141D] text-slate-400 border-b border-[#1E2636] text-[11px]">
                <tr>
                  <th className="py-1.5 px-3 font-medium">Delmodul</th>
                  <th className="py-1.5 px-3 font-medium">Mätvärde</th>
                  <th className="py-1.5 px-3 font-medium text-right">Poäng</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2636]">
                {scaleLockComponents.map((comp) => (
                  <tr key={comp.subsystem} className="text-slate-200">
                    <td className="py-1.5 px-3">
                      <span className="text-cyan-300 font-semibold">{comp.subsystem}</span>
                      <span className="text-slate-400 font-sans ml-2">{comp.label}</span>
                    </td>
                    <td className="py-1.5 px-3 text-slate-400">{comp.detail}</td>
                    <td className="py-1.5 px-3 text-right font-semibold">
                      <span className={comp.score === 2 ? 'text-emerald-400' : 'text-amber-300'}>
                        {comp.score}/{comp.maxScore}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs font-mono tabular-nums">
            <div className="p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded flex items-center justify-between">
              <span className="text-slate-400">1:1 Wave Lock</span>
              <span className={waveLock1to1 ? 'text-emerald-400 font-semibold' : 'text-amber-300'}>
                {waveLock1to1 ? '2/2 Låst' : '1/2 Drift'}
              </span>
            </div>
            <div className="p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded flex items-center justify-between">
              <span className="text-slate-400">1:8 Harmonic</span>
              <span className={harmonic1to8 ? 'text-emerald-400 font-semibold' : 'text-amber-300'}>
                {harmonic1to8 ? '2/2 Synk' : '1/2 Avvik'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 2: Sveriges Grundlag -> Censurprövning (AI Act / DSA), FEU Art. 4.1-4.2 & Entropi-flödesgate */}
      <div className="bg-[#111620] border border-[#1E2636] rounded-md p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1E2636]">
          <div>
            <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
              Sveriges Grundlag → Censurprövning (AI Act / DSA) &amp; FEU Art. 4.1–4.2
            </h2>
            <p className="text-xs font-mono text-slate-400 mt-0.5">
              {censorshipReview.rf11OriginPrinciple} · {censorshipReview.freedomPresumption}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset('free_flow')}
              className={`px-2.5 py-1 text-xs font-mono rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !censorshipInput.prePublicationFilterActive
                  ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                  : 'bg-[#0B0E14] text-slate-400 border-[#1E2636] hover:text-slate-200'
              }`}
            >
              Fritt flöde (TF 1:1)
            </button>
            <button
              type="button"
              onClick={() => applyPreset('ai_act_dsa')}
              className={`px-2.5 py-1 text-xs font-mono rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                censorshipInput.prePublicationFilterActive &&
                censorshipInput.originType === 'eu_indirect'
                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                  : 'bg-[#0B0E14] text-slate-400 border-[#1E2636] hover:text-slate-200'
              }`}
            >
              AI Act / DSA-filter
            </button>
            <button
              type="button"
              onClick={() => applyPreset('swedish_public')}
              className={`px-2.5 py-1 text-xs font-mono rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                censorshipInput.prePublicationFilterActive &&
                censorshipInput.originType === 'swedish_public'
                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                  : 'bg-[#0B0E14] text-slate-400 border-[#1E2636] hover:text-slate-200'
              }`}
            >
              Svensk norm
            </button>
            <button
              type="button"
              onClick={() => applyPreset('purely_private')}
              className={`px-2.5 py-1 text-xs font-mono rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                censorshipInput.prePublicationFilterActive &&
                censorshipInput.originType === 'purely_private'
                  ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                  : 'bg-[#0B0E14] text-slate-400 border-[#1E2636] hover:text-slate-200'
              }`}
            >
              Rent privat val
            </button>
          </div>
        </div>

        {/* Interactive Parameter Strip & Verdict */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-center bg-[#0B0E14] border border-[#1E2636] rounded p-3">
          <div className="lg:col-span-8 flex flex-wrap items-center gap-3 text-xs font-mono">
            <button
              type="button"
              aria-pressed={censorshipInput.prePublicationFilterActive}
              onClick={() =>
                onChangeCensorshipInput({
                  ...censorshipInput,
                  prePublicationFilterActive: !censorshipInput.prePublicationFilterActive,
                })
              }
              className={`px-2.5 py-1 rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                censorshipInput.prePublicationFilterActive
                  ? 'bg-rose-500/15 text-rose-300 border-rose-500/40'
                  : 'bg-[#111620] text-emerald-300 border-emerald-500/30'
              }`}
            >
              Förhandsfilter: {censorshipInput.prePublicationFilterActive ? 'JA (Spärr)' : 'NEJ (Fri)'}
            </button>

            <div className="flex items-center gap-1 p-0.5 bg-[#111620] border border-[#1E2636] rounded">
              {originOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    onChangeCensorshipInput({ ...censorshipInput, originType: opt.id })
                  }
                  className={`px-2 py-0.5 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    censorshipInput.originType === opt.id
                      ? 'bg-[#1B2434] text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              aria-pressed={censorshipInput.hasExplicitTfYglException}
              onClick={() =>
                onChangeCensorshipInput({
                  ...censorshipInput,
                  hasExplicitTfYglException: !censorshipInput.hasExplicitTfYglException,
                })
              }
              className={`px-2.5 py-1 rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                censorshipInput.hasExplicitTfYglException
                  ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                  : 'bg-[#111620] text-slate-400 border-[#1E2636] hover:text-slate-200'
              }`}
            >
              TF/YGL-undantag: {censorshipInput.hasExplicitTfYglException ? 'JA' : 'SAKNAS'}
            </button>
          </div>

          <div className="lg:col-span-4 text-left lg:text-right font-mono">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">
              KONSTITUTIONELLT UTSLAG
            </div>
            <div className={`text-xs font-semibold mt-0.5 ${verdictColor}`}>
              {verdictGlyph} {censorshipReview.finalVerdict}
            </div>
          </div>
        </div>

        {/* Main 12-col Body: 4-Gate Pipeline + Entropy Flow / 5-Step / Clauses */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left 7 cols: 4 Constitutional Gates */}
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {censorshipReview.gates.map((g) => {
              const statusClass =
                g.status === 'blocked'
                  ? 'border-rose-500/50'
                  : g.status === 'outside_tf_ygl'
                    ? 'border-amber-500/50'
                    : 'border-[#1E2636]';
              const badgeColor =
                g.status === 'blocked'
                  ? 'text-rose-400'
                  : g.status === 'outside_tf_ygl'
                    ? 'text-amber-300'
                    : g.status === 'pass'
                      ? 'text-emerald-400'
                      : 'text-slate-400';

              return (
                <div
                  key={g.gateNumber}
                  className={`p-3 rounded border bg-[#0B0E14] flex flex-col justify-between ${statusClass}`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="text-cyan-300 font-semibold">{g.code}</span>
                      <span className={`font-semibold ${badgeColor}`}>{g.branchAnswer}</span>
                    </div>
                    <div className="text-xs font-semibold text-slate-100 mt-1">{g.title}</div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug">{g.question}</p>
                  </div>

                  <div className="mt-2.5 pt-2 border-t border-[#1E2636] space-y-1">
                    <div className={`text-[11px] font-mono font-semibold ${badgeColor}`}>
                      {g.outcomeLabel}
                    </div>
                    <div className="text-[11px] text-slate-400 leading-snug">{g.detail}</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right 5 cols: Entropy Flow Gate + 5-Step Verification + Clause Reference */}
          <div className="lg:col-span-5 flex flex-col gap-3">
            {/* Entropi-flödesgate */}
            <div className="p-3 rounded border border-[#1E2636] bg-[#0B0E14] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-slate-100">
                  Entropi-flödesgate (AI Act / DSA in practice)
                </span>
                <span
                  className={`text-[11px] font-mono font-semibold ${
                    censorshipReview.entropyFlow.blockedByPreFilter
                      ? 'text-rose-400'
                      : 'text-emerald-400'
                  }`}
                >
                  {censorshipReview.entropyFlow.blockedByPreFilter
                    ? '✖ H_ut = 0'
                    : '● H_ut > 0'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums pt-1">
                <div>
                  <div className="text-[10px] text-slate-500">H_in (Källentropi)</div>
                  <div className="text-slate-100 font-semibold">
                    {censorshipReview.entropyFlow.hInNats.toFixed(3)} nats
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">Förhandsfilter</div>
                  <div
                    className={`font-semibold ${
                      censorshipReview.entropyFlow.blockedByPreFilter
                        ? 'text-rose-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {censorshipReview.entropyFlow.blockedByPreFilter ? 'JA (Totalstopp)' : 'NEJ (Pass)'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-500">H_ut (Utflöde)</div>
                  <div
                    className={`font-semibold ${
                      censorshipReview.entropyFlow.hOutNats === 0
                        ? 'text-rose-400'
                        : 'text-emerald-400'
                    }`}
                  >
                    {censorshipReview.entropyFlow.hOutNats.toFixed(3)} nats
                  </div>
                </div>
              </div>

              <div className="h-1.5 w-full bg-[#111620] rounded overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${
                    censorshipReview.entropyFlow.blockedByPreFilter
                      ? 'bg-rose-500'
                      : 'bg-emerald-500'
                  }`}
                  style={{
                    width: `${Math.round(censorshipReview.entropyFlow.retentionRatio * 100)}%`,
                  }}
                />
              </div>

              <div className="text-[11px] font-mono text-slate-400">
                {censorshipReview.entropyFlow.statusLabel}
                {censorshipReview.entropyFlow.violatedClauses.length > 0 && (
                  <span className="text-rose-400 ml-1.5">
                    → {censorshipReview.entropyFlow.violatedClauses.join(' / ')} överträds
                  </span>
                )}
              </div>
            </div>

            {/* 5-stegs Kärnfråga */}
            <div className="p-3 rounded border border-[#1E2636] bg-[#0B0E14] space-y-1.5">
              <div className="text-xs font-semibold text-slate-100">
                Kärnfrågan (5-stegs kontroll)
              </div>
              <div className="divide-y divide-[#1E2636]">
                {censorshipReview.fiveStepCheck.map((item) => (
                  <div key={item.step} className="py-1.5 text-[11px] flex items-start justify-between gap-2">
                    <span className="text-slate-300">
                      <span className="font-mono text-cyan-300 mr-1.5">{item.step}.</span>
                      {item.question}
                    </span>
                    <span
                      className={`font-mono shrink-0 text-right ${
                        item.flagged ? 'text-rose-400 font-semibold' : 'text-slate-400'
                      }`}
                    >
                      {item.finding}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Reference Row: Paragrafer som används vs Paragrafer utan stöd */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-2 border-t border-[#1E2636] text-[11px]">
          <div className="lg:col-span-8 space-y-1">
            <div className="font-mono text-slate-400 uppercase text-[10px] tracking-wider">
              PARAGRAFER &amp; EU-GRÄNSER I MODELLEN
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-slate-300">
              {censorshipReview.applicableClauses.map((c) => (
                <span key={c.clause}>
                  <span
                    className={`font-mono font-semibold ${
                      c.activeViolation ? 'text-rose-400' : 'text-cyan-300'
                    }`}
                  >
                    {c.clause}
                  </span>
                  <span className="text-slate-500 mx-1">→</span>
                  <span className="text-slate-400">{c.role}</span>
                </span>
              ))}
            </div>
          </div>

          <div className="lg:col-span-4 space-y-1">
            <div className="font-mono text-slate-400 uppercase text-[10px] tracking-wider">
              GER INTE STÖD FÖR FÖRHANDSCENSUR
            </div>
            <div className="space-y-1 text-slate-400">
              {censorshipReview.nonSupportingClauses.map((n) => (
                <div key={n.clause}>
                  <span className="font-mono font-semibold text-amber-300">{n.clause}</span>
                  <span className="text-slate-500 mx-1">→</span>
                  <span>{n.reason}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
