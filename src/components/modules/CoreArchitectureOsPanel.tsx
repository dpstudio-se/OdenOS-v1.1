import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  Cpu,
  ExternalLink,
  FolderOpen,
  Layers,
  Network,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Terminal,
  Zap,
} from 'lucide-react';
import { OdinKernelState } from '../../engine/modules/odinOsKernelModule';
import { DerivedPhysicsState } from '../../engine/physicsDerivations';
import { SystemTask } from '../../engine/taskScheduler';
import {
  Eta7834FeedbackState,
  InvariantMetrics,
  OdinAppId,
} from '../../types/omega7834';

interface CoreArchitectureApiResponse {
  ok: boolean;
  schema: string;
  timestamp_utc: string;
  provenance: string;
  open_access: boolean;
  shadow_state: boolean;
  assigns_est: boolean;
  anchors: {
    carrier_hz: number;
    frame_ms: number;
    crystal_hz: number;
    native_operator_hz: number;
    dna_junk_hz: number;
  };
  node_mesh?: {
    connected: boolean;
    mode?: string;
    mobile_node_url: string;
    mobile_native_ui_url?: string;
    mobile_native_up?: boolean;
    wifi_adb_target?: string;
    wifi_adb_connected?: boolean;
    mirage_22mb_ready?: boolean;
    arm64_asm_llm_ready?: boolean;
    mobile_node_models: string[];
    mobile_node_latency_ms: number | null;
    primary_llm_route: string;
  };
  services: {
    webos_3000: { up: boolean; url: string };
    llmasm_8092: { up: boolean; url: string };
    local_ollama_11434: { up: boolean; url: string };
    mobile_node_10_10_10_10?: {
      up: boolean;
      url: string;
      latency_ms: number | null;
      models: string[];
    };
    mobile_native_8178: { up: boolean; url: string };
  };
  workload: {
    status: string;
    progress_pct: number | null;
    completed_tasks: number | null;
    total_tasks: number | null;
  };
  open_feedback_events: number;
  layers: Array<{
    id: string;
    name: string;
    subtitle: string;
    status: string;
    metrics: string[];
  }>;
}

export interface CoreArchitectureOsPanelProps {
  kernel: OdinKernelState;
  metrics: InvariantMetrics;
  physics: DerivedPhysicsState;
  eta7834: Eta7834FeedbackState;
  tasks: SystemTask[];
  enabledSkillCount: number;
  totalSkillCount: number;
  enabledSwarmCount: number;
  totalSwarmCount: number;
  onOpenApp: (id: OdinAppId) => void;
  onTriggerDrift: () => void;
  onTriggerHeal: () => void;
  onForceReprioritize: () => void;
}

export const CoreArchitectureOsPanel: React.FC<CoreArchitectureOsPanelProps> = ({
  kernel,
  metrics,
  physics,
  eta7834,
  tasks,
  enabledSkillCount,
  totalSkillCount,
  enabledSwarmCount,
  totalSwarmCount,
  onOpenApp,
  onTriggerDrift,
  onTriggerHeal,
  onForceReprioritize,
}) => {
  const [liveArch, setLiveArch] = useState<CoreArchitectureApiResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedLayerId, setSelectedLayerId] = useState<string>('L0');
  const [nodeTestBusy, setNodeTestBusy] = useState<boolean>(false);
  const [nodeTestResult, setNodeTestResult] = useState<string>('');

  const handleTestMobileNodeLlm = useCallback(async () => {
    setNodeTestBusy(true);
    setNodeTestResult('Pingar 10.10.10.10:8080 (default)…');
    try {
      const resp = await fetch('/api/odinos/node/test-llm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'default' }),
      });
      const data = (await resp.json()) as {
        ok?: boolean;
        reply?: string;
        wall_ms?: number;
        model?: string;
        error?: string;
      };
      if (data.ok) {
        setNodeTestResult(`[OK · ${data.model} · ${data.wall_ms ?? 0} ms] ${data.reply ?? ''}`);
      } else {
        setNodeTestResult(`[FEL] ${data.error ?? 'Kunde inte nå 10.10.10.10:8080'}`);
      }
    } catch (err) {
      setNodeTestResult(`[FEL] ${err instanceof Error ? err.message : String(err)}`);
    } finally {
      setNodeTestBusy(false);
    }
  }, []);

  const fetchArchitecture = useCallback(async () => {
    setLoading(true);
    try {
      const resp = await fetch('/api/odinos/core-architecture', { cache: 'no-store' });
      if (resp.ok) {
        const data = (await resp.json()) as CoreArchitectureApiResponse;
        setLiveArch(data);
      }
    } catch {
      // Keep live in-browser kernel telemetry visible even if backend poll fails
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchArchitecture();
    const timer = window.setInterval(() => {
      void fetchArchitecture();
    }, 15000);
    return () => window.clearInterval(timer);
  }, [fetchArchitecture]);

  const activeTasksCount = tasks.filter((t) => t.status === 'Aktiv').length;
  const totalMemMb = kernel.processes.reduce((sum, p) => sum + p.memMb, 0);
  const totalCpuPct = kernel.processes.reduce((sum, p) => sum + p.cpuPct, 0);

  const layers = liveArch?.layers ?? [
    {
      id: 'L0',
      name: 'Mobile Host & USB Bridge',
      subtitle: 'Samsung S20 (arm64-v8a) · Android 16 · Termux / KernelSU Next',
      status: 'ACTIVE',
      metrics: ['adb reverse :3000 / :8092', 'Termux Py 3.14.11', 'Local LLM :11434'],
    },
    {
      id: 'L1',
      name: 'Quadralith Ring-3 Core & MEMRAM',
      subtitle: 'VR-ASI-CO-OdenOS · 5-Gate Audit · .secrets 0700',
      status: 'VERIFIED_DER',
      metrics: ['Ω1766 · Ω1765 · Φ1765 · Φ1766 · TORIC_V4', 'Self-Eval 6/6', 'TF 1766 open=True'],
    },
    {
      id: 'L2',
      name: 'OdenOS v1.1 Kernel & Η7834 Scheduler',
      subtitle: '32,768 Hz → 1024 Hz → 8.000 Hz · .dna_minne VFS',
      status: 'ACTIVE',
      metrics: [`${kernel.processes.length} Kärnprocesser`, `${kernel.files.length} VFS-filer`, `k=${eta7834.targetClusterCount} kluster`],
    },
    {
      id: 'L3',
      name: 'Multi-LLM AI Fabric & Swarm',
      subtitle: 'Angelica (M_L) · Emilia (M_R) · Odin’s Eye Verifier',
      status: 'ONLINE',
      metrics: [`Skills ${enabledSkillCount}/${totalSkillCount}`, `Swarm ${enabledSwarmCount}/${totalSwarmCount}`, 'TF 1766 open=True'],
    },
  ];

  const layerTone = (id: string) => {
    switch (id) {
      case 'L0':
        return 'border-amber-500/40 text-amber-300 bg-amber-500/10';
      case 'L1':
        return 'border-emerald-500/40 text-emerald-300 bg-emerald-500/10';
      case 'L2':
        return 'border-cyan-500/40 text-cyan-300 bg-cyan-500/10';
      default:
        return 'border-violet-400/40 text-violet-300 bg-violet-500/10';
    }
  };

  return (
    <div className="flex flex-col h-full gap-3 overflow-y-auto pr-0.5 text-slate-100">
      {/* Hero Banner */}
      <section className="rounded-lg border border-cyan-500/35 bg-gradient-to-br from-[#111927] via-[#0D1320] to-[#0A0E16] p-3.5 space-y-3 shrink-0">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-mono uppercase tracking-wider text-cyan-300">
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span>OdenOS v1.1 · Core Architecture &amp; Mobile OS</span>
            </div>
            <h2 className="text-base font-semibold text-slate-50 mt-1">
              Samsung S20 × Quadralith Ψ-Core
            </h2>
            <p className="text-[11px] font-mono text-slate-400 mt-0.5">
              {liveArch?.provenance ?? '[T€@X™][+VLFBERH+TW>™][AΩTW]'} · TF 1766 open=True
            </p>
          </div>
          <button
            type="button"
            onClick={() => void fetchArchitecture()}
            disabled={loading}
            aria-label="Uppdatera arkitekturstatus"
            className="mobile-touch-target inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#111620] border border-[#263247] text-xs font-mono text-cyan-300 hover:border-cyan-400/60 disabled:opacity-50 cursor-pointer shrink-0"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Uppdatera</span>
          </button>
        </div>

        {/* 4 Compact Live OS Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono tabular-nums">
          <div className="rounded-md bg-[#080B10]/90 border border-[#1E2636] p-2">
            <div className="text-[10px] text-slate-400 uppercase">Koherens r(t)</div>
            <div className="text-sm font-semibold text-emerald-400 mt-0.5">
              {(metrics.orderParameterR * 100).toFixed(1)}%
            </div>
          </div>
          <div className="rounded-md bg-[#080B10]/90 border border-[#1E2636] p-2">
            <div className="text-[10px] text-slate-400 uppercase">Bärvåg / Puls</div>
            <div className="text-sm font-semibold text-cyan-300 mt-0.5">
              {kernel.schedulerPulseHz.toFixed(2)} Hz
            </div>
          </div>
          <div className="rounded-md bg-[#080B10]/90 border border-[#1E2636] p-2">
            <div className="text-[10px] text-slate-400 uppercase">Ω_Z / Scale</div>
            <div className="text-sm font-semibold text-amber-300 mt-0.5">
              {physics.angelicaQuadralith.phaseImpedanceOmegaZ.toFixed(3)} · {physics.governanceScaleLock.totalScaleLockScore}/10
            </div>
          </div>
          <div className="rounded-md bg-[#080B10]/90 border border-[#1E2636] p-2">
            <div className="text-[10px] text-slate-400 uppercase">Kärna / Kluster</div>
            <div className="text-sm font-semibold text-slate-100 mt-0.5">
              {kernel.processes.length} proc · k={eta7834.targetClusterCount}
            </div>
          </div>
        </div>

        {/* Touch-friendly OS Quick Actions */}
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={onTriggerHeal}
            className="mobile-touch-target inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md bg-emerald-500/15 border border-emerald-500/45 text-emerald-300 text-xs font-medium hover:bg-emerald-500/25 cursor-pointer"
          >
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
            <span>Lås 0D</span>
          </button>
          <button
            type="button"
            onClick={onTriggerDrift}
            className="mobile-touch-target inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md bg-amber-500/15 border border-amber-500/45 text-amber-300 text-xs font-medium hover:bg-amber-500/25 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5 shrink-0" />
            <span>Testa Drift</span>
          </button>
          <button
            type="button"
            onClick={onForceReprioritize}
            className="mobile-touch-target inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md bg-cyan-500/15 border border-cyan-500/45 text-cyan-300 text-xs font-medium hover:bg-cyan-500/25 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span>Kö ({activeTasksCount})</span>
          </button>
        </div>
      </section>

      {/* 4-Layer Interactive Core Architecture Stack */}
      <section className="rounded-lg border border-[#1E2636] bg-[#0B0F17] p-3 space-y-2.5 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-300" />
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-200 font-semibold">
              4-Lagers OS-Arkitektur (Tryck på lager)
            </h3>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            32,768 → 1024 → 8 Hz
          </span>
        </div>

        <div className="space-y-2">
          {layers.map((layer) => {
            const isSelected = selectedLayerId === layer.id;
            return (
              <button
                key={layer.id}
                type="button"
                aria-expanded={isSelected}
                onClick={() => setSelectedLayerId(layer.id)}
                className={`w-full text-left rounded-lg border p-3 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#121A28] border-cyan-500/55'
                    : 'bg-[#080B10] border-[#1E2636] hover:border-slate-600'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`px-1.5 py-0.5 rounded border text-[10px] font-mono font-bold shrink-0 ${layerTone(layer.id)}`}
                    >
                      {layer.id}
                    </span>
                    <span className="text-xs sm:text-sm font-semibold text-slate-100">
                      {layer.name}
                    </span>
                  </div>
                  <span className="text-[10px] font-mono text-emerald-400 shrink-0">
                    ● {layer.status}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">{layer.subtitle}</p>
                {isSelected && (
                  <div className="flex flex-wrap gap-1.5 mt-2.5 pt-2 border-t border-[#1E2636]">
                    {layer.metrics.map((m) => (
                      <span
                        key={m}
                        className="px-2 py-0.5 rounded bg-[#0B0E14] border border-[#243045] text-[10px] font-mono text-cyan-200"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Services & Subsystem Ports */}
      <section className="rounded-lg border border-[#1E2636] bg-[#0B0F17] p-3 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-200 font-semibold">
              Aktiva Kärntjänster &amp; Noder
            </h3>
          </div>
          <span className="text-[10px] font-mono text-slate-400">
            CPU {totalCpuPct.toFixed(1)}% · {totalMemMb} MB
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-xs">
          {[
            {
              label: 'S20 Nod-LLM (10.10.10.10:8080)',
              up: liveArch?.services.mobile_node_10_10_10_10?.up ?? false,
              detail: liveArch?.services.mobile_node_10_10_10_10?.up
                ? `PRIMÄR · ${liveArch.services.mobile_node_10_10_10_10.models.length} modeller · ${liveArch.services.mobile_node_10_10_10_10.latency_ms ?? 0} ms`
                : 'Väntar på 10.10.10.10:8080',
            },
            {
              label: 'OdenOS WebOS (:3000)',
              up: liveArch?.services.webos_3000.up ?? true,
              detail: 'React/Express · USB & LAN',
            },
            {
              label: 'Oden asm-llm (:8092)',
              up: liveArch?.services.llmasm_8092.up ?? false,
              detail: 'Kärn-inferens via USB',
            },
            {
              label: 'S20 Native + Mirage 22MB + ARM64 asm-llm',
              up: liveArch?.services.mobile_native_8178.up ?? false,
              detail: liveArch?.node_mesh
                ? `${liveArch.node_mesh.mode ?? 'LAN'} · Wi-Fi ADB ${liveArch.node_mesh.wifi_adb_connected ? 'OK' : 'AV'} · Mirage ${liveArch.node_mesh.mirage_22mb_ready ? 'OK' : '—'}`
                : 'http://10.10.10.10:8178',
            },
            {
              label: 'PC Ollama (:11434)',
              up: liveArch?.services.local_ollama_11434.up ?? false,
              detail: 'Reservnod (gemma4/qwen3.5)',
            },
          ].map((svc) => (
            <div
              key={svc.label}
              className="flex items-center justify-between gap-2 rounded-md bg-[#080B10] border border-[#1E2636] px-2.5 py-2"
            >
              <div className="min-w-0">
                <div className="text-slate-100 font-medium text-[11px]">{svc.label}</div>
                <div className="text-[10px] text-slate-400">{svc.detail}</div>
              </div>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 ${
                  svc.up
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/40'
                    : 'bg-slate-800 text-slate-400 border border-slate-700'
                }`}
              >
                {svc.up ? 'LIVE' : 'STANDBY'}
              </span>
            </div>
          ))}
        </div>

        <div className="pt-1 space-y-1.5">
          <button
            type="button"
            disabled={nodeTestBusy}
            onClick={() => void handleTestMobileNodeLlm()}
            className="mobile-touch-target w-full inline-flex items-center justify-center gap-2 px-3 py-2 rounded-md bg-emerald-500/15 border border-emerald-500/45 text-emerald-200 text-xs font-mono font-semibold hover:bg-emerald-500/25 disabled:opacity-50 cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>
              {nodeTestBusy
                ? 'Testar S20 LLM-nod 10.10.10.10:8080…'
                : 'Testa S20 LLM AI Server (10.10.10.10:8080)'}
            </span>
          </button>
          {nodeTestResult && (
            <div className="rounded-md bg-[#080B10] border border-emerald-500/35 px-2.5 py-2 font-mono text-[11px] text-emerald-200">
              {nodeTestResult}
            </div>
          )}
        </div>
      </section>

      {/* Live Kernel Process List */}
      <section className="rounded-lg border border-[#1E2636] bg-[#0B0F17] p-3 space-y-2 shrink-0">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-amber-300" />
            <h3 className="text-xs font-mono uppercase tracking-wider text-slate-200 font-semibold">
              Kärnprocesser (PID-tabell)
            </h3>
          </div>
          <span className="text-[10px] font-mono text-cyan-300">
            {liveArch?.workload.progress_pct != null
              ? `Workload ${liveArch.workload.progress_pct}%`
              : `${kernel.processes.length} aktiva`}
          </span>
        </div>

        <div className="space-y-1.5 font-mono text-[11px] tabular-nums">
          {kernel.processes.map((proc) => (
            <div
              key={proc.pid}
              className="flex items-center justify-between gap-2 rounded bg-[#080B10] border border-[#1E2636] px-2.5 py-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-slate-500">#{proc.pid}</span>
                  <span className="text-slate-100 font-semibold">{proc.name}</span>
                </div>
                <div className="text-[10px] text-slate-400">{proc.subsystem}</div>
              </div>
              <div className="text-right shrink-0">
                <div className="text-cyan-300">{proc.freqDomain}</div>
                <div className="text-[10px] text-emerald-400">
                  {proc.cpuPct.toFixed(1)}% · {proc.memMb}M
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Jump Directly into OS Subsystems */}
      <section className="rounded-lg border border-[#1E2636] bg-[#0B0F17] p-3 space-y-2 shrink-0">
        <h3 className="text-xs font-mono uppercase tracking-wider text-slate-300 font-semibold">
          Öppna OS-moduler
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          <button
            type="button"
            onClick={() => onOpenApp('angelica')}
            className="mobile-touch-target flex items-center gap-2 px-3 py-2 rounded-md bg-[#080B10] border border-[#243045] hover:border-cyan-400/60 text-xs text-cyan-200 cursor-pointer"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>Angelica AI</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenApp('cli')}
            className="mobile-touch-target flex items-center gap-2 px-3 py-2 rounded-md bg-[#080B10] border border-[#243045] hover:border-amber-400/60 text-xs text-amber-200 cursor-pointer"
          >
            <Terminal className="w-4 h-4 shrink-0" />
            <span>Odysseus CLI</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenApp('fs')}
            className="mobile-touch-target flex items-center gap-2 px-3 py-2 rounded-md bg-[#080B10] border border-[#243045] hover:border-cyan-400/60 text-xs text-slate-200 cursor-pointer"
          >
            <FolderOpen className="w-4 h-4 shrink-0" />
            <span>.dna_minne</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenApp('swarm')}
            className="mobile-touch-target flex items-center gap-2 px-3 py-2 rounded-md bg-[#080B10] border border-[#243045] hover:border-emerald-400/60 text-xs text-emerald-200 cursor-pointer"
          >
            <Network className="w-4 h-4 shrink-0" />
            <span>Swarm ({enabledSwarmCount})</span>
          </button>
        </div>

        <a
          href={liveArch?.node_mesh?.mobile_native_ui_url ?? 'http://10.10.10.10:8178/'}
          target="_blank"
          rel="noopener noreferrer"
          className="mobile-touch-target mt-1 w-full inline-flex items-center justify-center gap-2 px-3 py-2.5 rounded-md bg-cyan-500/15 border border-cyan-500/45 text-cyan-200 text-xs font-mono font-semibold hover:bg-cyan-500/25"
        >
          <ExternalLink className="w-3.5 h-3.5" />
          <span>Öppna S20 Trådlös Nod-UI (10.10.10.10:8178)</span>
        </a>
      </section>
    </div>
  );
};
