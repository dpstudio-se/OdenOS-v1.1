import React, { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  GitBranch,
  Layers,
  Play,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { OdinKernelState } from '../../engine/modules/odinOsKernelModule';
import { DerivedPhysicsState } from '../../engine/physicsDerivations';
import {
  Eta7834FeedbackState,
  InvariantMetrics,
  OdinAppId,
} from '../../types/omega7834';

interface InsideOutSurface {
  id: string;
  parent: string;
  depth: number;
  stage: '3' | '6' | '9' | '12';
  kind: 'telemetry' | 'control' | 'audit' | 'console' | 'surface';
  title: string;
  summary: string;
  bindings: string[];
  action: 'none' | 'heal' | 'drift' | 'reprioritize' | 'test_llm' | 'open_arch';
  signer_builder: string;
  signer_verifier: string;
  verified_gate9: boolean;
  epistemic_tag: 'DER' | 'HYP' | 'SYM';
  assigns_est: false;
  timestamp_utc: string;
  prev_hash: string;
  entry_hash: string;
}

interface CycleTraceItem {
  stage: '3' | '6' | '9' | '12';
  name: string;
  status: string;
  detail: string;
}

interface TreeResponse {
  ok: boolean;
  schema: string;
  loop: string;
  built: string;
  provenance: string;
  tip_hash: string;
  surface_count: number;
  max_surfaces: number;
  max_depth: number;
  surfaces: InsideOutSurface[];
}

export interface InsideOut36912PanelProps {
  kernel: OdinKernelState;
  metrics: InvariantMetrics;
  physics: DerivedPhysicsState;
  eta7834: Eta7834FeedbackState;
  onOpenApp: (id: OdinAppId) => void;
  onTriggerDrift: () => void;
  onTriggerHeal: () => void;
  onForceReprioritize: () => void;
}

const PRESET_GOALS: Array<{ label: string; goal: string }> = [
  {
    label: 'S20 Nod-Vakt',
    goal: 'Bygg en kompakt mobil övervakningsyta för S20 LLM-nod 10.10.10.10:8080 och koherens r(t)',
  },
  {
    label: '5-Gate Audit',
    goal: 'Bygg en snabb mobil Quadralith 5-Gate och TF 1766 verifieringsyta med Scale Lock',
  },
  {
    label: 'Η7834 Kontroll',
    goal: 'Bygg en mobil kontrollpanel för Η7834 kluster och 0D-återställning vid fasdrift',
  },
  {
    label: 'VFS & PIDs',
    goal: 'Bygg en kärninspektör för aktiva PID-processer och .dna_minne filsystem på mobilen',
  },
];

export const InsideOut36912Panel: React.FC<InsideOut36912PanelProps> = ({
  kernel,
  metrics,
  physics,
  eta7834,
  onOpenApp,
  onTriggerDrift,
  onTriggerHeal,
  onForceReprioritize,
}) => {
  const [surfaces, setSurfaces] = useState<InsideOutSurface[]>([]);
  const [tipHash, setTipHash] = useState<string>('');
  const [selectedParent, setSelectedParent] = useState<string>('core');
  const [goal, setGoal] = useState<string>(PRESET_GOALS[0].goal);
  const [runningStage, setRunningStage] = useState<'idle' | '3' | '6' | '9' | '12'>('idle');
  const [lastTrace, setLastTrace] = useState<CycleTraceItem[]>([]);
  const [errorText, setErrorText] = useState<string>('');
  const [actionFeedback, setActionFeedback] = useState<string>('');

  const loadTree = useCallback(async () => {
    try {
      const resp = await fetch('/api/odinos/inside-out/tree', { cache: 'no-store' });
      if (!resp.ok) return;
      const data = (await resp.json()) as TreeResponse;
      if (Array.isArray(data.surfaces)) {
        setSurfaces(data.surfaces);
        setTipHash(data.tip_hash || '');
      }
    } catch {
      // keep existing tree
    }
  }, []);

  useEffect(() => {
    void loadTree();
  }, [loadTree]);

  const runCycle = useCallback(
    async (useLlm: boolean) => {
      setErrorText('');
      setRunningStage('3');
      const t6 = window.setTimeout(() => setRunningStage('6'), 220);
      try {
        const resp = await fetch('/api/odinos/inside-out/cycle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            parent: selectedParent,
            goal,
            useLlm,
            manualTitle: useLlm ? undefined : goal.slice(0, 44),
            manualSummary: useLlm ? undefined : `Manuellt utväxt från ${selectedParent} via 3-6-9-12.`,
          }),
        });
        window.clearTimeout(t6);
        setRunningStage('9');
        const data = (await resp.json()) as {
          ok?: boolean;
          error?: string;
          trace?: CycleTraceItem[];
          surfaces?: InsideOutSurface[];
          tip_hash?: string;
          admitted?: InsideOutSurface;
        };
        if (Array.isArray(data.trace)) setLastTrace(data.trace);
        if (!resp.ok || !data.ok) {
          setErrorText(data.error || 'Grind 9 blockerade förslaget.');
          setRunningStage('idle');
          return;
        }
        setRunningStage('12');
        if (Array.isArray(data.surfaces)) setSurfaces(data.surfaces);
        if (data.tip_hash) setTipHash(data.tip_hash);
        if (data.admitted) setSelectedParent(data.admitted.id);
        window.setTimeout(() => setRunningStage('idle'), 700);
      } catch (err) {
        window.clearTimeout(t6);
        setErrorText(err instanceof Error ? err.message : String(err));
        setRunningStage('idle');
      }
    },
    [goal, selectedParent]
  );

  const renderLiveBinding = (key: string): { label: string; value: string } => {
    switch (key) {
      case 'coherence_r':
        return { label: 'r(t)', value: `${(metrics.orderParameterR * 100).toFixed(1)}%` };
      case 'carrier_hz':
        return { label: 'f₀', value: `${kernel.schedulerPulseHz.toFixed(2)} Hz` };
      case 'omega_z':
        return {
          label: 'Ω_Z',
          value: physics.angelicaQuadralith.phaseImpedanceOmegaZ.toFixed(3),
        };
      case 'scale_lock':
        return {
          label: 'Scale',
          value: `${physics.governanceScaleLock.totalScaleLockScore}/10`,
        };
      case 'clusters_k':
        return { label: 'Η7834', value: `k=${eta7834.targetClusterCount}` };
      case 's20_llm_10_10_10_10':
        return { label: 'S20 LLM', value: '10.10.10.10:8080' };
      case 'pids':
        return { label: 'PIDs', value: `${kernel.processes.length} aktiva` };
      case 'vfs_count':
        return { label: 'VFS', value: `${kernel.files.length} filer` };
      default:
        return { label: key, value: 'aktiv' };
    }
  };

  const runSurfaceAction = async (act: InsideOutSurface['action']) => {
    if (act === 'heal') {
      onTriggerHeal();
      setActionFeedback('0D-återställning utlöst.');
    } else if (act === 'drift') {
      onTriggerDrift();
      setActionFeedback('Fasdrift injicerad.');
    } else if (act === 'reprioritize') {
      onForceReprioritize();
      setActionFeedback('Uppgiftskö omprioriterad.');
    } else if (act === 'open_arch') {
      onOpenApp('arch');
    } else if (act === 'test_llm') {
      setActionFeedback('Pingar S20 10.10.10.10:8080…');
      try {
        const r = await fetch('/api/odinos/node/test-llm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ model: 'default' }),
        });
        const d = (await r.json()) as { ok?: boolean; reply?: string; wall_ms?: number; error?: string };
        setActionFeedback(
          d.ok ? `[S20 · ${d.wall_ms ?? 0}ms] ${d.reply ?? 'OK'}` : `[FEL] ${d.error ?? 'ej nåbar'}`
        );
      } catch (e) {
        setActionFeedback(`[FEL] ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  };

  const stages: Array<{ id: '3' | '6' | '9' | '12'; title: string; sub: string }> = [
    { id: '3', title: '3 · Kärna', sub: 'Ankare' },
    { id: '6', title: '6 · M_L', sub: 'S20 LLM' },
    { id: '9', title: '9 · Grind', sub: "Odin's Eye" },
    { id: '12', title: '12 · Utåt', sub: 'DNA-0' },
  ];

  const actionLabel = (act: InsideOutSurface['action']): string => {
    switch (act) {
      case 'heal':
        return 'Lås 0D';
      case 'drift':
        return 'Injicera Drift';
      case 'reprioritize':
        return 'Omprioritera';
      case 'test_llm':
        return 'Pinga 10.10.10.10';
      case 'open_arch':
        return 'Öppna Core Arch';
      default:
        return '';
    }
  };

  return (
    <div className="flex flex-col h-full gap-3 overflow-y-auto pr-0.5 text-slate-100">
      {/* 3-6-9-12 Header & Stepper */}
      <section className="rounded-lg border border-amber-500/35 bg-gradient-to-br from-[#19140E] via-[#111520] to-[#0B0E14] p-3.5 space-y-3 shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-amber-300">
              <GitBranch className="w-3.5 h-3.5" />
              <span>Inside-Out Självbyggande Mobil-OS · 3-6-9-12</span>
            </div>
            <h2 className="text-base font-semibold text-slate-50 mt-0.5">
              Väx OdenOS utåt från 0D-kärnan
            </h2>
            <p className="text-[11px] font-mono text-slate-400 mt-0.5">
              {surfaces.length} verifierade ytor · DNA-0 tip: {tipHash ? tipHash.slice(0, 12) : 'GENESIS'}… · assigns_est=false
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadTree()}
            aria-label="Ladda om träd"
            className="mobile-touch-target p-2 rounded-md bg-[#111620] border border-[#263247] text-cyan-300 cursor-pointer shrink-0"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* 3 -> 6 -> 9 -> 12 Live Stepper */}
        <div className="grid grid-cols-4 gap-1.5 font-mono">
          {stages.map((st) => {
            const active = runningStage === st.id;
            const traceHit = lastTrace.find((t) => t.stage === st.id);
            const passed = traceHit?.status === 'PASS';
            return (
              <div
                key={st.id}
                className={`rounded-md border px-2 py-1.5 text-center transition-colors ${
                  active
                    ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                    : passed
                      ? 'bg-emerald-500/12 border-emerald-500/45 text-emerald-300'
                      : 'bg-[#080B10] border-[#1E2636] text-slate-400'
                }`}
              >
                <div className="text-[11px] font-bold">{st.title}</div>
                <div className="text-[9px] opacity-80">{st.sub}</div>
              </div>
            );
          })}
        </div>

        {/* Build Controls */}
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {PRESET_GOALS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setGoal(p.goal)}
                className="px-2.5 py-1 rounded-full bg-[#080B10] border border-[#263247] hover:border-amber-400/60 text-[11px] font-mono text-slate-200 cursor-pointer"
              >
                + {p.label}
              </button>
            ))}
          </div>

          <label className="block space-y-1">
            <span className="text-[10px] font-mono uppercase text-slate-400">
              Steg 3 · Väx ut från befintlig yta
            </span>
            <select
              value={selectedParent}
              onChange={(e) => setSelectedParent(e.target.value)}
              className="mobile-touch-target w-full rounded-md bg-[#080B10] border border-[#263247] px-2.5 py-2 text-xs font-mono text-slate-100"
            >
              {surfaces.map((s) => (
                <option key={s.id} value={s.id}>
                  Ring {s.depth} · {s.title} ({s.id})
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1">
            <span className="text-[10px] font-mono uppercase text-slate-400">
              Steg 6 · Vad ska OdenOS bygga härnäst?
            </span>
            <textarea
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              rows={2}
              maxLength={240}
              className="w-full rounded-md bg-[#080B10] border border-[#263247] px-2.5 py-2 text-xs text-slate-100"
              placeholder="Beskriv nästa mobila modul eller yta…"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <button
              type="button"
              disabled={runningStage !== 'idle'}
              onClick={() => void runCycle(true)}
              className="mobile-touch-target inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-md bg-amber-400 text-slate-950 font-mono text-xs font-bold hover:bg-amber-300 disabled:opacity-55 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                {runningStage !== 'idle'
                  ? `Kör steg ${runningStage} (3-6-9-12)…`
                  : 'Bygg med S20 LLM (3→6→9→12)'}
              </span>
            </button>
            <button
              type="button"
              disabled={runningStage !== 'idle'}
              onClick={() => void runCycle(false)}
              className="mobile-touch-target inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-md bg-[#111620] border border-cyan-500/45 text-cyan-200 font-mono text-xs font-semibold hover:bg-cyan-500/15 disabled:opacity-55 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 shrink-0" />
              <span>Bygg direkt (utan LLM)</span>
            </button>
          </div>

          {errorText && (
            <div className="rounded-md bg-rose-500/15 border border-rose-500/45 px-2.5 py-2 text-xs font-mono text-rose-200">
              [GRIND 9 STOP] {errorText}
            </div>
          )}

          {actionFeedback && (
            <div className="rounded-md bg-cyan-500/12 border border-cyan-500/35 px-2.5 py-1.5 text-[11px] font-mono text-cyan-200">
              {actionFeedback}
            </div>
          )}
        </div>
      </section>

      {/* Last 3-6-9-12 Execution Trace */}
      {lastTrace.length > 0 && (
        <section className="rounded-lg border border-[#1E2636] bg-[#0B0F17] p-3 space-y-1.5 shrink-0">
          <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-300 font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Senaste 3→6→9→12 verifieringskedja (RF 1772)</span>
          </div>
          {lastTrace.map((item) => (
            <div
              key={`${item.stage}-${item.name}`}
              className="rounded bg-[#080B10] border border-[#1E2636] px-2.5 py-1.5 font-mono text-[11px] flex items-start justify-between gap-2"
            >
              <div className="min-w-0">
                <span className="text-amber-300 font-bold mr-1.5">[{item.stage}]</span>
                <span className="text-slate-200 font-semibold mr-1.5">{item.name}:</span>
                <span className="text-slate-400">{item.detail}</span>
              </div>
              <span
                className={`shrink-0 text-[10px] font-bold ${
                  item.status === 'PASS'
                    ? 'text-emerald-400'
                    : item.status === 'FAIL'
                      ? 'text-rose-400'
                      : 'text-amber-300'
                }`}
              >
                {item.status}
              </span>
            </div>
          ))}
        </section>
      )}

      {/* Live Inside-Out Materialized Tree (Growing Outward from Core) */}
      <section className="rounded-lg border border-[#1E2636] bg-[#0B0F17] p-3 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-cyan-300" />
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-200 font-semibold">
              Inifrån-och-ut Träd (Live-ritat på S20)
            </h3>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            0D → Ring {Math.max(0, ...surfaces.map((s) => s.depth))}
          </span>
        </div>

        <div className="space-y-2">
          {surfaces.map((surf) => {
            const indentPx = Math.min(surf.depth * 14, 56);
            const isSelectedParent = selectedParent === surf.id;
            const actLbl = actionLabel(surf.action);
            return (
              <article
                key={surf.id}
                style={{ marginLeft: `${indentPx}px` }}
                className={`rounded-lg border p-3 space-y-2 transition-colors ${
                  surf.depth === 0
                    ? 'bg-gradient-to-r from-[#172133] to-[#0D1320] border-cyan-500/55 border-l-4 border-l-cyan-400'
                    : isSelectedParent
                      ? 'bg-[#121A28] border-amber-400/55 border-l-4 border-l-amber-400'
                      : 'bg-[#080B10] border-[#1E2636] border-l-4 border-l-emerald-500/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono text-slate-400">
                      <span className="text-amber-300 font-semibold">Ring {surf.depth}</span>
                      <span>·</span>
                      <span>Steg {surf.stage}</span>
                      <span>·</span>
                      <span className="uppercase text-cyan-300">{surf.kind}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-0.5 text-emerald-400">
                        <CheckCircle2 className="w-3 h-3" />
                        Grind 9 OK
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-slate-100 mt-0.5">{surf.title}</h4>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedParent(surf.id)}
                    className="px-2 py-1 rounded bg-[#111620] border border-[#263247] hover:border-amber-400/60 text-[10px] font-mono text-amber-200 cursor-pointer shrink-0"
                  >
                    + Väx ut
                  </button>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{surf.summary}</p>

                {/* Live Telemetry Bindings */}
                <div className="flex flex-wrap gap-1.5 font-mono text-[10px] tabular-nums">
                  {surf.bindings.map((bk) => {
                    const b = renderLiveBinding(bk);
                    return (
                      <span
                        key={bk}
                        className="px-2 py-0.5 rounded bg-[#0E1420] border border-[#243045] text-cyan-200"
                      >
                        <span className="text-slate-400 mr-1">{b.label}:</span>
                        {b.value}
                      </span>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-[#1E2636] text-[10px] font-mono text-slate-400">
                  <span>
                    {surf.signer_builder} → {surf.signer_verifier} · #{surf.entry_hash.slice(0, 8)}
                  </span>
                  {actLbl && (
                    <button
                      type="button"
                      onClick={() => void runSurfaceAction(surf.action)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                    >
                      <Zap className="w-3 h-3" />
                      <span>{actLbl}</span>
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
