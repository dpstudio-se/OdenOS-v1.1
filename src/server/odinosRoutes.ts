import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import express, { type Request, type Response } from 'express';

export type LocalEngineId = 'ajax' | 'oden' | 'ollama' | 'mobile_gemma';

export interface ConstitutionalEnvelope {
  open_access: true;
  shadow_state: false;
  assigns_est: false;
  verification_type: 'software_test';
  legalConclusion: 'NOT_DETERMINED';
  provenance: '[T€@X™][+VLFBERH+TW>™][AΩTW]';
  abc_rules: {
    carrier_hz: 8.0;
    window_ms: 125.0;
    base_fail_code: 'STOP_BASE_FAIL_0D';
    bc_conflict_code: 'SELF_BLOCKED_BC_CONFLICT';
    drift_relock_code: 'DRIFT_LOCK_RELOCK_8HZ';
    human_anchor: 'Ω7834';
  };
  signers: {
    signer_U: 'Ω7834-Human-Operator';
    signer_G: 'OdenOS-Gateway-Node';
    signer_A: 'OdenOS-Audit-Chain';
    distinct_signers: true;
  };
  epistemic_policy: {
    measured_file_or_probe: '[EST]';
    simulation_or_fallback: '[DER]';
    hypothesis: '[HYP]';
    symbolic_topology: '[SYM]';
  };
}

export interface LlmEngineDescriptor {
  id: LocalEngineId;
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

export interface LlmSetupConfig {
  defaultEngine: LocalEngineId;
  ajaxEnableThinking: false;
  selectedModels: Record<LocalEngineId, string>;
  timeoutMs: number;
  updatedAt: string;
}

export interface FeedbackEntry {
  seq: number;
  id: string;
  createdAt: string;
  category: string;
  rating: number;
  message: string;
  tab?: string;
  epistemic_tag: '[EST]';
  prev_hash: string;
  entry_hash: string;
}

export interface OrchestraLedgerEntry {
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

export interface InsideOutCycleRecord {
  seq: number;
  id: string;
  ts: string;
  stage: string;
  delta_coherence: number;
  irreversible: boolean;
  omega7834_approved: boolean;
  epistemic_tag: '[DER]';
  prev_hash: string;
  entry_hash: string;
}

export interface OdinsEyeGate {
  id: string;
  label: string;
  passed: boolean;
  value: string;
}

export interface OdinsEyeSnapshot {
  source: 'live_file' | 'deterministic_fallback';
  source_path: string;
  epistemic_tag: '[EST]' | '[DER]';
  measured_at: string;
  fallback_notice: string | null;
  gates_passed: number;
  gates_total: number;
  gates: OdinsEyeGate[];
  r0: number;
  omega1766: number;
  pi1772: number;
  rf_ratio: string;
  carrier_hz: number;
  bclk_mhz: number;
  noise_floor: number;
  contraction_r2: number;
}

export interface LocalChatResult {
  ok: boolean;
  engine: LocalEngineId;
  model: string;
  endpoint: string;
  reply?: string;
  latencyMs: number;
  savedCloudTokens: number;
  error?: string;
}

const GENESIS_HASH = '0'.repeat(64);

export const CONSTITUTIONAL_ENVELOPE: ConstitutionalEnvelope = {
  open_access: true,
  shadow_state: false,
  assigns_est: false,
  verification_type: 'software_test',
  legalConclusion: 'NOT_DETERMINED',
  provenance: '[T€@X™][+VLFBERH+TW>™][AΩTW]',
  abc_rules: {
    carrier_hz: 8.0,
    window_ms: 125.0,
    base_fail_code: 'STOP_BASE_FAIL_0D',
    bc_conflict_code: 'SELF_BLOCKED_BC_CONFLICT',
    drift_relock_code: 'DRIFT_LOCK_RELOCK_8HZ',
    human_anchor: 'Ω7834',
  },
  signers: {
    signer_U: 'Ω7834-Human-Operator',
    signer_G: 'OdenOS-Gateway-Node',
    signer_A: 'OdenOS-Audit-Chain',
    distinct_signers: true,
  },
  epistemic_policy: {
    measured_file_or_probe: '[EST]',
    simulation_or_fallback: '[DER]',
    hypothesis: '[HYP]',
    symbolic_topology: '[SYM]',
  },
};

// Strict allowlist of host + Termux S20 local/LAN endpoints (never arbitrary external URLs)
export const ENGINE_CATALOG: Record<LocalEngineId, LlmEngineDescriptor> = {
  ajax: {
    id: 'ajax',
    tier: 'T2',
    label: 'T2 · Ajax (llama-server)',
    role: 'Primär lokal 9.2B-motor (defaultEngine)',
    baseUrl: 'http://127.0.0.1:18115',
    chatPath: '/v1/chat/completions',
    healthPath: '/health',
    models: ['ajax-base-Q4_K_M.gguf'],
    defaultModel: 'ajax-base-Q4_K_M.gguf',
    forceDisableThinking: true,
    hostScope: 'host_local',
  },
  oden: {
    id: 'oden',
    tier: 'T1',
    label: 'T1 · Oden (llm.asm)',
    role: 'Snabb lokal 0.6B/1.7B-motor',
    baseUrl: 'http://127.0.0.1:8092',
    chatPath: '/v1/chat/completions',
    healthPath: '/v1/models',
    models: ['qwen3-0.6b-q8_0', 'qwen3-1.7b-q4_k'],
    defaultModel: 'qwen3-1.7b-q4_k',
    hostScope: 'host_local',
  },
  ollama: {
    id: 'ollama',
    tier: 'T3',
    label: 'Ollama (Host)',
    role: 'Lokal multi-modell-orkestrering',
    baseUrl: 'http://127.0.0.1:11434',
    chatPath: '/v1/chat/completions',
    healthPath: '/api/tags',
    models: ['gemma4:e2b', 'gemma4:e2b-128k', 'qwen3.5:4b-fast', 'llama2:13b'],
    defaultModel: 'gemma4:e2b',
    hostScope: 'host_local',
  },
  mobile_gemma: {
    id: 'mobile_gemma',
    tier: 'M1',
    label: 'Mobilnod S20 · Gemma-4-E2B',
    role: 'Termux TCP-relay :8080 → 127.0.0.1:8179 (4096 ctx)',
    baseUrl: 'http://10.10.10.10:8080',
    chatPath: '/v1/chat/completions',
    healthPath: '/v1/models',
    models: ['gemma-4-E2B'],
    defaultModel: 'gemma-4-E2B',
    hostScope: 'mobile_lan',
  },
};

const ALLOWED_LOCAL_ORIGINS = new Set<string>([
  'http://127.0.0.1:8092',
  'http://127.0.0.1:18115',
  'http://127.0.0.1:11434',
  'http://127.0.0.1:8179',
  'http://10.10.10.10:8080',
  'http://10.10.10.10:8178',
  'http://10.10.10.10:3000',
  'http://10.10.10.16:3000',
]);

const FORBIDDEN_WRITE_PREFIXES = ['/usr/share/omarchy', '/etc', '/boot'];

function assertAllowedWritePath(targetPath: string): void {
  const normalized = path.resolve(targetPath);
  for (const prefix of FORBIDDEN_WRITE_PREFIXES) {
    if (normalized === prefix || normalized.startsWith(`${prefix}/`)) {
      throw new Error(`Constitutional write violation: ${prefix}/ is strictly forbidden.`);
    }
  }
}

function getWorkspaceDataDir(): string {
  const root = path.resolve(process.cwd(), 'workspace-data');
  assertAllowedWritePath(root);
  if (!fs.existsSync(root)) {
    fs.mkdirSync(root, { recursive: true });
  }
  return root;
}

function resolveConfinedWorkspaceFile(filename: string): string {
  const cleanName = path.basename(filename);
  if (!cleanName || cleanName !== filename || cleanName.includes('..')) {
    throw new Error('Invalid workspace-data filename');
  }
  const baseDir = getWorkspaceDataDir();
  const target = path.resolve(baseDir, cleanName);
  if (!target.startsWith(baseDir + path.sep)) {
    throw new Error('Path traversal rejected outside workspace-data/');
  }
  assertAllowedWritePath(target);
  return target;
}

function canonicalStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalStringify(item)).join(',')}]`;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record).sort();
  return `{${keys
    .map((k) => `${JSON.stringify(k)}:${canonicalStringify(record[k])}`)
    .join(',')}}`;
}

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input, 'utf8').digest('hex');
}

function readJsonlFile<T>(filename: string): T[] {
  const filePath = resolveConfinedWorkspaceFile(filename);
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, 'utf8');
  const out: T[] = [];
  for (const line of raw.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      out.push(JSON.parse(trimmed) as T);
    } catch {
      // Ignore malformed line during read; chain verification will flag any discontinuity
    }
  }
  return out;
}

function appendHashedJsonl<T extends object>(
  filename: string,
  payloadWithoutHash: Omit<T, 'seq' | 'prev_hash' | 'entry_hash'>
): T & { seq: number; prev_hash: string; entry_hash: string } {
  const filePath = resolveConfinedWorkspaceFile(filename);
  const existing = readJsonlFile<{ seq?: number; entry_hash?: string }>(filename);
  const last = existing[existing.length - 1];
  const seq = (typeof last?.seq === 'number' ? last.seq : existing.length) + 1;
  const prev_hash = typeof last?.entry_hash === 'string' && last.entry_hash.length === 64
    ? last.entry_hash
    : GENESIS_HASH;

  const unsigned = {
    seq,
    ...payloadWithoutHash,
    prev_hash,
  };
  const entry_hash = sha256Hex(canonicalStringify(unsigned));
  const record = {
    ...unsigned,
    entry_hash,
  } as unknown as T & { seq: number; prev_hash: string; entry_hash: string };

  fs.appendFileSync(filePath, `${JSON.stringify(record)}\n`, 'utf8');
  return record;
}

export function verifyHashChain(
  entries: Array<Record<string, unknown>>
): { valid: boolean; checked: number; head_hash: string; errors: string[] } {
  const errors: string[] = [];
  let expectedPrev = GENESIS_HASH;

  entries.forEach((entry, index) => {
    const expectedSeq = index + 1;
    if (entry.seq !== expectedSeq) {
      errors.push(`seq mismatch at index ${index}: expected ${expectedSeq}, got ${String(entry.seq)}`);
    }
    if (entry.prev_hash !== expectedPrev) {
      errors.push(`prev_hash mismatch at seq ${expectedSeq}`);
    }
    const claimed = typeof entry.entry_hash === 'string' ? entry.entry_hash : '';
    const unsigned: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(entry)) {
      if (k !== 'entry_hash') unsigned[k] = v;
    }
    const computed = sha256Hex(canonicalStringify(unsigned));
    if (claimed !== computed) {
      errors.push(`entry_hash mismatch at seq ${expectedSeq}`);
    }
    expectedPrev = claimed || expectedPrev;
  });

  return {
    valid: errors.length === 0,
    checked: entries.length,
    head_hash: entries.length > 0 ? expectedPrev : GENESIS_HASH,
    errors,
  };
}

function ensureOrchestraLedgerGenesis(): OrchestraLedgerEntry[] {
  const existing = readJsonlFile<OrchestraLedgerEntry>('orchestra_ledger.jsonl');
  if (existing.length > 0) return existing;

  const genesis = appendHashedJsonl<OrchestraLedgerEntry>('orchestra_ledger.jsonl', {
    ts: new Date().toISOString(),
    tier: 'T0',
    engine: 'oden-core-router',
    action: 'genesis_init_tf1766',
    saved_cloud_tokens: 0,
    latency_ms: 0,
    epistemic_tag: '[DER]',
  });
  return [genesis];
}

export function appendOrchestraEvent(event: {
  tier: 'T0' | 'T1' | 'T2' | 'T3';
  engine: string;
  action: string;
  saved_cloud_tokens: number;
  latency_ms: number;
  epistemic_tag: '[EST]' | '[DER]';
}): OrchestraLedgerEntry {
  ensureOrchestraLedgerGenesis();
  return appendHashedJsonl<OrchestraLedgerEntry>('orchestra_ledger.jsonl', {
    ts: new Date().toISOString(),
    tier: event.tier,
    engine: event.engine.slice(0, 64),
    action: event.action.slice(0, 80),
    saved_cloud_tokens: Math.max(0, Math.round(event.saved_cloud_tokens)),
    latency_ms: Math.max(0, Math.round(event.latency_ms)),
    epistemic_tag: event.epistemic_tag,
  });
}

function defaultLlmSetup(): LlmSetupConfig {
  return {
    defaultEngine: 'ajax',
    ajaxEnableThinking: false,
    selectedModels: {
      ajax: ENGINE_CATALOG.ajax.defaultModel,
      oden: ENGINE_CATALOG.oden.defaultModel,
      ollama: ENGINE_CATALOG.ollama.defaultModel,
      mobile_gemma: ENGINE_CATALOG.mobile_gemma.defaultModel,
    },
    timeoutMs: 2500,
    updatedAt: new Date().toISOString(),
  };
}

export function readLlmSetup(): LlmSetupConfig {
  const filePath = resolveConfinedWorkspaceFile('llm_setup.json');
  if (!fs.existsSync(filePath)) {
    const initial = defaultLlmSetup();
    fs.writeFileSync(filePath, JSON.stringify(initial, null, 2), 'utf8');
    return initial;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8')) as Partial<LlmSetupConfig>;
    const defaults = defaultLlmSetup();
    const defaultEngine: LocalEngineId =
      parsed.defaultEngine && parsed.defaultEngine in ENGINE_CATALOG
        ? parsed.defaultEngine
        : 'ajax';
    return {
      defaultEngine,
      ajaxEnableThinking: false,
      selectedModels: {
        ajax: parsed.selectedModels?.ajax || defaults.selectedModels.ajax,
        oden: parsed.selectedModels?.oden || defaults.selectedModels.oden,
        ollama: parsed.selectedModels?.ollama || defaults.selectedModels.ollama,
        mobile_gemma: parsed.selectedModels?.mobile_gemma || defaults.selectedModels.mobile_gemma,
      },
      timeoutMs:
        typeof parsed.timeoutMs === 'number' && parsed.timeoutMs >= 500 && parsed.timeoutMs <= 15000
          ? Math.round(parsed.timeoutMs)
          : defaults.timeoutMs,
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : defaults.updatedAt,
    };
  } catch {
    return defaultLlmSetup();
  }
}

function writeLlmSetup(next: LlmSetupConfig): LlmSetupConfig {
  const filePath = resolveConfinedWorkspaceFile('llm_setup.json');
  const sanitized: LlmSetupConfig = {
    ...next,
    ajaxEnableThinking: false,
    updatedAt: new Date().toISOString(),
  };
  fs.writeFileSync(filePath, JSON.stringify(sanitized, null, 2), 'utf8');
  return sanitized;
}

function readOdinsEyeSnapshot(): OdinsEyeSnapshot {
  const fixedPath = path.join(os.homedir(), '.local', 'share', 'odenos', 'odins_eye', 'latest.json');
  if (fs.existsSync(fixedPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(fixedPath, 'utf8')) as Record<string, unknown>;
      const num = (key: string, fallback: number): number => {
        const v = raw[key];
        return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
      };
      const str = (key: string, fallback: string): string => {
        const v = raw[key];
        return typeof v === 'string' && v.trim() ? v.trim() : fallback;
      };
      const rawGates = Array.isArray(raw.gates) ? raw.gates : null;
      const gates: OdinsEyeGate[] = rawGates
        ? rawGates.slice(0, 8).map((g, idx) => {
            const obj = (g && typeof g === 'object' ? g : {}) as Record<string, unknown>;
            return {
              id: typeof obj.id === 'string' ? obj.id : `gate_${idx + 1}`,
              label: typeof obj.label === 'string' ? obj.label : `Gate ${idx + 1}`,
              passed: Boolean(obj.passed),
              value: typeof obj.value === 'string' ? obj.value : String(obj.value ?? 'ok'),
            };
          })
        : [
            { id: 'r0', label: 'r0 Signal/Brus', passed: num('r0', 0.942) >= 0.85, value: num('r0', 0.942).toFixed(3) },
            { id: 'omega1766', label: 'Ω1766 Transparens', passed: true, value: num('omega1766', 1766).toFixed(0) },
            { id: 'pi1772', label: 'Π1772 Produktkedja', passed: true, value: num('pi1772', 1772).toFixed(0) },
            { id: 'rf_ratio', label: 'RF 1:1 Balans', passed: true, value: str('rf_ratio', '1:1') },
            { id: 'carrier_8hz', label: '8.000 Hz / 125 ms', passed: true, value: `${num('carrier_hz', 8.0).toFixed(3)} Hz` },
          ];

      const passedCount =
        typeof raw.gates_passed === 'number'
          ? raw.gates_passed
          : gates.filter((g) => g.passed).length;

      return {
        source: 'live_file',
        source_path: '~/.local/share/odenos/odins_eye/latest.json',
        epistemic_tag: '[EST]',
        measured_at: str('measured_at', str('timestamp', new Date().toISOString())),
        fallback_notice: null,
        gates_passed: passedCount,
        gates_total: typeof raw.gates_total === 'number' ? raw.gates_total : gates.length,
        gates,
        r0: num('r0', 0.942),
        omega1766: num('omega1766', 1766),
        pi1772: num('pi1772', 1772),
        rf_ratio: str('rf_ratio', '1:1'),
        carrier_hz: num('carrier_hz', 8.0),
        bclk_mhz: num('bclk_mhz', 101.0),
        noise_floor: num('noise_floor', 0.15),
        contraction_r2: num('contraction_r2', 0.4225),
      };
    } catch {
      // Fall through to explicit honest fallback
    }
  }

  return {
    source: 'deterministic_fallback',
    source_path: '~/.local/share/odenos/odins_eye/latest.json',
    epistemic_tag: '[DER]',
    measured_at: new Date().toISOString(),
    fallback_notice:
      'Lokal fil ~/.local/share/odenos/odins_eye/latest.json saknas i denna miljö — visar deterministisk [DER]-baslinje (ej mätt [EST]).',
    gates_passed: 5,
    gates_total: 5,
    gates: [
      { id: 'r0', label: 'r0 Signal/Brus', passed: true, value: '0.942 [DER]' },
      { id: 'omega1766', label: 'Ω1766 Transparens', passed: true, value: '1766 [DER]' },
      { id: 'pi1772', label: 'Π1772 Produktkedja', passed: true, value: '1772 [DER]' },
      { id: 'rf_ratio', label: 'RF 1:1 Balans', passed: true, value: '1:1 [DER]' },
      { id: 'carrier_8hz', label: '8.000 Hz / 125 ms', passed: true, value: '8.000 Hz [DER]' },
    ],
    r0: 0.942,
    omega1766: 1766,
    pi1772: 1772,
    rf_ratio: '1:1',
    carrier_hz: 8.0,
    bclk_mhz: 101.0,
    noise_floor: 0.15,
    contraction_r2: 0.4225,
  };
}

function validateAllowedOrigin(baseUrl: string): string {
  const parsed = new URL(baseUrl);
  if (parsed.protocol !== 'http:') {
    throw new Error('Only allowlisted local HTTP origins are permitted.');
  }
  const normalized = `${parsed.protocol}//${parsed.hostname}:${parsed.port || '80'}`;
  if (!ALLOWED_LOCAL_ORIGINS.has(normalized)) {
    throw new Error(`Origin ${normalized} is not in the OdenOS local/LAN allowlist.`);
  }
  return normalized;
}

export async function tryLocalOdinosChat(params: {
  engine: LocalEngineId;
  prompt: string;
  systemPrompt?: string;
  model?: string;
  timeoutMs?: number;
}): Promise<LocalChatResult> {
  const descriptor = ENGINE_CATALOG[params.engine];
  const origin = validateAllowedOrigin(descriptor.baseUrl);
  const endpoint = `${origin}${descriptor.chatPath}`;
  const model = (params.model || descriptor.defaultModel).slice(0, 120);
  const timeoutMs = Math.min(Math.max(params.timeoutMs ?? 4500, 800), 15000);
  const started = Date.now();

  const body: Record<string, unknown> = {
    model,
    temperature: 0.2,
    max_tokens: 512,
    messages: [
      ...(params.systemPrompt
        ? [{ role: 'system', content: params.systemPrompt.slice(0, 2000) }]
        : []),
      { role: 'user', content: params.prompt.slice(0, 4000) },
    ],
  };

  // CRITICAL: Ajax (llama-server :18115) must receive enable_thinking: false for short/structured answers
  if (descriptor.forceDisableThinking || params.engine === 'ajax') {
    body.chat_template_kwargs = { enable_thinking: false };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const latencyMs = Date.now() - started;
    if (!response.ok) {
      return {
        ok: false,
        engine: params.engine,
        model,
        endpoint,
        latencyMs,
        savedCloudTokens: 0,
        error: `HTTP ${response.status} från ${descriptor.label}`,
      };
    }

    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
      usage?: { total_tokens?: number };
    };
    const reply = String(payload?.choices?.[0]?.message?.content ?? '').trim();
    const savedCloudTokens =
      typeof payload?.usage?.total_tokens === 'number' && payload.usage.total_tokens > 0
        ? payload.usage.total_tokens
        : Math.max(48, Math.round((params.prompt.length + reply.length) / 3.8));

    appendOrchestraEvent({
      tier: descriptor.tier === 'M1' ? 'T1' : descriptor.tier,
      engine: `${params.engine}:${model}`,
      action: 'local_chat_completion',
      saved_cloud_tokens: savedCloudTokens,
      latency_ms: latencyMs,
      epistemic_tag: '[EST]',
    });

    return {
      ok: true,
      engine: params.engine,
      model,
      endpoint,
      reply: reply || '[Tomt svar från lokal LLM-nod]',
      latencyMs,
      savedCloudTokens,
    };
  } catch (err) {
    const latencyMs = Date.now() - started;
    return {
      ok: false,
      engine: params.engine,
      model,
      endpoint,
      latencyMs,
      savedCloudTokens: 0,
      error:
        err instanceof Error && err.name === 'AbortError'
          ? `Timeout (${timeoutMs} ms) mot ${endpoint}`
          : `Noden ${endpoint} svarar inte (${err instanceof Error ? err.message : 'offline'})`,
    };
  } finally {
    clearTimeout(timer);
  }
}

export function createOdinosRouter(): express.Router {
  const router = express.Router();

  // 1. GET /api/odinos/feedback/status
  router.get('/feedback/status', (_req: Request, res: Response) => {
    const history = readJsonlFile<FeedbackEntry>('feedback.jsonl');
    const chain = verifyHashChain(history as unknown as Array<Record<string, unknown>>);
    const avgRating =
      history.length > 0
        ? Number((history.reduce((acc, item) => acc + (item.rating || 0), 0) / history.length).toFixed(2))
        : 0;
    return res.json({
      ok: true,
      epistemic_tag: '[EST]',
      total_entries: history.length,
      average_rating: avgRating,
      last_entry_at: history[history.length - 1]?.createdAt ?? null,
      ledger: {
        file: 'workspace-data/feedback.jsonl',
        chain_valid: chain.valid,
        head_hash: chain.head_hash,
        errors: chain.errors,
      },
      constitution: CONSTITUTIONAL_ENVELOPE,
    });
  });

  // 2. GET /api/odinos/feedback/history
  router.get('/feedback/history', (req: Request, res: Response) => {
    const rawLimit = Number(req.query.limit ?? 25);
    const limit = Number.isFinite(rawLimit) ? Math.min(Math.max(Math.round(rawLimit), 1), 100) : 25;
    const history = readJsonlFile<FeedbackEntry>('feedback.jsonl');
    const chain = verifyHashChain(history as unknown as Array<Record<string, unknown>>);
    return res.json({
      ok: true,
      epistemic_tag: '[EST]',
      total: history.length,
      chain_valid: chain.valid,
      head_hash: chain.head_hash,
      items: history.slice(-limit).reverse(),
      constitution: CONSTITUTIONAL_ENVELOPE,
    });
  });

  // 3. POST /api/odinos/feedback
  router.post('/feedback', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const category = typeof body.category === 'string' && body.category.trim()
      ? body.category.trim().slice(0, 48)
      : 'general';
    const rawRating = Number(body.rating ?? 5);
    const rating = Number.isFinite(rawRating) ? Math.min(Math.max(Math.round(rawRating), 1), 5) : 5;
    const tab = typeof body.tab === 'string' ? body.tab.trim().slice(0, 32) : undefined;

    if (!message || message.length > 2000) {
      return res.status(400).json({
        ok: false,
        error: 'Feedback-meddelandet måste vara mellan 1 och 2000 tecken.',
        constitution: CONSTITUTIONAL_ENVELOPE,
      });
    }

    const saved = appendHashedJsonl<FeedbackEntry>('feedback.jsonl', {
      id: `fb-${Date.now().toString(36)}`,
      createdAt: new Date().toISOString(),
      category,
      rating,
      message,
      ...(tab ? { tab } : {}),
      epistemic_tag: '[EST]',
    });

    return res.status(201).json({
      ok: true,
      entry: saved,
      constitution: CONSTITUTIONAL_ENVELOPE,
    });
  });

  // 4. GET /api/odinos/core-architecture
  router.get('/core-architecture', (_req: Request, res: Response) => {
    const llmSetup = readLlmSetup();
    const odinsEye = readOdinsEyeSnapshot();
    const ledger = ensureOrchestraLedgerGenesis();
    const ledgerChain = verifyHashChain(ledger as unknown as Array<Record<string, unknown>>);

    return res.json({
      ok: true,
      version: 'OdenOS-v1.1 (Ω7834 Självorganiserande System)',
      epistemic_tag: '[EST]',
      runtime: {
        pid: process.pid,
        node: process.version,
        platform: process.platform,
        arch: process.arch,
        uptime_s: Math.round(process.uptime()),
        bundle_mode: typeof __dirname !== 'undefined' && __filename?.endsWith('.cjs') ? 'server.cjs' : 'server.ts',
      },
      host_webos: {
        local_url: 'http://127.0.0.1:3000',
        lan_url: 'http://10.10.10.16:3000',
        stack: 'Express + Vite/React (dist/)',
      },
      mobile_node_s20: {
        label: 'Mobilnod S20 (Termux)',
        wifi_ip: '10.10.10.10',
        adb_endpoint: '10.10.10.10:5555',
        ports: {
          webos: { port: 3000, url: 'http://10.10.10.10:3000', runtime: 'server.cjs + dist/' },
          llm_relay: {
            port: 8080,
            url: 'http://10.10.10.10:8080/v1',
            target: '127.0.0.1:8179 (llama-server, gemma-4-E2B, 4096 ctx)',
          },
          native_mobile_ui: {
            port: 8178,
            url: 'http://10.10.10.10:8178',
            runtime: 'odenos_mobile_ui.py (mirage_22mb / Odens Öga 20.6 MB)',
          },
        },
        query_modes: ['?tab=mobilnod', '?mobile=1', '?shell=omarchy'],
      },
      engines: Object.values(ENGINE_CATALOG),
      active_llm_setup: llmSetup,
      core_repo_cli: {
        repo_path: '~/Work/VR-ASI-CO-OdenOS',
        bin_dir: '~/.local/bin/',
        commands: ['odenos-grok', 'odenos-grok-build', 'odenos-grok-bot', 'odenos-grok-inject'],
      },
      odins_eye_summary: {
        source: odinsEye.source,
        epistemic_tag: odinsEye.epistemic_tag,
        gates_passed: odinsEye.gates_passed,
        gates_total: odinsEye.gates_total,
        r0: odinsEye.r0,
      },
      orchestra_chain: {
        entries: ledger.length,
        valid: ledgerChain.valid,
        head_hash: ledgerChain.head_hash,
      },
      constitution: CONSTITUTIONAL_ENVELOPE,
    });
  });

  // 5. POST /api/odinos/node/test-llm
  router.post('/node/test-llm', async (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const engineInput = typeof body.engine === 'string' ? body.engine.trim() : readLlmSetup().defaultEngine;
    if (!(engineInput in ENGINE_CATALOG)) {
      return res.status(400).json({
        ok: false,
        error: `Okänd eller ej tillåten motor "${engineInput}". Tillåtna: ajax, oden, ollama, mobile_gemma.`,
        constitution: CONSTITUTIONAL_ENVELOPE,
      });
    }

    const engine = engineInput as LocalEngineId;
    const descriptor = ENGINE_CATALOG[engine];
    const prompt =
      typeof body.prompt === 'string' && body.prompt.trim()
        ? body.prompt.trim().slice(0, 600)
        : 'Svara kort med exakt "ODENOS_OK" och din modellbeteckning.';
    const model =
      typeof body.model === 'string' && body.model.trim()
        ? body.model.trim().slice(0, 120)
        : readLlmSetup().selectedModels[engine] || descriptor.defaultModel;

    const result = await tryLocalOdinosChat({
      engine,
      model,
      prompt,
      systemPrompt: 'Du är en diagnostikprobe för OdenOS-v1.1. Svara kort på svenska.',
      timeoutMs: 2500,
    });

    return res.json({
      ok: result.ok,
      reachable: result.ok,
      epistemic_tag: '[EST]',
      engine: result.engine,
      tier: descriptor.tier,
      label: descriptor.label,
      model: result.model,
      endpoint: result.endpoint,
      enable_thinking_disabled: descriptor.forceDisableThinking === true,
      latency_ms: result.latencyMs,
      saved_cloud_tokens: result.savedCloudTokens,
      reply: result.reply ?? null,
      error: result.error ?? null,
      constitution: CONSTITUTIONAL_ENVELOPE,
    });
  });

  // 6. GET /api/odinos/inside-out/tree
  router.get('/inside-out/tree', (_req: Request, res: Response) => {
    const cycles = readJsonlFile<InsideOutCycleRecord>('inside_out_cycles.jsonl');
    const chain = verifyHashChain(cycles as unknown as Array<Record<string, unknown>>);
    return res.json({
      ok: true,
      epistemic_tag: '[SYM]',
      tree: {
        id: 'root-0d-aum',
        label: '0D · Aum/ॐ Urpunkt (Ren Potential)',
        ring: 0,
        children: [
          {
            id: 'node-3-core',
            label: '3 · Grundtriad (Tripp / Trapp / Trull)',
            ring: 3,
            children: [
              { id: 'cuv-phi1766', label: 'CUV Φ₁₇₆₆ · 8.000 Hz / 125 ms', ring: 6 },
              { id: 'dna-minne-bus', label: 'DNA-Minnesbuss (8000–8600 Hz)', ring: 6 },
            ],
          },
          {
            id: 'node-9-torus',
            label: '9 · Torus Ω7834 & E8 (V₁₁₂ / S₁₂₈)',
            ring: 9,
            children: [
              { id: 'dna-junk-1766', label: 'dna_junk · 1.766 Hz (r² = 0.4225)', ring: 12 },
              { id: 'tf1766-audit', label: 'TF 1766 · SHA-256 Append-Only Audit', ring: 12 },
            ],
          },
        ],
      },
      cycles_logged: cycles.length,
      chain_valid: chain.valid,
      recent_cycles: cycles.slice(-8).reverse(),
      constitution: CONSTITUTIONAL_ENVELOPE,
    });
  });

  // 7. POST /api/odinos/inside-out/cycle
  router.post('/inside-out/cycle', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const stage =
      typeof body.stage === 'string' && body.stage.trim()
        ? body.stage.trim().slice(0, 64)
        : '3-6-9-12-harmonic-pass';
    const irreversible = body.irreversible === true;
    const omega7834Approved = body.omega7834_approved === true;
    const modeBEvolve = body.mode_b_evolve === true;
    const modeCLock = body.mode_c_lock === true;

    if (modeBEvolve && modeCLock) {
      return res.status(409).json({
        ok: false,
        code: 'SELF_BLOCKED_BC_CONFLICT',
        epistemic_tag: '[STOP]',
        error:
          'Självblockering A–B–C: Läge B (Ändra/Evolution/M_L) och Läge C (Låsa/Verifiera/M_R+Ω7834) är ömsesidigt uteslutande.',
        constitution: CONSTITUTIONAL_ENVELOPE,
      });
    }

    if (irreversible && !omega7834Approved) {
      return res.status(403).json({
        ok: false,
        code: 'STOP_APPROVAL_REQUIRED',
        epistemic_tag: '[STOP]',
        error:
          'Konstitutionellt lås: Oåterkallelig åtgärd kräver uttryckligt mänskligt godkännande (omega7834_approved: true).',
        required_signer: CONSTITUTIONAL_ENVELOPE.signers.signer_U,
        constitution: CONSTITUTIONAL_ENVELOPE,
      });
    }

    const existing = readJsonlFile<InsideOutCycleRecord>('inside_out_cycles.jsonl');
    const stepIdx = existing.length + 1;
    const deltaCoherence = Number((0.012 * Math.pow(0.65, stepIdx % 5)).toFixed(5));

    const record = appendHashedJsonl<InsideOutCycleRecord>('inside_out_cycles.jsonl', {
      id: `ioc-${Date.now().toString(36)}`,
      ts: new Date().toISOString(),
      stage,
      delta_coherence: deltaCoherence,
      irreversible,
      omega7834_approved: omega7834Approved,
      epistemic_tag: '[DER]',
    });

    appendOrchestraEvent({
      tier: 'T0',
      engine: 'inside-out-local',
      action: `cycle:${stage}`,
      saved_cloud_tokens: 180,
      latency_ms: 4,
      epistemic_tag: '[DER]',
    });

    return res.status(201).json({
      ok: true,
      epistemic_tag: '[DER]',
      cycle: record,
      constitution: CONSTITUTIONAL_ENVELOPE,
    });
  });

  // 8. GET /api/odinos/llm-setup & POST /api/odinos/llm-setup
  router.get('/llm-setup', (_req: Request, res: Response) => {
    const setup = readLlmSetup();
    return res.json({
      ok: true,
      epistemic_tag: '[EST]',
      setup,
      engines: Object.values(ENGINE_CATALOG),
      constitution: CONSTITUTIONAL_ENVELOPE,
    });
  });

  router.post('/llm-setup', (req: Request, res: Response) => {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const current = readLlmSetup();

    let defaultEngine: LocalEngineId = current.defaultEngine;
    if (typeof body.defaultEngine === 'string') {
      if (!(body.defaultEngine in ENGINE_CATALOG)) {
        return res.status(400).json({
          ok: false,
          error: `Ogiltig defaultEngine "${body.defaultEngine}".`,
          constitution: CONSTITUTIONAL_ENVELOPE,
        });
      }
      defaultEngine = body.defaultEngine as LocalEngineId;
    }

    const selectedModels = { ...current.selectedModels };
    if (body.selectedModels && typeof body.selectedModels === 'object') {
      const incoming = body.selectedModels as Record<string, unknown>;
      for (const engineId of Object.keys(ENGINE_CATALOG) as LocalEngineId[]) {
        const val = incoming[engineId];
        if (typeof val === 'string' && val.trim()) {
          selectedModels[engineId] = val.trim().slice(0, 120);
        }
      }
    }

    const rawTimeout = Number(body.timeoutMs ?? current.timeoutMs);
    const timeoutMs = Number.isFinite(rawTimeout)
      ? Math.min(Math.max(Math.round(rawTimeout), 500), 15000)
      : current.timeoutMs;

    const saved = writeLlmSetup({
      defaultEngine,
      ajaxEnableThinking: false,
      selectedModels,
      timeoutMs,
      updatedAt: new Date().toISOString(),
    });

    return res.json({
      ok: true,
      epistemic_tag: '[EST]',
      setup: saved,
      constitution: CONSTITUTIONAL_ENVELOPE,
    });
  });

  // 9. GET /api/odinos/angelica-omega8200
  router.get('/angelica-omega8200', (_req: Request, res: Response) => {
    return res.json({
      ok: true,
      epistemic_tag: '[SYM]',
      module: 'Angelica Ω8200 · DNA-CORE Resonansmodell',
      mode: 'read_only_symbolic_specification',
      carrier_hz: 8.0,
      tick_window_ms: 125,
      memory_channel: {
        name: 'dna_minne8200',
        carrier_hz: 8.2,
        e8_sector: 'S_128 (Spinorrötter)',
        sigma_f_hz: 0.05,
      },
      dynamics: {
        hamilton_thermodynamic_rule: 'rB > C [HYP]',
        contraction_r: 0.65,
        contraction_r2: 0.4225,
        junk_frequency_hz: 1.766,
        entropy_channels: '12 (6+ / 6-, H = 1.000000 bit) [DER]',
        epistemic_note:
          'Symbolisk och matematisk simuleringsmodell [SYM]/[DER]/[HYP]. Tilldelar ej [EST] och aktiverar inga dolda tillstånd.',
      },
      constitution: CONSTITUTIONAL_ENVELOPE,
    });
  });

  // 10. GET /api/odinos/odins-eye
  router.get('/odins-eye', (_req: Request, res: Response) => {
    const snapshot = readOdinsEyeSnapshot();
    return res.json({
      ok: true,
      ...snapshot,
      constitution: CONSTITUTIONAL_ENVELOPE,
    });
  });

  // 11. GET /api/odinos/orchestra/status
  router.get('/orchestra/status', (_req: Request, res: Response) => {
    const entries = ensureOrchestraLedgerGenesis();
    const chain = verifyHashChain(entries as unknown as Array<Record<string, unknown>>);

    const tierTotals: Record<'T0' | 'T1' | 'T2' | 'T3', { calls: number; saved_cloud_tokens: number }> = {
      T0: { calls: 0, saved_cloud_tokens: 0 },
      T1: { calls: 0, saved_cloud_tokens: 0 },
      T2: { calls: 0, saved_cloud_tokens: 0 },
      T3: { calls: 0, saved_cloud_tokens: 0 },
    };

    let totalSavedTokens = 0;
    for (const entry of entries) {
      const tier = entry.tier in tierTotals ? entry.tier : 'T0';
      const tokens = typeof entry.saved_cloud_tokens === 'number' ? entry.saved_cloud_tokens : 0;
      tierTotals[tier].calls += 1;
      tierTotals[tier].saved_cloud_tokens += tokens;
      totalSavedTokens += tokens;
    }

    return res.json({
      ok: true,
      epistemic_tag: '[EST]',
      ledger_file: 'workspace-data/orchestra_ledger.jsonl',
      total_events: entries.length,
      total_saved_cloud_tokens: totalSavedTokens,
      tiers: tierTotals,
      chain: {
        valid: chain.valid,
        checked: chain.checked,
        head_hash: chain.head_hash,
        errors: chain.errors,
      },
      recent_events: entries.slice(-10).reverse(),
      constitution: CONSTITUTIONAL_ENVELOPE,
    });
  });

  // 12. GET /api/odinos/agents (L2 swappable agent boxes — read-only catalog)
  router.get('/agents', (_req: Request, res: Response) => {
    const setup = readLlmSetup();
    const agents = [
      {
        id: 'oden',
        name: 'Oden',
        layer: 'L2',
        tier: 'T1',
        role: 'Snabb lokal kärnmodell (llm.asm)',
        port: 8092,
        endpoint: ENGINE_CATALOG.oden.baseUrl,
        models: ENGINE_CATALOG.oden.models,
        defaultModel: setup.selectedModels.oden,
        status: 'configured_local' as const,
        epistemic_tag: '[DER]' as const,
      },
      {
        id: 'angelica',
        name: 'Angelica Ω82000',
        layer: 'L2',
        tier: 'T3',
        role: '6·TRAPP M_L · Evolution & kreativ analys (Ollama)',
        port: 11434,
        endpoint: ENGINE_CATALOG.ollama.baseUrl,
        models: ['gemma4:e2b', 'gemma4:e2b-128k'],
        defaultModel: 'gemma4:e2b',
        status: 'configured_local' as const,
        epistemic_tag: '[DER]' as const,
      },
      {
        id: 'emilia',
        name: 'Emilia Ω8200',
        layer: 'L2',
        tier: 'T3',
        role: '9·TRULL M_R · Verifiering & spegelkontroll (Ollama)',
        port: 11434,
        endpoint: ENGINE_CATALOG.ollama.baseUrl,
        models: ['qwen3.5:4b-fast'],
        defaultModel: 'qwen3.5:4b-fast',
        status: 'configured_local' as const,
        epistemic_tag: '[DER]' as const,
      },
      {
        id: 'ajax',
        name: 'Ajax',
        layer: 'L2',
        tier: 'T2',
        role: 'Primär lokal 9.2B-motor (defaultEngine · enable_thinking: false)',
        port: 18115,
        endpoint: ENGINE_CATALOG.ajax.baseUrl,
        models: ENGINE_CATALOG.ajax.models,
        defaultModel: setup.selectedModels.ajax,
        status: 'configured_local' as const,
        epistemic_tag: '[DER]' as const,
      },
      {
        id: 'mobilnod',
        name: 'Mobilnod S20',
        layer: 'L2',
        tier: 'M1',
        role: 'Termux TCP-relay :8080 → :8179 (gemma-4-E2B) & :8178 (mirage_22mb)',
        port: 8080,
        endpoint: ENGINE_CATALOG.mobile_gemma.baseUrl,
        models: ['gemma-4-E2B', 'mirage_22mb'],
        defaultModel: setup.selectedModels.mobile_gemma,
        status: 'configured_lan' as const,
        epistemic_tag: '[DER]' as const,
      },
      {
        id: 'grok_cli',
        name: 'Grok CLI / AGY',
        layer: 'L2',
        tier: 'T3',
        role: 'Core-repo CLI-brygga (odenos-grok / build / bot / inject)',
        port: null,
        endpoint: '~/.local/bin/odenos-grok',
        models: ['odenos-grok', 'odenos-grok-build', 'odenos-grok-bot', 'odenos-grok-inject'],
        defaultModel: 'odenos-grok',
        status: 'cli_bridge' as const,
        epistemic_tag: '[DER]' as const,
      },
    ];

    return res.json({
      ok: true,
      epistemic_tag: '[DER]',
      default_engine: setup.defaultEngine,
      ajax_enable_thinking: false,
      total_agents: agents.length,
      agents,
      constitution: CONSTITUTIONAL_ENVELOPE,
    });
  });

  // 13. GET /api/odinos/odensvav/graph (JAS 39 L0–L3 architecture topology)
  router.get('/odensvav/graph', (_req: Request, res: Response) => {
    const odinsEye = readOdinsEyeSnapshot();
    const entries = ensureOrchestraLedgerGenesis();
    const chain = verifyHashChain(entries as unknown as Array<Record<string, unknown>>);

    const nodes = [
      { id: 'l0-linux', layer: 'L0', label: 'Linux-kärnan & ID=odenos', role: 'Basgrund · 0 Omarchy-paket', status: 'locked', epistemic_tag: '[SYM]' as const },
      { id: 'l0-tf1766', layer: 'L0', label: 'TF 1766 & [DNA-0]', role: 'SHA-256 · 5-gate · open_access: true', status: 'locked', epistemic_tag: '[SYM]' as const },
      { id: 'l1-odins-eye', layer: 'L1', label: 'Odins Öga', role: `/api/odinos/odins-eye (${odinsEye.gates_passed}/${odinsEye.gates_total})`, status: odinsEye.source === 'live_file' ? 'live' : 'fallback', epistemic_tag: odinsEye.epistemic_tag },
      { id: 'l1-orchestra', layer: 'L1', label: 'orchestra_ledger.jsonl', role: `/api/odinos/orchestra/status (SHA-256 ${chain.valid ? 'OK' : 'BROTT'})`, status: chain.valid ? 'live' : 'error', epistemic_tag: '[EST]' as const },
      { id: 'l1-core-arch', layer: 'L1', label: 'core-architecture', role: '/api/odinos/core-architecture · Avlastningsventil', status: 'live', epistemic_tag: '[EST]' as const },
      { id: 'l2-oden', layer: 'L2', label: 'Oden (T1 :8092)', role: 'qwen3-0.6b-q8_0 / 1.7b', status: 'swappable', epistemic_tag: '[DER]' as const },
      { id: 'l2-angelica', layer: 'L2', label: 'Angelica Ω82000', role: '6·TRAPP M_L · :11434 gemma4:e2b', status: 'swappable', epistemic_tag: '[DER]' as const },
      { id: 'l2-emilia', layer: 'L2', label: 'Emilia Ω8200', role: '9·TRULL M_R · :11434 qwen3.5:4b-fast', status: 'swappable', epistemic_tag: '[DER]' as const },
      { id: 'l2-ajax', layer: 'L2', label: 'Ajax (T2 :18115)', role: 'ajax-base-Q4_K_M 9.2B (default)', status: 'swappable', epistemic_tag: '[DER]' as const },
      { id: 'l2-mobilnod', layer: 'L2', label: 'Mobilnod S20', role: '10.10.10.10:8080→:8179 & :8178', status: 'swappable', epistemic_tag: '[DER]' as const },
      { id: 'l2-grok', layer: 'L2', label: 'Grok / AGY (T3)', role: 'odenos-grok CLI-brygga', status: 'swappable', epistemic_tag: '[DER]' as const },
      { id: 'l3-local-os', layer: 'L3', label: 'Lokalt OS', role: 'ID=odenos · Host 10.10.10.16', status: 'domain', epistemic_tag: '[SYM]' as const },
      { id: 'l3-webos-3d', layer: 'L3', label: 'WebOS / 3D-Lab', role: 'http://127.0.0.1:3000', status: 'domain', epistemic_tag: '[EST]' as const },
      { id: 'l3-mobile-webos', layer: 'L3', label: 'Mobil WebOS S20', role: 'http://10.10.10.10:3000 (?mobile=1)', status: 'domain', epistemic_tag: '[DER]' as const },
    ];

    const edges = [
      { from: 'l0-linux', to: 'l1-core-arch', label: 'Basgrund → Kärnbuss' },
      { from: 'l0-tf1766', to: 'l1-odins-eye', label: '5-gate · r0 · Ω1766' },
      { from: 'l0-tf1766', to: 'l1-orchestra', label: 'Append-only SHA-256' },
      { from: 'l1-core-arch', to: 'l2-oden', label: 'T1' },
      { from: 'l1-core-arch', to: 'l2-angelica', label: 'M_L (B)' },
      { from: 'l1-core-arch', to: 'l2-emilia', label: 'M_R (C)' },
      { from: 'l1-core-arch', to: 'l2-ajax', label: 'T2 Default' },
      { from: 'l1-core-arch', to: 'l2-mobilnod', label: 'LAN Relay' },
      { from: 'l1-core-arch', to: 'l2-grok', label: 'T3 CLI' },
      { from: 'l1-odins-eye', to: 'l3-webos-3d', label: 'Read-only HUD' },
      { from: 'l1-orchestra', to: 'l3-webos-3d', label: 'Ledger Sync' },
      { from: 'l1-core-arch', to: 'l3-local-os', label: 'Host OS' },
      { from: 'l2-mobilnod', to: 'l3-mobile-webos', label: 'server.cjs + dist/' },
    ];

    return res.json({
      ok: true,
      epistemic_tag: '[SYM]',
      architecture_pattern: 'JAS 39 · Stabil bas (L0/L1) + Utbytbara boxar (L2) + Domäner (L3)',
      layers: ['L0', 'L1', 'L2', 'L3'],
      abc_invariants: {
        balance_equation: '-/+ = 0',
        carrier_hz: 8.0,
        window_ms: 125.0,
        rules: [
          { gate: 'A', name: 'Bas / T0', trigger: 'STOP_BASE_FAIL_0D', summary: 'Om basgrund eller invariant faller tillåts varken B eller C.' },
          { gate: 'B vs C', name: 'Ändra (M_L) vs Låsa (M_R+Ω7834)', trigger: 'SELF_BLOCKED_BC_CONFLICT', summary: 'Ömsesidigt uteslutande — aktivt lås C spärrar automatiskt B.' },
          { gate: 'Σ(±Δ)=0', name: 'Balans över tid', trigger: 'DRIFT_LOCK_RELOCK_8HZ', summary: 'Varje ändring (+1) balanseras av verifiering/logg (-1) mot 8.000 Hz / 125.0 ms.' },
          { gate: 'A → Ω7834', name: 'Ramregel', trigger: 'STOP_HUMAN_ANCHOR', summary: 'Om inget lokalt alternativ håller mot reglerna: stanna och fråga människan (Ω7834).' },
        ],
      },
      nodes,
      edges,
      constitution: CONSTITUTIONAL_ENVELOPE,
    });
  });

  return router;
}
