import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  Cpu,
  Database,
  GitBranch,
  Lock,
  MessageSquarePlus,
  RefreshCw,
  Server,
  ShieldCheck,
  Smartphone,
  Terminal,
  Wifi,
  AlertTriangle,
} from 'lucide-react';
import type {
  EngineCatalogItem,
  OdinosLiveTelemetrySnapshot,
} from '../../hooks/useOdinosLiveTelemetry';

interface MobileNodeS20PanelProps {
  telemetry: OdinosLiveTelemetrySnapshot;
  isMobileMode: boolean;
  onToggleMobileMode: () => void;
  isOmarchyShell: boolean;
  onOpenThreeDLab: () => void;
}

interface ProbeResult {
  engine: string;
  ok: boolean;
  reachable: boolean;
  latency_ms: number;
  endpoint: string;
  model: string;
  reply: string | null;
  error: string | null;
  enable_thinking_disabled?: boolean;
  checkedAt: string;
}

interface FeedbackHistoryItem {
  seq: number;
  id: string;
  createdAt: string;
  category: string;
  rating: number;
  message: string;
  entry_hash: string;
}

interface InsideOutTreeResponse {
  ok: boolean;
  cycles_logged: number;
  chain_valid: boolean;
  recent_cycles: Array<{
    seq: number;
    id: string;
    ts: string;
    stage: string;
    delta_coherence: number;
    irreversible: boolean;
    omega7834_approved: boolean;
    entry_hash: string;
  }>;
}

export const MobileNodeS20Panel: React.FC<MobileNodeS20PanelProps> = ({
  telemetry,
  isMobileMode,
  onToggleMobileMode,
  isOmarchyShell,
  onOpenThreeDLab,
}) => {
  const [probingEngine, setProbingEngine] = useState<string | null>(null);
  const [probeResults, setProbeResults] = useState<Record<string, ProbeResult>>({});
  const [savingEngine, setSavingEngine] = useState(false);
  const [setupMessage, setSetupMessage] = useState<string | null>(null);

  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [feedbackCategory, setFeedbackCategory] = useState('mobilnod');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackHistory, setFeedbackHistory] = useState<FeedbackHistoryItem[]>([]);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const [insideOutData, setInsideOutData] = useState<InsideOutTreeResponse | null>(null);
  const [cycleIrreversible, setCycleIrreversible] = useState(false);
  const [omegaApproved, setOmegaApproved] = useState(false);
  const [cycleNotice, setCycleNotice] = useState<string | null>(null);
  const [runningCycle, setRunningCycle] = useState(false);

  const loadAuxData = useCallback(async () => {
    try {
      const [fbRes, ioRes] = await Promise.all([
        fetch('/api/odinos/feedback/history?limit=6'),
        fetch('/api/odinos/inside-out/tree'),
      ]);
      if (fbRes.ok) {
        const fbJson = (await fbRes.json()) as { items?: FeedbackHistoryItem[] };
        setFeedbackHistory(Array.isArray(fbJson.items) ? fbJson.items : []);
      }
      if (ioRes.ok) {
        const ioJson = (await ioRes.json()) as InsideOutTreeResponse;
        setInsideOutData(ioJson);
      }
    } catch {
      // Handled by main telemetry status
    }
  }, []);

  useEffect(() => {
    void loadAuxData();
  }, [loadAuxData]);

  const handleTestLlm = async (engine: EngineCatalogItem) => {
    setProbingEngine(engine.id);
    try {
      const res = await fetch('/api/odinos/node/test-llm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          engine: engine.id,
          model: telemetry.architecture?.active_llm_setup.selectedModels[engine.id] || engine.defaultModel,
        }),
      });
      const json = (await res.json()) as ProbeResult;
      setProbeResults((prev) => ({
        ...prev,
        [engine.id]: {
          ...json,
          checkedAt: new Date().toLocaleTimeString('sv-SE', { hour12: false }),
        },
      }));
      telemetry.refresh();
    } catch (err) {
      setProbeResults((prev) => ({
        ...prev,
        [engine.id]: {
          engine: engine.id,
          ok: false,
          reachable: false,
          latency_ms: 0,
          endpoint: engine.baseUrl,
          model: engine.defaultModel,
          reply: null,
          error: err instanceof Error ? err.message : 'Kunde inte köra nodprobe.',
          checkedAt: new Date().toLocaleTimeString('sv-SE', { hour12: false }),
        },
      }));
    } finally {
      setProbingEngine(null);
    }
  };

  const handleSetDefaultEngine = async (engineId: EngineCatalogItem['id']) => {
    setSavingEngine(true);
    setSetupMessage(null);
    try {
      const res = await fetch('/api/odinos/llm-setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ defaultEngine: engineId }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setSetupMessage(json.error || 'Kunde inte spara defaultEngine.');
      } else {
        setSetupMessage(`Aktiv defaultEngine uppdaterad till "${engineId}" (Ajax enable_thinking: false låst).`);
        telemetry.refresh();
      }
    } catch {
      setSetupMessage('Nätverksfel vid sparande av LLM-setup.');
    } finally {
      setSavingEngine(false);
    }
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackMsg.trim()) return;
    setSubmittingFeedback(true);
    setFeedbackNotice(null);
    try {
      const res = await fetch('/api/odinos/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: feedbackCategory,
          rating: feedbackRating,
          message: feedbackMsg.trim(),
          tab: 'mobilnod',
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; entry?: { seq: number; entry_hash: string } };
      if (!res.ok || !json.ok) {
        setFeedbackNotice(json.error || 'Kunde inte spara feedback.');
      } else {
        setFeedbackMsg('');
        setFeedbackNotice(
          `Sparad i SHA-256-loggen (seq #${json.entry?.seq ?? '?'}, hash ${json.entry?.entry_hash?.slice(0, 12) ?? ''}…).`
        );
        void loadAuxData();
      }
    } catch {
      setFeedbackNotice('Offline: kunde inte skicka feedback.');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const handleRunInsideOutCycle = async () => {
    setRunningCycle(true);
    setCycleNotice(null);
    try {
      const res = await fetch('/api/odinos/inside-out/cycle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          stage: isMobileMode ? 's20-mobile-harmonic-pass' : 'host-3-6-9-12-pass',
          irreversible: cycleIrreversible,
          omega7834_approved: omegaApproved,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: string;
        cycle?: { seq: number; delta_coherence: number; entry_hash: string };
      };
      if (!res.ok || !json.ok) {
        setCycleNotice(json.error || 'Cykel avvisad av konstitutionellt lås.');
      } else {
        setCycleNotice(
          `Cykel #${json.cycle?.seq} loggad (+${json.cycle?.delta_coherence} Δ-koherens [DER], hash ${json.cycle?.entry_hash.slice(0, 10)}…).`
        );
        void loadAuxData();
        telemetry.refresh();
      }
    } catch {
      setCycleNotice('Offline: kunde inte köra Inside-Out-cykel.');
    } finally {
      setRunningCycle(false);
    }
  };

  const arch = telemetry.architecture;
  const eye = telemetry.odinsEye;
  const orch = telemetry.orchestra;

  return (
    <div className="space-y-4 text-slate-100">
      {/* Header strip */}
      <section className="rounded-xl border border-slate-800/90 bg-slate-950/90 p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono text-cyan-300">
              <Smartphone className="h-3.5 w-3.5" />
              <span>ODENOS-V1.1 · HOST + MOBILNOD S20 (TERMUX)</span>
              <span className="border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] text-emerald-300">
                open_access: true
              </span>
              <span className="border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-300">
                assigns_est: false · software_test
              </span>
              {isOmarchyShell && (
                <span className="border border-amber-500/40 bg-amber-500/10 px-1.5 py-0.5 text-[10px] text-amber-300">
                  shell=omarchy (read-only)
                </span>
              )}
            </div>
            <h2 className="mt-1.5 text-lg font-semibold tracking-tight text-white">
              Live-arkitektur, Odins Öga &amp; Orchestra SHA-256-logg
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Enhetlig Host (:3000) och Mobilnod S20-drift (<code className="text-slate-200">server.cjs + dist/</code>).
              Alla simulerade värden märks <code className="text-amber-300">[DER]</code>/<code className="text-cyan-300">[SYM]</code>;
              endast verifierade fil- och nodmätningar märks <code className="text-emerald-300">[EST]</code>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleMobileMode}
              className={`rounded-lg border px-3 py-1.5 text-xs font-mono transition ${
                isMobileMode
                  ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-200'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
              }`}
            >
              {isMobileMode ? 'Mobilläge: PÅ (?mobile=1)' : 'Mobilläge: AV'}
            </button>
            <button
              type="button"
              onClick={onOpenThreeDLab}
              className="rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-mono text-emerald-200 hover:bg-emerald-500/20"
            >
              Öppna 3D-Lab →
            </button>
            <button
              type="button"
              onClick={telemetry.refresh}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-mono text-slate-200 hover:border-cyan-500/60"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Uppdatera
            </button>
          </div>
        </div>

        {telemetry.errorMessage && (
          <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-500/40 bg-amber-950/30 px-3 py-2 text-xs text-amber-200">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
            <span>{telemetry.errorMessage}</span>
          </div>
        )}
      </section>

      {/* Top Grid: Host WebOS + Mobile Node S20 + Odins Öga */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Host WebOS */}
        <article className="rounded-xl border border-slate-800 bg-slate-950/85 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-300">
              <Server className="h-4 w-4" />
              <span>HOST WEBOS · ODENOS-V1.1</span>
            </div>
            <span className="border border-emerald-500/40 bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[10px] text-emerald-300">
              {arch ? '[EST] ONLINE' : telemetry.status.toUpperCase()}
            </span>
          </div>

          <dl className="mt-3 space-y-2 text-xs font-mono">
            <div className="flex justify-between gap-2 border-b border-slate-800/80 pb-1.5">
              <dt className="text-slate-400">Localhost</dt>
              <dd className="text-slate-100">{arch?.host_webos.local_url ?? 'http://127.0.0.1:3000'}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-800/80 pb-1.5">
              <dt className="text-slate-400">Host LAN</dt>
              <dd className="text-slate-100">{arch?.host_webos.lan_url ?? 'http://10.10.10.16:3000'}</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-800/80 pb-1.5">
              <dt className="text-slate-400">Runtime</dt>
              <dd className="text-cyan-300">
                {arch ? `${arch.runtime.bundle_mode} · ${arch.runtime.node} (${arch.runtime.uptime_s}s)` : '—'}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-800/80 pb-1.5">
              <dt className="text-slate-400">Core Repo</dt>
              <dd className="text-slate-200">{arch?.core_repo_cli.repo_path ?? '~/Work/VR-ASI-CO-OdenOS'}</dd>
            </div>
            <div>
              <dt className="text-slate-400">CLI (~/.local/bin/)</dt>
              <dd className="mt-1 flex flex-wrap gap-1">
                {(arch?.core_repo_cli.commands ?? ['odenos-grok', 'odenos-grok-build', 'odenos-grok-bot', 'odenos-grok-inject']).map((cmd) => (
                  <span key={cmd} className="border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] text-slate-200">
                    {cmd}
                  </span>
                ))}
              </dd>
            </div>
          </dl>
        </article>

        {/* Mobilnod S20 (Termux) */}
        <article className="rounded-xl border border-slate-800 bg-slate-950/85 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
              <Wifi className="h-4 w-4" />
              <span>MOBILNOD S20 (TERMUX)</span>
            </div>
            <span className="border border-cyan-500/40 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-200">
              10.10.10.10
            </span>
          </div>

          <dl className="mt-3 space-y-2 text-xs font-mono">
            <div className="flex justify-between gap-2 border-b border-slate-800/80 pb-1.5">
              <dt className="text-slate-400">:3000 WebOS</dt>
              <dd className="text-slate-100">server.cjs + dist/</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-800/80 pb-1.5">
              <dt className="text-slate-400">:8080 → :8179</dt>
              <dd className="text-emerald-300">gemma-4-E2B (4096 ctx)</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-800/80 pb-1.5">
              <dt className="text-slate-400">:8178 Native UI</dt>
              <dd className="text-slate-200">odenos_mobile_ui.py</dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-slate-800/80 pb-1.5">
              <dt className="text-slate-400">ADB Wi-Fi</dt>
              <dd className="text-slate-200">10.10.10.10:5555</dd>
            </div>
            <div>
              <dt className="text-slate-400">Snabblägen (URL-parametrar)</dt>
              <dd className="mt-1 flex flex-wrap gap-1.5">
                {['?tab=mobilnod', '?mobile=1', '?shell=omarchy'].map((q) => (
                  <a
                    key={q}
                    href={q}
                    className="border border-cyan-500/30 bg-cyan-950/40 px-1.5 py-0.5 text-[10px] text-cyan-200 hover:border-cyan-400"
                  >
                    {q}
                  </a>
                ))}
              </dd>
            </div>
          </dl>
        </article>

        {/* Odins Öga 5/5 Gates */}
        <article className="rounded-xl border border-slate-800 bg-slate-950/85 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono text-amber-300">
              <Activity className="h-4 w-4" />
              <span>ODINS ÖGA · 5/5 GATES</span>
            </div>
            <span
              className={`border px-1.5 py-0.5 font-mono text-[10px] ${
                eye?.epistemic_tag === '[EST]'
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-amber-500/50 bg-amber-500/15 text-amber-200'
              }`}
            >
              {eye ? `${eye.epistemic_tag} · ${eye.gates_passed}/${eye.gates_total}` : 'LADDAR'}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-xs">
            <div className="rounded border border-slate-800 bg-slate-900/70 p-2">
              <div className="text-[10px] text-slate-400">r0 Filter</div>
              <div className="text-sm font-semibold text-white">{eye ? eye.r0.toFixed(3) : '—'}</div>
            </div>
            <div className="rounded border border-slate-800 bg-slate-900/70 p-2">
              <div className="text-[10px] text-slate-400">Ω1766 / Π1772</div>
              <div className="text-sm font-semibold text-cyan-200">
                {eye ? `${eye.omega1766} / ${eye.pi1772}` : '—'}
              </div>
            </div>
            <div className="rounded border border-slate-800 bg-slate-900/70 p-2">
              <div className="text-[10px] text-slate-400">RF Balans</div>
              <div className="text-sm font-semibold text-emerald-300">{eye?.rf_ratio ?? '1:1'}</div>
            </div>
            <div className="rounded border border-slate-800 bg-slate-900/70 p-2">
              <div className="text-[10px] text-slate-400">Bärvåg / r²</div>
              <div className="text-sm font-semibold text-amber-200">
                {eye ? `${eye.carrier_hz.toFixed(1)} Hz · ${eye.contraction_r2}` : '—'}
              </div>
            </div>
          </div>

          <div className="mt-2.5 space-y-1">
            {(eye?.gates ?? []).map((g) => (
              <div key={g.id} className="flex items-center justify-between text-[11px] font-mono">
                <span className="flex items-center gap-1.5 text-slate-300">
                  <CheckCircle2
                    className={`h-3.5 w-3.5 ${g.passed ? 'text-emerald-400' : 'text-rose-400'}`}
                  />
                  {g.label}
                </span>
                <span className="text-slate-400">{g.value}</span>
              </div>
            ))}
          </div>
        </article>
      </div>

      {/* Local LLM Engines & Probe Controls */}
      <section className="rounded-xl border border-slate-800 bg-slate-950/85 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
            <Cpu className="h-4 w-4" />
            <span>LOKALA LLM-MOTORER &amp; NODPROBER (ALLOWLISTAD HOST/LAN)</span>
          </div>
          <div className="font-mono text-[11px] text-slate-400">
            defaultEngine:{' '}
            <span className="text-emerald-300">{arch?.active_llm_setup.defaultEngine ?? 'ajax'}</span> ·
            Ajax enable_thinking: <span className="text-amber-300">false</span>
          </div>
        </div>

        {setupMessage && (
          <div className="mt-2 rounded border border-cyan-500/30 bg-cyan-950/30 px-2.5 py-1.5 text-xs text-cyan-200">
            {setupMessage}
          </div>
        )}

        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          {(arch?.engines ?? []).map((eng) => {
            const isDefault = arch?.active_llm_setup.defaultEngine === eng.id;
            const probe = probeResults[eng.id];
            const isProbing = probingEngine === eng.id;
            return (
              <div
                key={eng.id}
                className={`rounded-lg border p-3 ${
                  isDefault
                    ? 'border-emerald-500/50 bg-emerald-950/15'
                    : 'border-slate-800 bg-slate-900/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-white">{eng.label}</span>
                  <span className="border border-slate-700 bg-slate-950 px-1.5 py-0.5 font-mono text-[10px] text-cyan-300">
                    {eng.tier}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-slate-400">{eng.role}</p>
                <div className="mt-2 font-mono text-[11px] text-slate-300">{eng.baseUrl}</div>
                <div className="mt-1 truncate font-mono text-[10px] text-slate-400">
                  Modell: {arch?.active_llm_setup.selectedModels[eng.id] || eng.defaultModel}
                </div>
                {eng.forceDisableThinking && (
                  <div className="mt-1 font-mono text-[10px] text-amber-300">
                    chat_template_kwargs.enable_thinking = false
                  </div>
                )}

                <div className="mt-3 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isProbing}
                    onClick={() => void handleTestLlm(eng)}
                    className="flex-1 rounded border border-cyan-500/40 bg-cyan-500/10 px-2 py-1 font-mono text-[11px] text-cyan-200 hover:bg-cyan-500/20 disabled:opacity-50"
                  >
                    {isProbing ? 'Testar…' : 'Testa LLM-nod'}
                  </button>
                  <button
                    type="button"
                    disabled={savingEngine || isDefault}
                    onClick={() => void handleSetDefaultEngine(eng.id)}
                    className="rounded border border-slate-700 bg-slate-950 px-2 py-1 font-mono text-[11px] text-slate-300 hover:border-emerald-500/60 disabled:opacity-45"
                  >
                    {isDefault ? 'Aktiv' : 'Sätt default'}
                  </button>
                </div>

                {probe && (
                  <div
                    className={`mt-2.5 rounded border p-2 font-mono text-[10px] ${
                      probe.ok
                        ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-200'
                        : 'border-rose-500/40 bg-rose-950/30 text-rose-200'
                    }`}
                  >
                    <div className="flex justify-between">
                      <span>{probe.ok ? '[EST] SVARADE' : '[EST] OFFLINE'}</span>
                      <span>
                        {probe.latency_ms} ms · {probe.checkedAt}
                      </span>
                    </div>
                    <div className="mt-1 break-words text-slate-200">
                      {probe.ok ? probe.reply : probe.error}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Orchestra Ledger + Inside-Out + Feedback */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Orchestra SHA-256 Ledger */}
        <article className="rounded-xl border border-slate-800 bg-slate-950/85 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono text-emerald-300">
              <Database className="h-4 w-4" />
              <span>ORCHESTRA SHA-256 LEDGER</span>
            </div>
            <span
              className={`border px-1.5 py-0.5 font-mono text-[10px] ${
                orch?.chain.valid
                  ? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
                  : 'border-rose-500/50 bg-rose-500/15 text-rose-300'
              }`}
            >
              {orch?.chain.valid ? 'KEDJA OK [EST]' : 'KEDJEFEL'}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-xs">
            <div className="rounded border border-slate-800 bg-slate-900/70 p-2">
              <div className="text-[10px] text-slate-400">Sparade molntokens</div>
              <div className="text-base font-semibold text-emerald-300">
                {orch ? orch.total_saved_cloud_tokens.toLocaleString('sv-SE') : '0'}
              </div>
            </div>
            <div className="rounded border border-slate-800 bg-slate-900/70 p-2">
              <div className="text-[10px] text-slate-400">Verifierade poster</div>
              <div className="text-base font-semibold text-white">{orch?.chain.checked ?? 0}</div>
            </div>
          </div>

          <div className="mt-2.5 grid grid-cols-4 gap-1.5 font-mono text-[10px]">
            {(['T0', 'T1', 'T2', 'T3'] as const).map((tier) => (
              <div key={tier} className="rounded border border-slate-800 bg-slate-900/50 p-1.5 text-center">
                <div className="text-cyan-300">{tier}</div>
                <div className="text-white">{orch?.tiers[tier]?.saved_cloud_tokens ?? 0} tok</div>
                <div className="text-slate-500">{orch?.tiers[tier]?.calls ?? 0} anrop</div>
              </div>
            ))}
          </div>

          <div className="mt-2.5 truncate font-mono text-[10px] text-slate-400">
            head_hash: <span className="text-slate-200">{orch?.chain.head_hash.slice(0, 24) ?? '—'}…</span>
          </div>

          <div className="mt-2 max-h-36 space-y-1 overflow-y-auto pr-1 font-mono text-[10px]">
            {(orch?.recent_events ?? []).slice(0, 5).map((ev) => (
              <div key={ev.seq} className="flex items-center justify-between border-b border-slate-800/70 pb-1">
                <span className="truncate text-slate-300">
                  #{ev.seq} {ev.tier} · {ev.action}
                </span>
                <span className="shrink-0 text-emerald-300">+{ev.saved_cloud_tokens}</span>
              </div>
            ))}
          </div>
        </article>

        {/* Inside-Out Tree & Ω7834 Gate */}
        <article className="rounded-xl border border-slate-800 bg-slate-950/85 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-300">
              <GitBranch className="h-4 w-4" />
              <span>INSIDE-OUT CYKEL &amp; Ω7834-LÅS</span>
            </div>
            <span className="border border-cyan-500/40 bg-cyan-500/10 px-1.5 py-0.5 font-mono text-[10px] text-cyan-200">
              [DER] / [SYM]
            </span>
          </div>

          <p className="mt-2 text-xs text-slate-400">
            Kör en spårbar 3–6–9–12-cykel till <code className="text-slate-200">workspace-data/inside_out_cycles.jsonl</code>.
            Oåterkalleliga steg spärras tills mänsklig <code className="text-amber-300">Ω7834</code>-signering markeras.
          </p>

          <div className="mt-3 space-y-2 rounded-lg border border-slate-800 bg-slate-900/60 p-2.5 text-xs">
            <label className="flex items-center gap-2 text-slate-300">
              <input
                type="checkbox"
                checked={cycleIrreversible}
                onChange={(e) => setCycleIrreversible(e.target.checked)}
                className="rounded border-slate-600 bg-slate-950"
              />
              Markera cykel som oåterkallelig (kräver Ω7834)
            </label>
            <label className="flex items-center gap-2 text-amber-200">
              <input
                type="checkbox"
                checked={omegaApproved}
                onChange={(e) => setOmegaApproved(e.target.checked)}
                className="rounded border-amber-500 bg-slate-950"
              />
              <Lock className="h-3.5 w-3.5" />
              Mänskligt Ω7834-godkännande (signer_U)
            </label>
          </div>

          <button
            type="button"
            disabled={runningCycle}
            onClick={() => void handleRunInsideOutCycle()}
            className="mt-3 w-full rounded-lg border border-cyan-500/40 bg-cyan-500/15 px-3 py-1.5 font-mono text-xs text-cyan-100 hover:bg-cyan-500/25 disabled:opacity-50"
          >
            {runningCycle ? 'Kör cykel…' : 'Kör Inside-Out-cykel'}
          </button>

          {cycleNotice && (
            <div className="mt-2 rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 font-mono text-[11px] text-slate-200">
              {cycleNotice}
            </div>
          )}

          <div className="mt-2.5 font-mono text-[10px] text-slate-400">
            Loggade cykler: <span className="text-white">{insideOutData?.cycles_logged ?? 0}</span> · Kedja:{' '}
            <span className={insideOutData?.chain_valid ? 'text-emerald-300' : 'text-amber-300'}>
              {insideOutData?.chain_valid ? 'OK' : '—'}
            </span>
          </div>
        </article>

        {/* Append-Only Feedback */}
        <article className="rounded-xl border border-slate-800 bg-slate-950/85 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-xs font-mono text-amber-300">
              <MessageSquarePlus className="h-4 w-4" />
              <span>OPERATÖRSFEEDBACK (APPEND-ONLY)</span>
            </div>
            <span className="font-mono text-[10px] text-slate-400">
              {feedbackHistory.length} senaste
            </span>
          </div>

          <form onSubmit={handleSubmitFeedback} className="mt-2.5 space-y-2">
            <div className="flex gap-2">
              <select
                value={feedbackCategory}
                onChange={(e) => setFeedbackCategory(e.target.value)}
                className="flex-1 rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-xs text-slate-100"
              >
                <option value="mobilnod">mobilnod</option>
                <option value="3d-lab">3d-lab</option>
                <option value="ajax-llm">ajax-llm</option>
                <option value="odins-eye">odins-eye</option>
              </select>
              <select
                value={feedbackRating}
                onChange={(e) => setFeedbackRating(Number(e.target.value))}
                className="w-24 rounded border border-slate-700 bg-slate-900 px-2 py-1 font-mono text-xs text-slate-100"
              >
                {[5, 4, 3, 2, 1].map((n) => (
                  <option key={n} value={n}>
                    Betyg {n}/5
                  </option>
                ))}
              </select>
            </div>
            <textarea
              value={feedbackMsg}
              onChange={(e) => setFeedbackMsg(e.target.value)}
              rows={2}
              maxLength={2000}
              placeholder="Anteckning för workspace-data/feedback.jsonl…"
              className="w-full rounded border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500"
            />
            <button
              type="submit"
              disabled={submittingFeedback || !feedbackMsg.trim()}
              className="w-full rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 font-mono text-xs text-amber-100 hover:bg-amber-500/25 disabled:opacity-50"
            >
              {submittingFeedback ? 'Sparar…' : 'Logga feedback (SHA-256)'}
            </button>
          </form>

          {feedbackNotice && (
            <div className="mt-2 rounded border border-emerald-500/30 bg-emerald-950/30 px-2 py-1 font-mono text-[10px] text-emerald-200">
              {feedbackNotice}
            </div>
          )}

          {feedbackHistory.length > 0 && (
            <div className="mt-2.5 max-h-28 space-y-1 overflow-y-auto pr-1 text-[11px]">
              {feedbackHistory.slice(0, 4).map((item) => (
                <div key={item.seq} className="border-b border-slate-800/70 pb-1">
                  <div className="flex justify-between font-mono text-[10px] text-slate-400">
                    <span>
                      #{item.seq} [{item.category}] {item.rating}/5
                    </span>
                    <span>{item.entry_hash.slice(0, 8)}…</span>
                  </div>
                  <div className="truncate text-slate-200">{item.message}</div>
                </div>
              ))}
            </div>
          )}
        </article>
      </div>

      {/* Constitutional Provenance Footer */}
      <footer className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800/90 bg-slate-950/90 px-4 py-2.5 font-mono text-[11px] text-slate-400">
        <div className="flex flex-wrap items-center gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-400" />
          <span className="text-slate-200">
            {arch?.constitution.provenance ?? '[T€@X™][+VLFBERH+TW>™][AΩTW]'}
          </span>
          <span>· signer_U ≠ signer_G ≠ signer_A</span>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1 text-slate-300">
            <Terminal className="h-3.5 w-3.5 text-cyan-400" />
            shadow_state: false · open_access: true
          </span>
          <span>
            Senast synkad:{' '}
            {telemetry.lastUpdatedAt
              ? new Date(telemetry.lastUpdatedAt).toLocaleTimeString('sv-SE', { hour12: false })
              : '—'}
          </span>
        </div>
      </footer>
    </div>
  );
};
