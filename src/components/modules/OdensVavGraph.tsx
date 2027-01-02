import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';

interface OdensVavNode {
  id: string;
  title: string;
  file: string;
  sha256: string;
  bytes: number;
  links: string[];
  tags: string[];
  excerpt: string;
  x?: number;
  y?: number;
  fx?: number | null;
  fy?: number | null;
}

interface OdensVavEdge {
  source: string | OdensVavNode;
  target: string | OdensVavNode;
  resolved: boolean;
}

interface OdensVavGraphPayload {
  ok: boolean;
  schema: string;
  vault_dir: string;
  node_count: number;
  edge_count: number;
  nodes: OdensVavNode[];
  edges: OdensVavEdge[];
  anchor_hz: number;
  frame_ms: number;
  assigns_est: boolean;
}

interface LivePulseState {
  gatesPass: boolean | null;
  savedTokens: number;
  orchestraEntries: number;
  latestTier: string | null;
  timestampUtc: string | null;
}

export const OdensVavGraph: React.FC = () => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [data, setData] = useState<OdensVavGraphPayload | null>(null);
  const [pulse, setPulse] = useState<LivePulseState>({
    gatesPass: null,
    savedTokens: 0,
    orchestraEntries: 0,
    latestTier: null,
    timestampUtc: null,
  });
  const [selected, setSelected] = useState<OdensVavNode | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadPulse = useCallback(async () => {
    try {
      const [eyeResp, orchResp] = await Promise.all([
        fetch('/api/odinos/odins-eye', { cache: 'no-store' }),
        fetch('/api/odinos/orchestra/status', { cache: 'no-store' }),
      ]);
      const eyeJson = eyeResp.ok ? await eyeResp.json() : null;
      const orchJson = orchResp.ok ? await orchResp.json() : null;
      const gatesPass =
        eyeJson?.snapshot?.measurements?.omega_1766?.overall_pass ?? null;
      setPulse({
        gatesPass: typeof gatesPass === 'boolean' ? gatesPass : null,
        savedTokens: Number(orchJson?.est_cloud_tokens_saved ?? 0),
        orchestraEntries: Number(orchJson?.recent_entries ?? 0),
        latestTier: orchJson?.latest?.tier ? String(orchJson.latest.tier) : null,
        timestampUtc: eyeJson?.snapshot?.timestamp_utc
          ? String(eyeJson.snapshot.timestamp_utc)
          : null,
      });
    } catch {
      // Keep previous live pulse transparently.
    }
  }, []);

  const loadGraph = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/odinos/odensvav/graph', { cache: 'no-store' });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const payload = (await resp.json()) as OdensVavGraphPayload;
      setData(payload);
      setSelected((prev) => {
        if (!prev) return payload.nodes.find((n) => n.id === 'ODENSVAV_WEB') ?? payload.nodes[0] ?? null;
        return payload.nodes.find((n) => n.id === prev.id) ?? payload.nodes[0] ?? null;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kunde inte ladda OdensVäv');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGraph();
    void loadPulse();
    const timer = window.setInterval(() => {
      void loadPulse();
    }, 3000);
    return () => window.clearInterval(timer);
  }, [loadGraph, loadPulse]);

  useEffect(() => {
    if (!data || !svgRef.current) return;
    const width = 760;
    const height = 440;
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const simNodes: OdensVavNode[] = data.nodes.map((n) => ({ ...n }));
    const nodeMap = new Map(simNodes.map((n) => [n.id, n]));
    const simEdges: OdensVavEdge[] = data.edges
      .filter((e) => typeof e.source === 'string' && typeof e.target === 'string' && nodeMap.has(e.source) && nodeMap.has(e.target))
      .map((e) => ({ ...e }));

    const link = svg
      .append('g')
      .selectAll('line')
      .data(simEdges)
      .join('line')
      .attr('stroke', (d) => (d.resolved ? '#22d3ee' : '#f59e0b'))
      .attr('stroke-opacity', 0.55)
      .attr('stroke-width', 1.8);

    const nodeGroup = svg
      .append('g')
      .selectAll<SVGGElement, OdensVavNode>('g')
      .data(simNodes)
      .join('g')
      .style('cursor', 'pointer')
      .on('click', (_ev, d) => setSelected(d));

    nodeGroup
      .append('circle')
      .attr('r', (d) => (d.id === 'ODENSVAV_WEB' ? 22 : 15))
      .attr('fill', (d) => (d.id === 'ODENSVAV_WEB' ? '#0e7490' : '#0f172a'))
      .attr('stroke', (d) => (d.id === 'ODENSVAV_WEB' ? '#67e8f9' : '#38bdf8'))
      .attr('stroke-width', (d) => (d.id === 'ODENSVAV_WEB' ? 2.8 : 1.8));

    nodeGroup
      .append('text')
      .text((d) => d.id.replace(/^ODENOS_/, '').replace(/_/g, ' '))
      .attr('y', 30)
      .attr('text-anchor', 'middle')
      .attr('fill', '#e2e8f0')
      .attr('font-size', '11px')
      .attr('font-family', 'ui-monospace, SFMono-Regular, monospace');

    const simulation = d3
      .forceSimulation(simNodes)
      .force(
        'link',
        d3
          .forceLink<OdensVavNode, OdensVavEdge>(simEdges)
          .id((d) => d.id)
          .distance(145)
      )
      .force('charge', d3.forceManyBody().strength(-420))
      .force('center', d3.forceCenter(width / 2, height / 2));

    simulation.on('tick', () => {
      link
        .attr('x1', (d) => (d.source as OdensVavNode).x ?? 0)
        .attr('y1', (d) => (d.source as OdensVavNode).y ?? 0)
        .attr('x2', (d) => (d.target as OdensVavNode).x ?? 0)
        .attr('y2', (d) => (d.target as OdensVavNode).y ?? 0);

      nodeGroup.attr('transform', (d) => `translate(${d.x ?? 0}, ${d.y ?? 0})`);
    });

    return () => {
      simulation.stop();
    };
  }, [data]);

  return (
    <div className="p-4 space-y-4 text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-2 border border-cyan-500/30 bg-slate-950/80 rounded-xl px-4 py-3">
        <div>
          <h2 className="text-base font-semibold text-cyan-300 flex items-center gap-2">
            <span
              className={`inline-block w-2.5 h-2.5 rounded-full animate-pulse ${
                pulse.gatesPass === true
                  ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
                  : pulse.gatesPass === false
                    ? 'bg-amber-400 shadow-[0_0_8px_#fbbf24]'
                    : 'bg-cyan-400'
              }`}
            />
            OdensVäv · Yggdrasil (Levande Open-Source D3-nät)
          </h2>
          <p className="text-xs text-slate-400">
            {data
              ? `${data.node_count} trådar · ${data.edge_count} länkar · ${data.anchor_hz.toFixed(1)} Hz / ${data.frame_ms.toFixed(0)} ms · 5-Gate: ${
                  pulse.gatesPass === true ? 'COHERENT' : pulse.gatesPass === false ? 'DRIFT' : '…'
                } · Sparade tokens: ${pulse.savedTokens} (${pulse.orchestraEntries} körn.) · Senaste: ${pulse.latestTier ?? '—'} · assigns_est: ${String(data.assigns_est)}`
              : 'Läser levande Markdown-väv…'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            void loadGraph();
            void loadPulse();
          }}
          disabled={loading}
          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 disabled:opacity-50"
        >
          {loading ? 'Uppdaterar…' : 'Uppdatera väv'}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs text-rose-200">
          [ERR] {error}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 rounded-xl border border-slate-700/70 bg-slate-950/90 p-2 overflow-hidden relative">
          <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-md border border-slate-700/70 bg-slate-950/80 px-2 py-1 font-mono text-[10px] text-slate-300">
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                pulse.gatesPass === true
                  ? 'bg-emerald-400 animate-ping'
                  : pulse.gatesPass === false
                    ? 'bg-amber-400 animate-ping'
                    : 'bg-cyan-400'
              }`}
            />
            {pulse.gatesPass === true ? 'SYSTEM COHERENT' : pulse.gatesPass === false ? 'DRIFT / CHECK' : 'PROBING'}
            {pulse.timestampUtc ? ` · ${pulse.timestampUtc.slice(11, 19)}Z` : ''}
          </div>
          <svg ref={svgRef} viewBox="0 0 760 440" className="w-full h-[360px] lg:h-[440px]" />
        </div>

        <div className="rounded-xl border border-slate-700/70 bg-slate-950/90 p-4 space-y-3 text-xs">
          {selected ? (
            <>
              <div>
                <div className="text-cyan-300 font-semibold text-sm">{selected.title}</div>
                <div className="font-mono text-[11px] text-slate-400 mt-0.5">{selected.file}</div>
              </div>
              <div className="font-mono text-[10px] text-slate-400 break-all">
                SHA-256: {selected.sha256.slice(0, 24)}… · {selected.bytes} B
              </div>
              {selected.tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {selected.tags.map((t) => (
                    <span key={t} className="px-2 py-0.5 rounded bg-cyan-500/10 border border-cyan-500/30 text-cyan-200">
                      #{t}
                    </span>
                  ))}
                </div>
              )}
              <div className="text-slate-300 whitespace-pre-wrap leading-relaxed border-t border-slate-800 pt-2">
                {selected.excerpt}
              </div>
              <div className="border-t border-slate-800 pt-2">
                <div className="text-slate-400 mb-1">Utgående trådar ({selected.links.length}):</div>
                <div className="flex flex-wrap gap-1">
                  {selected.links.map((lnk) => (
                    <span key={lnk} className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-mono text-[10px]">
                      [[{lnk}]]
                    </span>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <div className="text-slate-400">Välj en nod i väven för att inspektera den.</div>
          )}
        </div>
      </div>
    </div>
  );
};
