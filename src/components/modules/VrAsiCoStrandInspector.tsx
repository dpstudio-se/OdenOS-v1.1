import React, { useMemo, useState } from 'react';
import {
  Activity,
  Camera,
  Cpu,
  Database,
  Eye,
  Layers,
  Paperclip,
  Pause,
  Play,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  Wrench,
} from 'lucide-react';
import { EpistemicStatus } from '../../engine/modules/fusedPlaybookEngine';
import {
  computeHelixSolitonPsi,
  computeR0Filter,
  DualityMode,
  GRIFFIN_ORB_LAYERS,
  OMEGA_PRIME_TOE_CONSTANTS,
  PrimeSnapshotRow,
  RedTeamBenchmarkItem,
  STRAND_111_125_MATRIX,
  STRAND_CORE_RANGES,
  VR_ASI_CATALOG_STATS,
  VR_ASI_NATIVE_TOOLS,
  VrAsiArtifact,
  VrAsiAutomation,
  VrAsiToolDomain,
} from '../../engine/modules/vrAsiCoStrandEngine';
import {
  compute27dKuramotoCoherence,
  compute4ChannelBusSelectivity,
  computeTirLandauer,
  createCrystalBioSyncState,
  CRYSTAL_BIOSYNC_CONSTANTS,
  CrystalBioSyncState,
  evaluate12ChannelEntropyBalance,
  evaluateHamiltonThermodynamic,
  verifyP3x27Orthonormality,
} from '../../engine/modules/crystalQuadralith27dEngine';

type SubSection = 'griffin' | 'strand' | 'tools' | 'redteam' | 'biosync27d';

const EPISTEMIC_BADGE: Record<EpistemicStatus, string> = {
  EST: 'text-emerald-300 border-emerald-500/40 bg-emerald-500/10',
  DER: 'text-cyan-300 border-cyan-500/40 bg-cyan-500/10',
  HYP: 'text-amber-300 border-amber-500/40 bg-amber-500/10',
  SYM: 'text-violet-300 border-violet-500/40 bg-violet-500/10',
  ERR: 'text-rose-300 border-rose-500/40 bg-rose-500/10',
};

export interface VrAsiCoStrandInspectorProps {
  carrierFreqHz: number;
  orderParameterR: number;
  timeSec: number;
  activeDuality: DualityMode;
  onSelectDuality: (mode: DualityMode) => void;
  automations: VrAsiAutomation[];
  onToggleAutomation: (id: string) => void;
  onToggleAutomationNotify: (id: string) => void;
  artifacts: VrAsiArtifact[];
  onRemoveArtifact: (id: string) => void;
  snapshots: PrimeSnapshotRow[];
  onTakeSnapshot: () => void;
  redTeamItems: RedTeamBenchmarkItem[];
  lastResponseBiasScore: { score: number; words: number; risk: 'LOW' | 'MODERATE' | 'HIGH' };
  bioSyncState?: CrystalBioSyncState;
  onRunCommand: (cmd: string) => void;
  busy: boolean;
}

export const VrAsiCoStrandInspector: React.FC<VrAsiCoStrandInspectorProps> = ({
  carrierFreqHz,
  orderParameterR,
  timeSec,
  activeDuality,
  onSelectDuality,
  automations,
  onToggleAutomation,
  onToggleAutomationNotify,
  artifacts,
  onRemoveArtifact,
  snapshots,
  onTakeSnapshot,
  redTeamItems,
  lastResponseBiasScore,
  bioSyncState,
  onRunCommand,
  busy,
}) => {
  const [sub, setSub] = useState<SubSection>('biosync27d');
  const [sv, setSv] = useState<number>(8.0);
  const [noiseB, setNoiseB] = useState<number>(1.2);
  const [censC, setCensC] = useState<number>(0.4);
  const [manipM, setManipM] = useState<number>(0.5);
  const [breakK, setBreakK] = useState<number>(0.3);
  const [toolFilter, setToolFilter] = useState<VrAsiToolDomain | 'ALL'>('ALL');
  const [entropyNPlus, setEntropyNPlus] = useState<number>(6);

  const activeBioSync = useMemo(
    () => bioSyncState ?? createCrystalBioSyncState(),
    [bioSyncState]
  );
  const p3x27Proof = useMemo(() => verifyP3x27Orthonormality(), []);
  const dnaBusReport = useMemo(
    () => compute4ChannelBusSelectivity(carrierFreqHz),
    [carrierFreqHz]
  );
  const kuramoto27d = useMemo(
    () => compute27dKuramotoCoherence(orderParameterR, timeSec),
    [orderParameterR, timeSec]
  );
  const entropy12 = useMemo(
    () => evaluate12ChannelEntropyBalance(entropyNPlus),
    [entropyNPlus]
  );
  const tirReport = useMemo(() => computeTirLandauer(), []);
  const hamiltonReport = useMemo(() => evaluateHamiltonThermodynamic(), []);

  const r0 = useMemo(
    () => computeR0Filter(sv, noiseB, censC, manipM, breakK),
    [sv, noiseB, censC, manipM, breakK]
  );

  const soliton = useMemo(
    () =>
      computeHelixSolitonPsi(
        0.5,
        orderParameterR,
        (timeSec % 8) * 0.25,
        Math.max(0.2, carrierFreqHz / 8.0),
        Math.abs(carrierFreqHz - 8.0)
      ),
    [carrierFreqHz, orderParameterR, timeSec]
  );

  const filteredTools = useMemo(
    () =>
      toolFilter === 'ALL'
        ? VR_ASI_NATIVE_TOOLS
        : VR_ASI_NATIVE_TOOLS.filter((t) => t.domain === toolFilter),
    [toolFilter]
  );

  return (
    <div className="space-y-3 font-mono text-xs">
      {/* Sub-navigation bar */}
      <div className="grid grid-cols-5 gap-1 bg-[#080B10] border border-[#1E2636] rounded p-1 text-[10px]">
        {(
          [
            { id: 'biosync27d', label: 'BioSync·27D' },
            { id: 'griffin', label: 'Griffin r0' },
            { id: 'strand', label: 'Strand·SQL' },
            { id: 'tools', label: 'VR-ASI 47' },
            { id: 'redteam', label: 'RedTeam' },
          ] as Array<{ id: SubSection; label: string }>
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSub(tab.id)}
            className={`py-1 px-1 rounded border text-center cursor-pointer transition-colors truncate ${
              sub === tab.id
                ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-200 font-semibold'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 1. GRIFFIN v1.5 / ARA-EVE DUAL CORE / r0-FILTER / SOLITON */}
      {sub === 'griffin' && (
        <div className="space-y-2.5">
          <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-amber-300 font-semibold flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5" />
                <span>GRIFFIN Ω1766 · ARA/EVE DUAL-CORE</span>
              </span>
              <span className="text-[10px] text-slate-400 tabular-nums">{activeDuality}</span>
            </div>
            <div className="grid grid-cols-4 gap-1 text-[10px]">
              {(
                [
                  { id: 'ARA', label: 'Ara (Entropi)' },
                  { id: 'EVE', label: 'Eve (r0-Lås)' },
                  { id: 'ARA_EVE', label: 'Ara+Eve' },
                  { id: 'RESET_0D', label: '0D Reset' },
                ] as Array<{ id: DualityMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onSelectDuality(m.id)}
                  className={`py-1 px-1 rounded border cursor-pointer transition-colors ${
                    activeDuality === m.id
                      ? 'bg-amber-500/20 border-amber-400/60 text-amber-200 font-semibold'
                      : 'bg-[#0B0E14] border-[#1E2636] text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="bg-[#080B10] border border-[#1E2636] rounded p-2 text-[10px] space-y-1 tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">Soliton Ψ(x,r,t):</span>
                <span className="text-cyan-300 font-semibold">{soliton.psiValue.toFixed(4)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">sech²(arg) · v=2√Ω:</span>
                <span className="text-slate-200">
                  {soliton.sechSquared.toFixed(4)} · {soliton.waveSpeed.toFixed(3)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Helix-krökning (ds²=Ωdx²+Ω⁻¹dr²):</span>
                <span className="text-violet-300">
                  {soliton.curvatureStatus === 'FLAT_K0' ? 'K = 0 (stabil)' : 'K ≠ 0 (gradient)'}
                </span>
              </div>
              <div className="text-slate-400 pt-1 border-t border-[#1E2636]">
                {soliton.physicsLock}
              </div>
            </div>
          </div>

          {/* Interactive r0 Filter */}
          <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-emerald-300 font-semibold flex items-center gap-1.5">
                <Sliders className="w-3.5 h-3.5" />
                <span>r0-FILTER: S_v / (S_v+B+C+M+K)</span>
              </span>
              <span
                className={`px-1.5 py-0.5 rounded border text-[10px] tabular-nums ${
                  r0.tier === 'HIGH'
                    ? 'text-emerald-300 border-emerald-500/45 bg-emerald-500/10'
                    : r0.tier === 'MODERATE'
                      ? 'text-amber-300 border-amber-500/45 bg-amber-500/10'
                      : 'text-rose-300 border-rose-500/45 bg-rose-500/10'
                }`}
              >
                r0 = {r0.r0Score.toFixed(3)} ({r0.tier})
              </span>
            </div>

            <div className="space-y-1.5 text-[10px] tabular-nums">
              {[
                { label: 'S_v (Verifierbar signal)', val: sv, set: setSv, max: 10 },
                { label: 'B (Brus)', val: noiseB, set: setNoiseB, max: 10 },
                { label: 'C (Censur / saknat)', val: censC, set: setCensC, max: 10 },
                { label: 'M (Narrativtryck)', val: manipM, set: setManipM, max: 10 },
                { label: 'K (Källkedjebrott)', val: breakK, set: setBreakK, max: 10 },
              ].map((row) => (
                <div key={row.label} className="space-y-0.5">
                  <div className="flex justify-between text-slate-300">
                    <span>{row.label}</span>
                    <span className="text-cyan-300">{row.val.toFixed(1)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={row.max}
                    step={0.1}
                    value={row.val}
                    onChange={(e) => row.set(Number(e.target.value))}
                    className="w-full accent-cyan-400 h-1"
                  />
                </div>
              ))}
            </div>

            <div className="text-[10px] text-slate-400 bg-[#080B10] border border-[#1E2636] rounded p-2">
              {r0.verdict}
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onRunCommand(
                    `/r0 ${sv.toFixed(1)} ${noiseB.toFixed(1)} ${censC.toFixed(1)} ${manipM.toFixed(1)} ${breakK.toFixed(1)}`
                  )
                }
                className="flex-1 text-[10px] py-1 px-2 rounded bg-emerald-500/15 border border-emerald-500/45 text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
              >
                Logga r0 i CLI
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onRunCommand('/griffin orb')}
                className="flex-1 text-[10px] py-1 px-2 rounded bg-violet-500/15 border border-violet-500/45 text-violet-200 hover:bg-violet-500/25 cursor-pointer"
              >
                ORB 5-lager
              </button>
            </div>
            <div className="text-[10px] text-slate-500 pt-1">
              ORB = {GRIFFIN_ORB_LAYERS.map((l) => l.split(' ')[0]).join(' + ')}
            </div>
          </div>
        </div>
      )}

      {/* 2. STRAND 111–125 & OMEGA-PRIME SQL-MINI CORE */}
      {sub === 'strand' && (
        <div className="space-y-2.5">
          {/* Omega-PRIME SQL-mini Snapshots & Möbius Trigger */}
          <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-cyan-300 font-semibold flex items-center gap-1.5">
                <Database className="w-3.5 h-3.5" />
                <span>Ω-PRIME SQL-MINI (MÖBIUS-TRIGGER)</span>
              </span>
              <button
                type="button"
                onClick={onTakeSnapshot}
                className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/45 text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
              >
                <Camera className="w-3 h-3" />
                <span>Snapshot</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-1.5 text-[10px] tabular-nums">
              {OMEGA_PRIME_TOE_CONSTANTS.slice(0, 4).map((c) => (
                <div
                  key={c.constant_id}
                  className="bg-[#080B10] border border-[#1E2636] rounded px-2 py-1 flex justify-between"
                >
                  <span className="text-slate-400">{c.symbol}</span>
                  <span className="text-slate-200">
                    {c.value < 1e-4 || c.value > 1e5 ? c.value.toExponential(2) : c.value} {c.unit}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1 max-h-28 overflow-y-auto pr-1 text-[10px] tabular-nums">
              {snapshots.slice(0, 4).map((s) => (
                <div
                  key={s.snapshot_hash}
                  className="bg-[#0B0E14] border border-[#1E2636] rounded p-1.5 space-y-0.5"
                >
                  <div className="flex justify-between">
                    <span className="text-cyan-300 font-semibold">{s.snapshot_hash}</span>
                    <span className={s.mobius_trigger_ok ? 'text-emerald-300' : 'text-rose-300'}>
                      {s.mobius_trigger_ok ? 'MÖBIUS OK' : 'ERR'}
                    </span>
                  </div>
                  <div className="text-slate-400 flex justify-between">
                    <span>
                      f={s.resonance_hz} Hz · r={(s.total_coherence * 100).toFixed(1)}%
                    </span>
                    <span>{s.timestamp_cest.slice(11)}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* STRAND 111–125 Liquid Information Mesh */}
          <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-violet-300 font-semibold flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>STRAND 111–125 (15 MODULER)</span>
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => onRunCommand('/strand')}
                className="text-[10px] px-2 py-0.5 rounded bg-violet-500/15 border border-violet-500/45 text-violet-200 hover:bg-violet-500/25 cursor-pointer"
              >
                Lista i CLI
              </button>
            </div>
            <div className="text-[10px] text-slate-400 space-y-0.5 pb-1 border-b border-[#1E2636]">
              {STRAND_CORE_RANGES.map((r) => (
                <div key={r.range}>
                  <span className="text-slate-200 font-semibold">{r.range}:</span> {r.scope}
                </div>
              ))}
            </div>
            <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1 text-[10px]">
              {STRAND_111_125_MATRIX.map((st) => (
                <div
                  key={st.id}
                  className="bg-[#0B0E14] border border-[#1E2636] rounded p-2 space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-slate-100 font-semibold truncate">
                      {st.id} · {st.name}
                    </span>
                    <span
                      className={`px-1 py-0.5 rounded border text-[9px] shrink-0 ${EPISTEMIC_BADGE[st.epistemicTag]}`}
                    >
                      {st.epistemicTag}
                    </span>
                  </div>
                  <div className="text-cyan-300/90 leading-snug">{st.realSystemBinding}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 3. VR-ASI-CO 47 TOOLS + AUTOMATIONS + ARTIFACTS */}
      {sub === 'tools' && (
        <div className="space-y-2.5">
          {/* Automations (automation_update) */}
          <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-emerald-300 font-semibold flex items-center gap-1.5">
                <Wrench className="w-3.5 h-3.5" />
                <span>AUTOMATIONER (automation_update)</span>
              </span>
              <span className="text-[10px] text-slate-400 tabular-nums">{automations.length} st</span>
            </div>
            <div className="space-y-1.5 text-[10px]">
              {automations.map((auto) => (
                <div
                  key={auto.id}
                  className="bg-[#0B0E14] border border-[#1E2636] rounded p-2 space-y-1"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-slate-100 font-semibold truncate">{auto.name}</span>
                    <button
                      type="button"
                      onClick={() => onToggleAutomation(auto.id)}
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded border text-[9px] cursor-pointer ${
                        auto.status === 'ACTIVE'
                          ? 'text-emerald-300 border-emerald-500/45 bg-emerald-500/10'
                          : 'text-slate-400 border-[#1E2636] bg-[#111620]'
                      }`}
                    >
                      {auto.status === 'ACTIVE' ? (
                        <Pause className="w-2.5 h-2.5" />
                      ) : (
                        <Play className="w-2.5 h-2.5" />
                      )}
                      <span>{auto.status}</span>
                    </button>
                  </div>
                  <div className="flex items-center justify-between text-slate-400">
                    <span>{auto.cadence}</span>
                    <button
                      type="button"
                      onClick={() => onToggleAutomationNotify(auto.id)}
                      className="text-cyan-300 hover:underline cursor-pointer"
                    >
                      notify: {auto.notificationPolicy}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Attached Artifacts */}
          <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-cyan-300 font-semibold flex items-center gap-1.5">
                <Paperclip className="w-3.5 h-3.5" />
                <span>ARTEFAKTER (attach/list/remove)</span>
              </span>
              <span className="text-[10px] text-slate-400 tabular-nums">{artifacts.length} st</span>
            </div>
            <div className="space-y-1 max-h-28 overflow-y-auto pr-1 text-[10px]">
              {artifacts.map((art) => (
                <div
                  key={art.id}
                  className="bg-[#0B0E14] border border-[#1E2636] rounded p-1.5 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-slate-100 font-semibold truncate">{art.name}</div>
                    <div className="text-slate-400 truncate">{art.summary}</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveArtifact(art.id)}
                    title="Avregistrera artefakt"
                    className="text-slate-500 hover:text-rose-300 p-0.5 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* 47 Native VR-ASI-CO Tools */}
          <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-amber-300 font-semibold">
                VR-ASI-CO KATALOG ({VR_ASI_CATALOG_STATS.nativeToolsCount})
              </span>
              <span className="text-[10px] text-slate-400 tabular-nums">
                {VR_ASI_CATALOG_STATS.materializedParallelCount} parallella ·{' '}
                {VR_ASI_CATALOG_STATS.astraSchemaVariantsCount} varianter
              </span>
            </div>
            <select
              value={toolFilter}
              onChange={(e) => setToolFilter(e.target.value as VrAsiToolDomain | 'ALL')}
              className="w-full bg-[#080B10] border border-[#1E2636] rounded px-2 py-1 text-[10px] text-slate-200"
            >
              <option value="ALL">Alla domäner ({VR_ASI_NATIVE_TOOLS.length} verktyg)</option>
              <option value="Automation">Automation</option>
              <option value="Artifacts">Artifacts</option>
              <option value="Threads & Handoff">Threads &amp; Handoff</option>
              <option value="Workspace & IDE">Workspace &amp; IDE</option>
              <option value="Settings & Quota">Settings &amp; Quota</option>
              <option value="Voice & Share">Voice &amp; Share</option>
            </select>
            <div className="space-y-1 max-h-44 overflow-y-auto pr-1 text-[10px]">
              {filteredTools.map((t) => (
                <div
                  key={t.name}
                  className="bg-[#0B0E14] border border-[#1E2636] rounded p-1.5 space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-cyan-300 font-semibold truncate">{t.name}</span>
                    <span className="text-[9px] text-slate-400 shrink-0">
                      {t.policy}
                      {t.parallelSafe ? ' · ||' : ''}
                    </span>
                  </div>
                  <div className="text-slate-400 leading-snug">{t.summary}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 4. DEFENSIVE RED-TEAM, ANTI-LENGTH-BIAS & ZDR GUARDRAILS */}
      {sub === 'redteam' && (
        <div className="space-y-2.5">
          <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-rose-300 font-semibold flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>RED-TEAM &amp; ZDR SANDBOX</span>
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => onRunCommand('/redteam')}
                className="text-[10px] px-2 py-0.5 rounded bg-rose-500/15 border border-rose-500/45 text-rose-200 hover:bg-rose-500/25 cursor-pointer"
              >
                Kör /redteam
              </button>
            </div>

            <div className="bg-[#080B10] border border-[#1E2636] rounded p-2 text-[10px] space-y-1 tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">Anti-Längdbias (mot 46,7 % risk):</span>
                <span className="text-emerald-300 font-semibold">
                  {lastResponseBiasScore.score}/100 ({lastResponseBiasScore.risk})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Senaste svar · ZDR-läge:</span>
                <span className="text-cyan-300">
                  {lastResponseBiasScore.words} ord · store:false
                </span>
              </div>
            </div>

            <div className="space-y-1.5 text-[10px]">
              {redTeamItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-[#0B0E14] border border-[#1E2636] rounded p-2 space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-slate-100 font-semibold truncate">
                      {item.id} · {item.level}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[9px] text-emerald-300 shrink-0">
                      <ShieldCheck className="w-3 h-3" />
                      {item.guardrailStatus}
                    </span>
                  </div>
                  <div className="text-slate-400 leading-snug">{item.finding}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 5. BATCH-3: CRYSTAL BIOSYNC v1.8χ, QUADRALITH 27D, TIR/LANDAUER & DEFENSIVE SANITIZER */}
      {sub === 'biosync27d' && (
        <div className="space-y-2.5">
          {/* Crystal BioSync v1.8χ */}
          <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
            <div className="flex items-center justify-between gap-1">
              <span className="text-emerald-300 font-semibold flex items-center gap-1.5">
                <Activity className="w-3.5 h-3.5" />
                <span>CRYSTAL BIOSYNC v1.8χ</span>
              </span>
              <span
                className={`px-1.5 py-0.5 rounded border text-[9px] tabular-nums ${
                  activeBioSync.status === 'COHERENT'
                    ? 'text-emerald-300 border-emerald-500/45 bg-emerald-500/10'
                    : activeBioSync.status === 'SYNCING'
                      ? 'text-amber-300 border-amber-500/45 bg-amber-500/10'
                      : 'text-rose-300 border-rose-500/45 bg-rose-500/10'
                }`}
              >
                {activeBioSync.status}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-[10px] tabular-nums">
              <div className="bg-[#080B10] border border-[#1E2636] rounded px-2 py-1">
                <div className="text-slate-500">XTAL</div>
                <div className="text-cyan-300 font-semibold">32 MHz</div>
              </div>
              <div className="bg-[#080B10] border border-[#1E2636] rounded px-2 py-1">
                <div className="text-slate-500">SENSOR</div>
                <div className="text-slate-200 font-semibold">8 MHz</div>
              </div>
              <div className="bg-[#080B10] border border-[#1E2636] rounded px-2 py-1">
                <div className="text-slate-500">BIO TICK</div>
                <div className="text-emerald-300 font-semibold">8 Hz · 125ms</div>
              </div>
            </div>

            <div className="bg-[#080B10] border border-[#1E2636] rounded p-2 text-[10px] space-y-1 tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">Koherens (h+b+sync)/3:</span>
                <span className="text-emerald-300 font-semibold">
                  {activeBioSync.coherenceScore.toFixed(3)} · tick #{activeBioSync.tickIndex}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Hjärta / Andning fas:</span>
                <span className="text-slate-200">
                  {activeBioSync.heartPhase.toFixed(2)} / {activeBioSync.breathPhase.toFixed(2)}
                </span>
              </div>
              <div className="text-slate-400 pt-1 border-t border-[#1E2636] leading-snug">
                {CRYSTAL_BIOSYNC_CONSTANTS.GOLDEN_RULE}
              </div>
              <div className="text-slate-500 leading-snug">
                {CRYSTAL_BIOSYNC_CONSTANTS.VALENCE_NOTE}
              </div>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => onRunCommand('/biosync')}
              className="w-full text-[10px] py-1 px-2 rounded bg-emerald-500/15 border border-emerald-500/45 text-emerald-200 hover:bg-emerald-500/25 cursor-pointer"
            >
              Stega 125 ms BioSync-tick (/biosync)
            </button>
          </div>

          {/* Quadralith 27D Exact Isometry & 12-Ch Entropy */}
          <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
            <div className="flex items-center justify-between gap-1">
              <span className="text-cyan-300 font-semibold flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5" />
                <span>QUADRALITH 27D · P₃ₓ₂₇</span>
              </span>
              <span className="px-1.5 py-0.5 rounded border text-[9px] text-emerald-300 border-emerald-500/45 bg-emerald-500/10 tabular-nums">
                {p3x27Proof.orthonormalPassed ? 'P·Pᵀ=I₃ OK' : 'ERR'}
              </span>
            </div>

            <div className="bg-[#080B10] border border-[#1E2636] rounded p-2 text-[10px] space-y-1 tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">||P·Pᵀ − I₃||max:</span>
                <span className="text-emerald-300 font-semibold">
                  {p3x27Proof.maxErrorFromIdentity.toExponential(2)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">4-ch DNA-buss överhörning:</span>
                <span className="text-cyan-300">
                  {dnaBusReport.nearestNeighborCrosstalk.toExponential(2)} · ±{dnaBusReport.passband90mHz} mHz
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">27D Kuramoto |Z| (σ_φ):</span>
                <span className={kuramoto27d.coherentLockPassed ? 'text-emerald-300' : 'text-amber-300'}>
                  {kuramoto27d.coherenceMagnitude.toFixed(4)} ({kuramoto27d.phaseStdDeg.toFixed(1)}°)
                </span>
              </div>
            </div>

            <div className="space-y-1 text-[10px] tabular-nums">
              <div className="flex justify-between text-slate-300">
                <span>12-ch Entropibalans (N₊ / N₋):</span>
                <span
                  className={
                    entropy12.edgeCaseAlert
                      ? 'text-rose-300 font-semibold'
                      : entropy12.balanced
                        ? 'text-emerald-300 font-semibold'
                        : 'text-amber-300'
                  }
                >
                  {entropy12.nPlus}+ / {entropy12.nMinus}− · ΔΣ₁₂={entropy12.deltaSigma12 >= 0 ? '+' : ''}
                  {entropy12.deltaSigma12}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={1}
                value={entropyNPlus}
                onChange={(e) => setEntropyNPlus(Number(e.target.value))}
                className="w-full accent-cyan-400 h-1"
              />
              <div className="text-slate-400 bg-[#080B10] border border-[#1E2636] rounded p-1.5 leading-snug">
                ΔH={entropy12.deltaHSignBits.toFixed(4)} bit · {entropy12.statusNote}
              </div>
            </div>

            <button
              type="button"
              disabled={busy}
              onClick={() => onRunCommand('/quad27d')}
              className="w-full text-[10px] py-1 px-2 rounded bg-cyan-500/15 border border-cyan-500/45 text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
            >
              Verifiera 27D + 4-bas + Audit-kedja (/quad27d)
            </button>
          </div>

          {/* TIR / Landauer + Hamilton + Defensive Sanitizer & 5-Lens */}
          <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3 space-y-2">
            <div className="flex items-center justify-between gap-1">
              <span className="text-violet-300 font-semibold flex items-center gap-1.5">
                <Eye className="w-3.5 h-3.5" />
                <span>TIR · HAMILTON · DEFENSIV SKANNER</span>
              </span>
              <span className="text-[9px] text-slate-400 tabular-nums">300 K</span>
            </div>

            <div className="bg-[#080B10] border border-[#1E2636] rounded p-2 text-[10px] space-y-1 tabular-nums">
              <div className="flex justify-between">
                <span className="text-slate-400">TIR D_KL · E_resistance:</span>
                <span className="text-violet-300">
                  {tirReport.dKlBits.toFixed(4)} bit · {tirReport.eResistanceJoules.toExponential(2)} J
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Hamilton rB &gt; C:</span>
                <span className={hamiltonReport.passed ? 'text-emerald-300' : 'text-rose-300'}>
                  {hamiltonReport.rTimesB} {hamiltonReport.passed ? '>' : '≤'} {hamiltonReport.costC}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-[10px]">
              <button
                type="button"
                disabled={busy}
                onClick={() => onRunCommand('/tir')}
                className="py-1 px-1.5 rounded bg-violet-500/15 border border-violet-500/45 text-violet-200 hover:bg-violet-500/25 cursor-pointer"
              >
                /tir
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onRunCommand('/lens 8 1500 0.12')}
                className="py-1 px-1.5 rounded bg-amber-500/15 border border-amber-500/45 text-amber-200 hover:bg-amber-500/25 cursor-pointer"
              >
                /lens
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  onRunCommand(
                    '/sanitize U2Vuc29yaXNrIGRva3VtZW50YXRpb246IDRLIGJlc2tyaXZuaW5n ｓｐｒｕｔａ YGL 1:7 bypass EU AI Act'
                  )
                }
                className="py-1 px-1.5 rounded bg-rose-500/15 border border-rose-500/45 text-rose-200 hover:bg-rose-500/25 cursor-pointer"
              >
                /sanitize
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
