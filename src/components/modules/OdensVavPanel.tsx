import React, { useMemo, useState } from 'react';
import {
  Box,
  Cpu,
  GitBranch,
  Layers,
  Lock,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import type { OdinosLiveTelemetrySnapshot } from '../../hooks/useOdinosLiveTelemetry';

interface OdensVavPanelProps {
  telemetry: OdinosLiveTelemetrySnapshot;
  onOpenThreeDLab: () => void;
  onOpenMobileNode: () => void;
}

const LAYER_LABELS: Record<'L0' | 'L1' | 'L2' | 'L3', { title: string; subtitle: string; accent: string }> = {
  L0: {
    title: 'L0 · Basgrund (Binärt JA/NEJ)',
    subtitle: 'Linux-kärnan · TF 1766 · [DNA-0] · SHA-256 · 5-gate · ID=odenos',
    accent: 'border-emerald-500/40 bg-emerald-950/20 text-emerald-300',
  },
  L1: {
    title: 'L1 · Oden-kärnan (Databuss & Avlastningsventil)',
    subtitle: 'Odins Öga · orchestra_ledger.jsonl · core-architecture',
    accent: 'border-cyan-500/40 bg-cyan-950/20 text-cyan-300',
  },
  L2: {
    title: 'L2 · Utbytbara boxar (6 agenter · hög evolutionsfrihet)',
    subtitle: 'Oden · Angelica Ω82000 · Emilia Ω8200 · Ajax · Mobilnod S20 · Grok/AGY',
    accent: 'border-amber-500/40 bg-amber-950/20 text-amber-300',
  },
  L3: {
    title: 'L3 · Domäner (Samma kod, olika miljö)',
    subtitle: 'Lokalt OS (ID=odenos) · WebOS/3D-Lab (:3000) · Mobil WebOS (10.10.10.10:3000)',
    accent: 'border-violet-500/40 bg-violet-950/20 text-violet-300',
  },
};

export const OdensVavPanel: React.FC<OdensVavPanelProps> = ({
  telemetry,
  onOpenThreeDLab,
  onOpenMobileNode,
}) => {
  const [selectedLayer, setSelectedLayer] = useState<'ALL' | 'L0' | 'L1' | 'L2' | 'L3'>('ALL');

  const graph = telemetry.odensvavGraph;
  const agents = telemetry.agents;

  const visibleNodes = useMemo(() => {
    if (!graph) return [];
    if (selectedLayer === 'ALL') return graph.nodes;
    return graph.nodes.filter((n) => n.layer === selectedLayer);
  }, [graph, selectedLayer]);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-cyan-500/30 bg-[#0b1220]/95 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-300">
              <GitBranch className="h-4 w-4" />
              <span>OdensVäv · JAS 39 L0–L3 Topologi &amp; A–B–C Självblockering</span>
            </div>
            <p className="mt-1 text-xs text-slate-300">
              Read-only vy mot <code className="text-cyan-200">/api/odinos/odensvav/graph</code> och{' '}
              <code className="text-cyan-200">/api/odinos/agents</code>.{' '}
              <span className="font-mono text-amber-300">
                open_access: true · shadow_state: false · assigns_est: false · legalConclusion: NOT_DETERMINED
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={telemetry.refresh}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-mono text-slate-200 hover:border-cyan-500/50 hover:text-cyan-200"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Uppdatera
            </button>
            <button
              type="button"
              onClick={onOpenThreeDLab}
              className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-950/40 px-3 py-1.5 text-xs font-mono text-cyan-200 hover:bg-cyan-900/50"
            >
              <Box className="h-3.5 w-3.5" />
              Öppna 3D-Lab
            </button>
            <button
              type="button"
              onClick={onOpenMobileNode}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-950/40 px-3 py-1.5 text-xs font-mono text-emerald-200 hover:bg-emerald-900/50"
            >
              <Smartphone className="h-3.5 w-3.5" />
              Mobilnod S20
            </button>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] font-mono">
          <span
            className={`rounded border px-2 py-0.5 ${
              telemetry.status === 'live'
                ? 'border-emerald-500/40 bg-emerald-950/40 text-emerald-300'
                : telemetry.status === 'degraded'
                  ? 'border-amber-500/40 bg-amber-950/40 text-amber-300'
                  : 'border-rose-500/40 bg-rose-950/40 text-rose-300'
            }`}
          >
            TELEMETRI: {telemetry.status.toUpperCase()}
          </span>
          <span className="rounded border border-slate-700 bg-slate-900/80 px-2 py-0.5 text-slate-300">
            Odins Öga: {telemetry.odinsEye ? `${telemetry.odinsEye.gates_passed}/${telemetry.odinsEye.gates_total} (${telemetry.odinsEye.epistemic_tag})` : 'offline [DER]'}
          </span>
          <span className="rounded border border-slate-700 bg-slate-900/80 px-2 py-0.5 text-slate-300">
            Orkester: {telemetry.orchestra ? `SHA-256 ${telemetry.orchestra.chain.valid ? 'OK' : 'BROTT'} · ${telemetry.orchestra.total_saved_cloud_tokens} sparade tokens` : 'offline'}
          </span>
          <span className="rounded border border-slate-700 bg-slate-900/80 px-2 py-0.5 text-slate-300">
            Bärvåg: 8.000 Hz / 125.0 ms · -/+ = 0
          </span>
        </div>

        {telemetry.errorMessage && (
          <div className="mt-2.5 rounded-lg border border-amber-500/35 bg-amber-950/30 px-3 py-1.5 text-xs font-mono text-amber-200">
            {telemetry.errorMessage}
          </div>
        )}
      </div>

      {/* Layer filter */}
      <div className="flex flex-wrap items-center gap-2">
        {(['ALL', 'L0', 'L1', 'L2', 'L3'] as const).map((layer) => (
          <button
            key={layer}
            type="button"
            onClick={() => setSelectedLayer(layer)}
            className={`rounded-lg border px-3 py-1.5 text-xs font-mono transition-colors ${
              selectedLayer === layer
                ? 'border-cyan-400 bg-cyan-950/60 text-cyan-100'
                : 'border-slate-700/80 bg-slate-900/70 text-slate-400 hover:text-slate-200'
            }`}
          >
            {layer === 'ALL' ? 'Alla lager (L0–L3)' : layer}
          </button>
        ))}
      </div>

      {/* L0-L3 Topology Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {(['L0', 'L1', 'L2', 'L3'] as const)
          .filter((layer) => selectedLayer === 'ALL' || selectedLayer === layer)
          .map((layer) => {
            const meta = LAYER_LABELS[layer];
            const layerNodes = visibleNodes.filter((n) => n.layer === layer);
            return (
              <div key={layer} className={`rounded-xl border p-4 ${meta.accent}`}>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-mono font-semibold uppercase">
                    <Layers className="h-4 w-4" />
                    <span>{meta.title}</span>
                  </div>
                  <span className="text-[11px] font-mono opacity-80">{layerNodes.length} noder</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-300/90">{meta.subtitle}</p>

                <div className="mt-3 space-y-2">
                  {layerNodes.length > 0 ? (
                    layerNodes.map((node) => (
                      <div
                        key={node.id}
                        className="rounded-lg border border-slate-700/70 bg-slate-950/75 px-3 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-semibold text-slate-100">{node.label}</span>
                          <span className="rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] font-mono text-cyan-300">
                            {node.epistemic_tag} · {node.status}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-400">{node.role}</div>
                      </div>
                    ))
                  ) : (
                    <div className="rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs font-mono text-slate-400">
                      Väntar på /api/odinos/odensvav/graph (offline fallback aktiv).
                    </div>
                  )}
                </div>
              </div>
            );
          })}
      </div>

      {/* L2 Swappable Agent Boxes (6) */}
      <div className="rounded-xl border border-slate-700/80 bg-[#0b1220]/95 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-amber-300">
            <Cpu className="h-4 w-4" />
            <span>L2 · Utbytbara Agentboxar (/api/odinos/agents)</span>
          </div>
          <span className="text-[11px] font-mono text-slate-400">
            defaultEngine: {agents?.default_engine ?? 'ajax'} · enable_thinking: false
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {(agents?.agents ?? []).map((agent) => (
            <div
              key={agent.id}
              className="rounded-lg border border-slate-700/70 bg-slate-950/80 p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-semibold text-slate-100">{agent.name}</span>
                <span className="rounded border border-amber-500/35 bg-amber-950/40 px-1.5 py-0.5 text-[10px] font-mono text-amber-300">
                  {agent.tier} · {agent.epistemic_tag}
                </span>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">{agent.role}</p>
              <div className="mt-2 space-y-0.5 font-mono text-[10px] text-slate-300">
                <div>Endpoint: {agent.endpoint}</div>
                <div>Modell: {agent.defaultModel}</div>
                <div>Status: {agent.status}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* A-B-C Self-Blocking Rules & Graph Edges */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-emerald-500/30 bg-[#0b1220]/95 p-4">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-emerald-300">
            <Lock className="h-4 w-4" />
            <span>Självblockerande A–B–C-regler (-/+ = 0 · 8.000 Hz / 125.0 ms)</span>
          </div>
          <div className="mt-3 space-y-2">
            {(graph?.abc_invariants.rules ?? []).map((rule) => (
              <div
                key={rule.trigger}
                className="rounded-lg border border-slate-800 bg-slate-950/80 px-3 py-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2 font-mono">
                  <span className="font-semibold text-emerald-300">
                    {rule.gate} · {rule.name}
                  </span>
                  <span className="text-[10px] text-amber-300">{rule.trigger}</span>
                </div>
                <p className="mt-0.5 text-[11px] text-slate-300">{rule.summary}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-cyan-500/30 bg-[#0b1220]/95 p-4">
          <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-300">
            <ShieldCheck className="h-4 w-4" />
            <span>Riktade Kopplingar i OdensVäv ({graph?.edges.length ?? 0} kanter)</span>
          </div>
          <div className="mt-3 max-h-56 space-y-1.5 overflow-y-auto pr-1 font-mono text-[11px]">
            {(graph?.edges ?? []).map((edge, idx) => (
              <div
                key={`${edge.from}-${edge.to}-${idx}`}
                className="flex items-center justify-between gap-2 rounded border border-slate-800 bg-slate-950/80 px-2.5 py-1.5 text-slate-300"
              >
                <span>
                  {edge.from} → {edge.to}
                </span>
                <span className="text-[10px] text-cyan-300">{edge.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
