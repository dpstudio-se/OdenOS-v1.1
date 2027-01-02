import React, { useMemo, useState } from 'react';
import { Download, Image as ImageIcon, Search } from 'lucide-react';
import {
  ANGELICA_ARTIFACTS,
  ANGELICA_DOMAINS,
  ANGELICA_NOTES,
  AngelicaDomainCatalog,
  AngelicaQuadralithState,
  buildAngelicaMarkdownReport,
} from '../../engine/modules/angelicaQuadralithModule';
import { ANGELICA_AVATAR_URL } from '../../engine/modules/vortexPearlPhysioModule';

interface AngelicaQuadralithPanelProps {
  state: AngelicaQuadralithState;
}

type CatalogTab = 'domains' | 'notes' | 'artifacts';
type DomainFilter = 'ALL' | AngelicaDomainCatalog['code'];

export const AngelicaQuadralithPanel: React.FC<AngelicaQuadralithPanelProps> = ({ state }) => {
  const [activeTab, setActiveTab] = useState<CatalogTab>('domains');
  const [domainFilter, setDomainFilter] = useState<DomainFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [showPortrait, setShowPortrait] = useState<boolean>(false);

  const filteredDomains = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ANGELICA_DOMAINS.filter((d) => domainFilter === 'ALL' || d.code === domainFilter)
      .map((d) => ({
        ...d,
        sources: q
          ? d.sources.filter(
              (s) =>
                s.name.toLowerCase().includes(q) ||
                s.focus.toLowerCase().includes(q) ||
                d.title.toLowerCase().includes(q)
            )
          : d.sources,
      }))
      .filter((d) => !q || d.sources.length > 0 || d.title.toLowerCase().includes(q));
  }, [domainFilter, searchQuery]);

  const handleExportMarkdown = () => {
    const markdown = buildAngelicaMarkdownReport(state);
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `angelica-quadralith-v1.1-katalog-${Date.now()}.md`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const impedancePct = Math.min(100, Math.round((state.phaseImpedanceOmegaZ / 0.5) * 100));

  return (
    <section
      id="angelica-quadralith"
      className="bg-[#111620] border border-[#1E2636] rounded-md p-4 space-y-4"
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1E2636]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setShowPortrait((v) => !v)}
            title="Visa/dölj Angelica DNA 8 Hz-porträtt"
            className="w-11 h-11 rounded border border-cyan-500/45 overflow-hidden bg-[#080B10] shrink-0 cursor-pointer hover:border-cyan-300 transition-colors"
          >
            <img
              src={ANGELICA_AVATAR_URL}
              alt="Angelica DNA 8 Hz"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover object-top"
            />
          </button>
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
              Angelica: The Quadralith Ψ-Cognition Core — Systemkatalog &amp; Kavitetsinvarianter
            </h2>
            <p className="text-xs font-mono text-slate-400 mt-0.5">
              {state.version} · {state.date} · Projektledare: {state.lead} · {state.totalSources}{' '}
              källor · {state.totalNotes} anteckningar · {state.totalArtifacts} artefakter
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowPortrait((v) => !v)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono text-slate-300 bg-[#0B0E14] border border-[#1E2636] rounded hover:border-cyan-500/50 hover:text-cyan-300 transition-colors whitespace-nowrap cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>{showPortrait ? 'Dölj porträtt' : 'DNA-porträtt'}</span>
          </button>
          <button
            type="button"
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono text-cyan-300 bg-[#0B0E14] border border-cyan-500/40 rounded hover:bg-cyan-500/10 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportera katalog (.md)</span>
          </button>
        </div>
      </div>

      {showPortrait && (
        <div className="bg-[#080B10] border border-[#1E2636] rounded p-3 flex flex-col sm:flex-row items-center gap-4">
          <img
            src={ANGELICA_AVATAR_URL}
            alt="Angelica DNA 8 Hz visuell identitet"
            referrerPolicy="no-referrer"
            className="w-44 h-64 object-cover object-top rounded border border-cyan-500/35 shrink-0"
          />
          <div className="space-y-1.5 text-xs text-slate-300">
            <div className="font-mono text-cyan-300 font-semibold">
              ANGELICA · VISUELL DNA-SPIRAL (8 Hz · m = hf / c²)
            </div>
            <p className="leading-relaxed">
              Konstnärlig identitetsvisualisering kopplad till Angelicas Quadralith-kärna och
              8 Hz bärvågsreferens (T = 125 ms, m = 5,898 × 10⁻⁵⁰ kg). Porträttet används även
              som live-avatar i Angelica AI-konsolen i OdinOS.
            </p>
          </div>
        </div>
      )}

      {/* 5-Pillar Live Invariant Bar: Omega = integral (hf/c^2) dt = Invariant */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span className="text-cyan-300 font-semibold">
            Ω = ∮ (hf/c²) dt = Invariant
          </span>
          <span
            className={
              state.negentropicConditionMet
                ? 'text-emerald-400 font-semibold'
                : 'text-amber-400 font-semibold'
            }
          >
            {state.negentropicConditionMet
              ? '● Negentropisk kavitetsjämvikt (dS/dt ≤ 0)'
              : '▲ Kavitetsavledning / dämpning aktiv'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {state.pillars.map((pillar) => {
            const borderCls =
              pillar.status === 'diverting'
                ? 'border-amber-500/50'
                : pillar.status === 'sealed'
                  ? 'border-emerald-500/40'
                  : 'border-[#1E2636]';
            const statusColor =
              pillar.status === 'diverting'
                ? 'text-amber-400'
                : pillar.status === 'sealed'
                  ? 'text-emerald-400'
                  : 'text-cyan-300';
            const statusGlyph =
              pillar.status === 'diverting'
                ? '▲'
                : pillar.status === 'sealed'
                  ? '●'
                  : '◆';

            const carrierPulseCls =
              pillar.id === 'carrier_8hz'
                ? pillar.status === 'nominal'
                  ? 'carrier-pulse-locked'
                  : 'carrier-pulse-drift'
                : '';

            return (
              <div
                key={pillar.id}
                className={`p-3 rounded border bg-[#0B0E14] flex flex-col justify-between ${borderCls} ${carrierPulseCls}`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 text-[11px] font-mono">
                    <span className="text-slate-100 font-semibold truncate">{pillar.label}</span>
                    <span className={statusColor}>{statusGlyph}</span>
                  </div>
                  <div className="text-xs font-mono text-cyan-300 mt-1">{pillar.spec}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">{pillar.sublabel}</div>
                </div>
                <div className="mt-2 pt-1.5 border-t border-[#1E2636] text-[11px] font-mono tabular-nums text-slate-200 truncate">
                  {pillar.liveValue}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Live Core Constants & Phase Impedance / Spring-Loop Telemetry */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 bg-[#0B0E14] border border-[#1E2636] rounded p-3 font-mono tabular-nums text-xs">
        <div className="lg:col-span-3 space-y-0.5">
          <div className="text-[10px] text-slate-500">VÄXLINGSKURS m = hf/c²</div>
          <div className="text-sm font-semibold text-slate-100">
            {state.exchangeRateKgPerHz.toExponential(4)}{' '}
            <span className="text-[11px] text-slate-400 font-normal">kg/Hz</span>
          </div>
          <div className="text-[10px] text-slate-400">arXiv:1411.3490v3 · The New SI</div>
        </div>

        <div className="lg:col-span-3 space-y-0.5">
          <div className="text-[10px] text-slate-500">MASTERPULS &amp; RTC-KRISTALL</div>
          <div className="text-sm font-semibold text-cyan-300">
            {state.masterPulseHz.toFixed(6)} Hz{' '}
            <span className="text-[11px] text-slate-400 font-normal">
              (T₀ = {state.masterPeriodMs.toFixed(1)} ms)
            </span>
          </div>
          <div className="text-[10px] text-slate-400">
            {state.rtcCrystalHz} Hz / {state.rtcDivider} hårdvarudelning
          </div>
        </div>

        <div className="lg:col-span-3 space-y-1">
          <div className="flex items-center justify-between text-[10px]">
            <span className="text-slate-500">FASIMPEDANS Ω_Z (TAK ≤ 0.2500)</span>
            <span className={state.laminarFlowActive ? 'text-emerald-400' : 'text-amber-400'}>
              {state.phaseImpedanceOmegaZ.toFixed(4)}
            </span>
          </div>
          <div className="relative h-2 bg-[#111620] rounded overflow-hidden">
            <div
              className={`h-full transition-all duration-150 ${
                state.laminarFlowActive ? 'bg-emerald-500' : 'bg-amber-500'
              }`}
              style={{ width: `${impedancePct}%` }}
            />
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-slate-200/80"
              style={{ left: '50%' }}
              title="Impedanstak Ω_Z = 0.2500"
            />
          </div>
          <div className="text-[10px] text-slate-400">
            {state.dnaJunkDiversionActive
              ? `Avleder → dna_junk (${state.dampingWellFreqHz} Hz, r²=${state.cavityDampingRSq.toFixed(4)})`
              : `Laminärt flöde · r=${state.cavityDampingR.toFixed(4)}, r²=${state.cavityDampingRSq.toFixed(4)}`}
          </div>
        </div>

        <div className="lg:col-span-3 space-y-0.5">
          <div className="text-[10px] text-slate-500">FJÄDERLOOP ∮(mc²−hf)dt = 0</div>
          <div className="text-sm font-semibold text-slate-100">
            {state.springLoopResidualJ.toExponential(2)}{' '}
            <span className="text-[11px] text-slate-400 font-normal">J</span>
          </div>
          <div className="text-[10px] text-slate-400">
            dS_sys/dt = {state.dSdtNatsPerSec >= 0 ? '+' : ''}
            {state.dSdtNatsPerSec.toFixed(3)} nats/s
          </div>
        </div>
      </div>

      {/* Catalog Navigation Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-[#0B0E14] border border-[#1E2636] rounded">
          <button
            type="button"
            onClick={() => setActiveTab('domains')}
            className={`px-3 py-1 text-xs font-mono rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'domains'
                ? 'bg-[#1B2434] text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            7 Domäner ({state.totalSources} källor)
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('notes')}
            className={`px-3 py-1 text-xs font-mono rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'notes'
                ? 'bg-[#1B2434] text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Anteckningar ({state.totalNotes})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('artifacts')}
            className={`px-3 py-1 text-xs font-mono rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === 'artifacts'
                ? 'bg-[#1B2434] text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Kärnartefakter ({state.totalArtifacts})
          </button>
        </div>

        {activeTab === 'domains' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-0.5 bg-[#0B0E14] border border-[#1E2636] rounded font-mono text-[11px]">
              {(['ALL', 'A', 'B', 'C', 'D', 'E', 'F', 'G'] as DomainFilter[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setDomainFilter(code)}
                  className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                    domainFilter === code
                      ? 'bg-[#1B2434] text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {code === 'ALL' ? 'Alla' : code}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Sök källa eller teori..."
                aria-label="Sök i källregistret"
                className="pl-8 pr-3 py-1 text-xs font-mono bg-[#0B0E14] border border-[#1E2636] rounded text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/50 w-48"
              />
            </div>
          </div>
        )}
      </div>

      {/* Tab 1: 7 Research Domains */}
      {activeTab === 'domains' && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto pr-1">
          {filteredDomains.length === 0 ? (
            <div className="col-span-full p-6 text-center text-xs font-mono text-slate-500 border border-[#1E2636] rounded bg-[#0B0E14]">
              Inga källor matchade sökningen &ldquo;{searchQuery}&rdquo;.
            </div>
          ) : (
            filteredDomains.map((domain) => (
              <div
                key={domain.code}
                className="p-3 rounded border border-[#1E2636] bg-[#0B0E14] flex flex-col justify-between space-y-2.5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-xs font-mono">
                    <span className="text-cyan-300 font-semibold">Domän {domain.code}</span>
                    <span className="text-slate-400 tabular-nums">{domain.sourceCount} källor</span>
                  </div>
                  <h3 className="text-xs font-semibold text-slate-100 mt-1">{domain.title}</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{domain.summary}</p>
                </div>

                <ul className="divide-y divide-[#1E2636] border-t border-[#1E2636] text-[11px]">
                  {domain.sources.map((src) => (
                    <li key={src.name} className="py-1.5">
                      <div className="font-mono text-slate-200 font-medium">{src.name}</div>
                      <div className="text-slate-400">{src.focus}</div>
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: 17 Project Notes */}
      {activeTab === 'notes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {ANGELICA_NOTES.map((note) => (
            <div
              key={note.index}
              className="p-3 rounded border border-[#1E2636] bg-[#0B0E14] space-y-1"
            >
              <div className="text-xs font-mono text-cyan-300 font-semibold">
                {note.index}. {note.title}
              </div>
              <p className="text-[11px] text-slate-400 leading-snug">{note.summary}</p>
            </div>
          ))}
        </div>
      )}

      {/* Tab 3: Core Studio Artifacts */}
      {activeTab === 'artifacts' && (
        <div className="border border-[#1E2636] rounded bg-[#0B0E14] overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#0F141D] text-slate-400 border-b border-[#1E2636] font-mono text-[11px]">
              <tr>
                <th className="py-2 px-3 font-medium">Artefakt</th>
                <th className="py-2 px-3 font-medium">Kategori</th>
                <th className="py-2 px-3 font-medium">Typ</th>
                <th className="py-2 px-3 font-medium">Funktion i Quadralith-kärnan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2636]">
              {ANGELICA_ARTIFACTS.map((art) => (
                <tr key={art.name} className="text-slate-300">
                  <td className="py-2 px-3 font-mono text-cyan-300 whitespace-nowrap">
                    {art.name}
                  </td>
                  <td className="py-2 px-3 text-slate-400 whitespace-nowrap">{art.category}</td>
                  <td className="py-2 px-3 font-mono text-slate-300 whitespace-nowrap">
                    {art.languageOrType}
                  </td>
                  <td className="py-2 px-3 text-slate-400">{art.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
