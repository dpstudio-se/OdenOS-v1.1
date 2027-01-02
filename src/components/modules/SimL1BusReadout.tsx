import React, { useCallback, useEffect, useRef, useState } from 'react';

/** Read-only L1 bus for the Simulering tab. GET only. No POST, no invented node. */

type GetResult = {
  http: number;
  body: unknown;
  networkError?: string;
  aborted?: boolean;
};

type LaneState = 'loading' | 'ok' | 'offline';

type Lane = {
  id: string;
  title: string;
  endpoint: string;
  state: LaneState;
  summary: string;
  lines: string[];
};

const ENDPOINTS = [
  { id: 'odins-eye', title: 'Odens Öga', endpoint: '/api/odinos/odins-eye' },
  { id: 'core-architecture', title: 'core-architecture', endpoint: '/api/odinos/core-architecture' },
  { id: 'orchestra', title: 'orchestra/status', endpoint: '/api/odinos/orchestra/status' },
] as const;

const POLL_MS = 15000;

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function flagLine(body: Record<string, unknown> | null): string {
  const show = (key: string): string => {
    const value = body?.[key];
    return typeof value === 'boolean' ? String(value) : 'saknas';
  };
  const parts = [
    `open_access=${show('open_access')}`,
    `shadow_state=${show('shadow_state')}`,
    `assigns_est=${show('assigns_est')}`,
  ];
  const drifted =
    body?.open_access !== true || body?.shadow_state !== false || body?.assigns_est !== false;
  return drifted ? `${parts.join(' · ')} · [ERR] flagga avviker` : parts.join(' · ');
}

async function readGet(url: string, signal: AbortSignal): Promise<GetResult> {
  try {
    const resp = await fetch(url, { cache: 'no-store', signal });
    let body: unknown = null;
    try {
      body = await resp.json();
    } catch {
      body = null;
    }
    return { http: resp.status, body };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { http: 0, body: null, aborted: true };
    }
    const message = err instanceof Error ? err.message : 'nätfel';
    return { http: 0, body: null, networkError: message };
  }
}

function endpointDown(result: GetResult): string | null {
  if (result.networkError) return `offline · nätfel · ${result.networkError}`;
  const body = asRecord(result.body);
  if (result.http !== 200 || body?.ok !== true) {
    const code = typeof body?.error === 'string' ? body.error : `HTTP ${result.http || 'saknas'}`;
    const path = typeof body?.path === 'string' ? ` · ${body.path}` : '';
    const jsonNote = body ? '' : ' · svar utan JSON';
    return `offline · ${code}${path}${jsonNote}`;
  }
  return null;
}

function eyeLane(result: GetResult | null): Lane {
  const base = { id: 'odins-eye', title: 'Odens Öga', endpoint: '/api/odinos/odins-eye' };
  if (!result) return { ...base, state: 'loading', summary: 'läser', lines: [] };
  const down = endpointDown(result);
  if (down) return { ...base, state: 'offline', summary: down, lines: [] };
  return { ...base, state: 'ok', summary: 'snapshot ok', lines: [flagLine(asRecord(result.body))] };
}

function architectureLane(result: GetResult | null): Lane {
  const base = {
    id: 'core-architecture',
    title: 'core-architecture',
    endpoint: '/api/odinos/core-architecture',
  };
  if (!result) return { ...base, state: 'loading', summary: 'läser', lines: [] };
  const down = endpointDown(result);
  if (down) return { ...base, state: 'offline', summary: down, lines: [] };
  const body = asRecord(result.body);
  const services = asRecord(body?.services);
  if (!services) {
    return { ...base, state: 'offline', summary: 'svar ok · services-fält saknas', lines: [flagLine(body)] };
  }
  const lines = Object.keys(services).map((key) => {
    const row = asRecord(services[key]);
    const url = typeof row?.url === 'string' ? ` · ${row.url}` : '';
    if (!row || !('up' in row)) return `${key}: fält up saknas`;
    if (row.up === true) return `${key}: up${url}`;
    if (row.up === false) return `${key}: offline${url}`;
    return `${key}: up är inte bool`;
  });
  const anyOffline = lines.some((line) => line.endsWith('offline') || line.includes(': offline'));
  return {
    ...base,
    state: anyOffline ? 'offline' : 'ok',
    summary: anyOffline ? 'svar ok · minst en nod är offline' : 'svar ok · noder uppe',
    lines: [flagLine(body), ...lines],
  };
}

function orchestraLane(result: GetResult | null): Lane {
  const base = { id: 'orchestra', title: 'orchestra/status', endpoint: '/api/odinos/orchestra/status' };
  if (!result) return { ...base, state: 'loading', summary: 'läser', lines: [] };
  const down = endpointDown(result);
  if (down) return { ...base, state: 'offline', summary: down, lines: [] };
  const body = asRecord(result.body);
  const recent = typeof body?.recent_entries === 'number' ? body.recent_entries : null;
  const saved = typeof body?.est_cloud_tokens_saved === 'number' ? body.est_cloud_tokens_saved : null;
  const counts = asRecord(body?.counts_by_tier);
  const tierLine = counts
    ? Object.entries(counts)
        .map(([tier, count]) => `${tier}=${typeof count === 'number' ? count : 'ej tal'}`)
        .join(' · ')
    : 'counts_by_tier saknas';
  const ledger =
    recent === 0
      ? 'ledger tom · 0 poster'
      : `poster ${recent === null ? 'saknas' : recent}`;
  const routing = asRecord(body?.routing);
  const routeLines = routing
    ? Object.entries(routing).map(([tier, text]) => `${tier}: ${typeof text === 'string' ? text : 'ej text'}`)
    : ['routing saknas'];
  return {
    ...base,
    state: 'ok',
    summary: `${ledger} · est_cloud_tokens_saved ${saved === null ? 'saknas' : saved}`,
    lines: [flagLine(body), tierLine, 'ruttkarta, inte en live-portprobe', ...routeLines],
  };
}

function laneTone(state: LaneState): string {
  if (state === 'offline') return 'border-amber-500/50 text-amber-200';
  if (state === 'ok') return 'border-emerald-500/40 text-emerald-200';
  return 'border-[#1E2636] text-slate-300';
}

export const SimL1BusReadout: React.FC = () => {
  const [results, setResults] = useState<Record<string, GetResult> | null>(null);
  const [busy, setBusy] = useState(true);
  const seq = useRef(0);
  const abortRef = useRef<AbortController | null>(null);

  const load = useCallback(async (signal: AbortSignal) => {
    const id = seq.current + 1;
    seq.current = id;
    setBusy(true);
    const [eye, arch, orch] = await Promise.all([
      readGet('/api/odinos/odins-eye', signal),
      readGet('/api/odinos/core-architecture', signal),
      readGet('/api/odinos/orchestra/status', signal),
    ]);
    if (signal.aborted || id !== seq.current) return;
    if (eye.aborted || arch.aborted || orch.aborted) {
      setBusy(false);
      return;
    }
    setResults({ 'odins-eye': eye, 'core-architecture': arch, orchestra: orch });
    setBusy(false);
  }, []);

  useEffect(() => {
    const ac = new AbortController();
    abortRef.current = ac;
    void load(ac.signal);
    const timer = window.setInterval(() => {
      void load(ac.signal);
    }, POLL_MS);
    return () => {
      ac.abort();
      window.clearInterval(timer);
    };
  }, [load]);

  const lanes: Lane[] = [
    eyeLane(results?.['odins-eye'] ?? null),
    architectureLane(results?.['core-architecture'] ?? null),
    orchestraLane(results?.orchestra ?? null),
  ];

  return (
    <section className="bg-[#111620] border border-[#1E2636] rounded-md p-4 space-y-3" aria-busy={busy}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-slate-100 tracking-tight">L1-buss · Simulering</h2>
          <p className="text-xs font-mono text-slate-400">
            Read-only GET var 15:e sekund. Ingen POST. Offline visas som text.
          </p>
        </div>
        <button
          type="button"
          className="min-h-11 px-3 text-xs font-mono text-slate-100 border border-[#1E2636] rounded-md bg-[#0B0E14]"
          onClick={() => {
            const signal = abortRef.current?.signal;
            if (signal) void load(signal);
          }}
        >
          Läs om
        </button>
      </div>
      <ul role="list" className="grid grid-cols-1 lg:grid-cols-3 gap-2.5 list-none m-0 p-0">
        {lanes.map((lane) => (
          <li key={lane.id} className={`p-2.5 rounded bg-[#0B0E14] border font-mono text-xs space-y-1 ${laneTone(lane.state)}`}>
            <p className="font-semibold text-slate-100">{lane.title}</p>
            <p className="text-[11px] text-slate-500">{lane.endpoint}</p>
            <p>{lane.state === 'loading' ? 'läser' : lane.summary}</p>
            {lane.lines.length > 0 && (
              <ul className="space-y-1 text-[11px] text-slate-300">
                {lane.lines.map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
};
