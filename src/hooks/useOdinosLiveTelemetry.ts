import { useCallback, useEffect, useRef, useState } from 'react';

export interface OdinsEyeGateTelemetry {
  id: string;
  label: string;
  passed: boolean;
  value: string;
}

export interface OdinsEyeTelemetry {
  ok: boolean;
  source: 'live_file' | 'deterministic_fallback';
  source_path: string;
  epistemic_tag: '[EST]' | '[DER]';
  measured_at: string;
  fallback_notice: string | null;
  gates_passed: number;
  gates_total: number;
  gates: OdinsEyeGateTelemetry[];
  r0: number;
  omega1766: number;
  pi1772: number;
  rf_ratio: string;
  carrier_hz: number;
  bclk_mhz: number;
  noise_floor: number;
  contraction_r2: number;
}

export interface OrchestraTierStats {
  calls: number;
  saved_cloud_tokens: number;
}

export interface OrchestraLedgerItem {
  seq: number;
  ts: string;
  tier: 'T0' | 'T1' | 'T2' | 'T3';
  engine: string;
  action: string;
  saved_cloud_tokens: number;
  latency_ms: number;
  epistemic_tag: '[EST]' | '[DER]';
  prev_hash: string;
  entry_hash: string;
}

export interface OrchestraStatusTelemetry {
  ok: boolean;
  epistemic_tag: '[EST]';
  ledger_file: string;
  total_events: number;
  total_saved_cloud_tokens: number;
  tiers: Record<'T0' | 'T1' | 'T2' | 'T3', OrchestraTierStats>;
  chain: {
    valid: boolean;
    checked: number;
    head_hash: string;
    errors: string[];
  };
  recent_events: OrchestraLedgerItem[];
}

export interface EngineCatalogItem {
  id: 'ajax' | 'oden' | 'ollama' | 'mobile_gemma';
  tier: 'T1' | 'T2' | 'T3' | 'M1';
  label: string;
  role: string;
  baseUrl: string;
  chatPath: string;
  healthPath: string;
  models: string[];
  defaultModel: string;
  forceDisableThinking?: boolean;
  hostScope: 'host_local' | 'mobile_lan';
}

export interface CoreArchitectureTelemetry {
  ok: boolean;
  version: string;
  epistemic_tag: '[EST]';
  runtime: {
    pid: number;
    node: string;
    platform: string;
    arch: string;
    uptime_s: number;
    bundle_mode: string;
  };
  host_webos: {
    local_url: string;
    lan_url: string;
    stack: string;
  };
  mobile_node_s20: {
    label: string;
    wifi_ip: string;
    adb_endpoint: string;
    ports: {
      webos: { port: number; url: string; runtime: string };
      llm_relay: { port: number; url: string; target: string };
      native_mobile_ui: { port: number; url: string; runtime: string };
    };
    query_modes: string[];
  };
  engines: EngineCatalogItem[];
  active_llm_setup: {
    defaultEngine: 'ajax' | 'oden' | 'ollama' | 'mobile_gemma';
    ajaxEnableThinking: false;
    selectedModels: Record<'ajax' | 'oden' | 'ollama' | 'mobile_gemma', string>;
    timeoutMs: number;
    updatedAt: string;
  };
  core_repo_cli: {
    repo_path: string;
    bin_dir: string;
    commands: string[];
  };
  constitution: {
    open_access: boolean;
    shadow_state: boolean;
    assigns_est: boolean;
    verification_type: string;
    provenance: string;
  };
}

export interface OdinosAgentNode {
  id: string;
  name: string;
  layer: 'L2';
  tier: 'T1' | 'T2' | 'T3' | 'M1';
  role: string;
  port: number | null;
  endpoint: string;
  models: string[];
  defaultModel: string;
  status: 'configured_local' | 'configured_lan' | 'cli_bridge';
  epistemic_tag: '[DER]';
}

export interface OdinosAgentsTelemetry {
  ok: boolean;
  epistemic_tag: '[DER]';
  default_engine: 'ajax' | 'oden' | 'ollama' | 'mobile_gemma';
  ajax_enable_thinking: false;
  total_agents: number;
  agents: OdinosAgentNode[];
}

export interface OdensVavGraphNode {
  id: string;
  layer: 'L0' | 'L1' | 'L2' | 'L3';
  label: string;
  role: string;
  status: string;
  epistemic_tag: '[EST]' | '[DER]' | '[SYM]' | '[HYP]' | '[ERR]' | '[STOP]';
}

export interface OdensVavGraphEdge {
  from: string;
  to: string;
  label: string;
}

export interface OdensVavGraphTelemetry {
  ok: boolean;
  epistemic_tag: '[SYM]';
  architecture_pattern: string;
  layers: Array<'L0' | 'L1' | 'L2' | 'L3'>;
  abc_invariants: {
    balance_equation: string;
    carrier_hz: number;
    window_ms: number;
    rules: Array<{
      gate: string;
      name: string;
      trigger: string;
      summary: string;
    }>;
  };
  nodes: OdensVavGraphNode[];
  edges: OdensVavGraphEdge[];
}

export interface OdinosLiveTelemetrySnapshot {
  status: 'loading' | 'live' | 'degraded' | 'offline';
  odinsEye: OdinsEyeTelemetry | null;
  orchestra: OrchestraStatusTelemetry | null;
  architecture: CoreArchitectureTelemetry | null;
  agents: OdinosAgentsTelemetry | null;
  odensvavGraph: OdensVavGraphTelemetry | null;
  lastUpdatedAt: string | null;
  errorMessage: string | null;
  refresh: () => void;
}

async function safeFetchJson<T>(url: string, signal: AbortSignal): Promise<{ ok: boolean; data: T | null }> {
  try {
    const res = await fetch(url, { signal });
    if (!res.ok) return { ok: false, data: null };
    const data = (await res.json()) as T;
    return { ok: true, data };
  } catch {
    return { ok: false, data: null };
  }
}

export function useOdinosLiveTelemetry(options?: {
  isMobileMode?: boolean;
  enabled?: boolean;
}): OdinosLiveTelemetrySnapshot {
  const isMobileMode = options?.isMobileMode ?? false;
  const enabled = options?.enabled ?? true;

  const [status, setStatus] = useState<'loading' | 'live' | 'degraded' | 'offline'>('loading');
  const [odinsEye, setOdinsEye] = useState<OdinsEyeTelemetry | null>(null);
  const [orchestra, setOrchestra] = useState<OrchestraStatusTelemetry | null>(null);
  const [architecture, setArchitecture] = useState<CoreArchitectureTelemetry | null>(null);
  const [agents, setAgents] = useState<OdinosAgentsTelemetry | null>(null);
  const [odensvavGraph, setOdensvavGraph] = useState<OdensVavGraphTelemetry | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  const fetchAll = useCallback(async () => {
    if (!enabled) return;
    if (abortRef.current) {
      abortRef.current.abort();
    }
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const [eyeRes, orchRes, archRes, agentsRes, graphRes] = await Promise.all([
        safeFetchJson<OdinsEyeTelemetry>('/api/odinos/odins-eye', controller.signal),
        safeFetchJson<OrchestraStatusTelemetry>('/api/odinos/orchestra/status', controller.signal),
        safeFetchJson<CoreArchitectureTelemetry>('/api/odinos/core-architecture', controller.signal),
        safeFetchJson<OdinosAgentsTelemetry>('/api/odinos/agents', controller.signal),
        safeFetchJson<OdensVavGraphTelemetry>('/api/odinos/odensvav/graph', controller.signal),
      ]);

      if (controller.signal.aborted) return;

      const results = [eyeRes, orchRes, archRes, agentsRes, graphRes];
      const okCount = results.filter((r) => r.ok).length;

      if (okCount === 0) {
        setStatus('offline');
        setErrorMessage('OdenOS API svarar inte på /api/odinos/* (offline-läge).');
        return;
      }

      if (eyeRes.data) setOdinsEye(eyeRes.data);
      if (orchRes.data) setOrchestra(orchRes.data);
      if (archRes.data) setArchitecture(archRes.data);
      if (agentsRes.data) setAgents(agentsRes.data);
      if (graphRes.data) setOdensvavGraph(graphRes.data);

      setLastUpdatedAt(new Date().toISOString());

      const isFallback = eyeRes.data?.source === 'deterministic_fallback';
      const partialFail = okCount < results.length;
      if (partialFail) {
        setStatus('degraded');
        setErrorMessage(
          `Delvis telemetri (${okCount}/${results.length} rutter aktiva) — övriga noder offline.`
        );
      } else if (isFallback) {
        setStatus('degraded');
        setErrorMessage(eyeRes.data?.fallback_notice || null);
      } else {
        setStatus('live');
        setErrorMessage(null);
      }
    } catch (err) {
      if (controller.signal.aborted) return;
      setStatus('offline');
      setErrorMessage(
        err instanceof Error
          ? `Offline: ${err.message}`
          : 'Offline: kunde inte nå /api/odinos/*.'
      );
    }
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    void fetchAll();
    const intervalMs = isMobileMode ? 30000 : 15000;
    const timer = window.setInterval(() => {
      void fetchAll();
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
      if (abortRef.current) {
        abortRef.current.abort();
      }
    };
  }, [enabled, fetchAll, isMobileMode]);

  return {
    status,
    odinsEye,
    orchestra,
    architecture,
    agents,
    odensvavGraph,
    lastUpdatedAt,
    errorMessage,
    refresh: () => {
      void fetchAll();
    },
  };
}
