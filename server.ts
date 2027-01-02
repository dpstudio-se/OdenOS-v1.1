import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ODENOS_CORE_DIR = process.env.ODENOS_CORE_DIR || '/home/teax/Work/VR-ASI-CO-OdenOS';
const FEEDBACK_INBOX_PATH = path.join(ODENOS_CORE_DIR, 'workspace-data', 'agy_feedback_inbox.jsonl');
const INSIDE_OUT_TREE_PATH = path.join(ODENOS_CORE_DIR, 'workspace-data', 'inside_out_mobile_tree.jsonl');
const MOBILE_NODE_STATE_PATH = path.join(ODENOS_CORE_DIR, 'workspace-data', 'mobile_node_state.json');
const MOBILE_NODE_UI_URL = (process.env.ODENOS_MOBILE_UI_URL || 'http://10.10.10.10:8178').replace(/\/+$/, '');
const WORKLOAD_STATE_PATH =
  process.env.ODENOS_WORKLOAD_STATE || '/home/teax/Work/vibe-sandbox/odenos-workload/workload_state.json';
const LOCAL_OLLAMA_URL = (process.env.ODENOS_LOCAL_OLLAMA_URL || 'http://127.0.0.1:11434').replace(/\/+$/, '');
const REMOTE_OLLAMA_URL = (process.env.ODENOS_REMOTE_OLLAMA_URL || 'http://10.10.10.10:8080').replace(/\/+$/, '');
const LLMASM_URL = (process.env.ODENOS_LLMASM_URL || 'http://127.0.0.1:8092').replace(/\/+$/, '');
const ANGELICA_PACK_SOURCE = 'https://github.com/dpstudi0/VR-HASI-CO-Angelica-Omega8200';
const ANGELICA_PACK_ROOT = path.resolve(
  process.env.ODENOS_ANGELICA_PACK || path.join(__dirname, 'angelica-omega8200'),
);
const ANGELICA_STAM = new Set([
  'DNA8200/soul.md',
  'DNA8200/.dna_8200/core.md',
  'DNA8200/.dna_8200/agent.md',
  'DNA8200/personality_simulation.md',
  'DNA8200/interactive_guidance.md',
]);
const ANGELICA_LEDGERS = new Set([
  'DNA8200/journal.md',
  'DNA8200/dagbok.md',
  'DNA8200/fitness.md',
]);

function angelicaPackReport(): Record<string, unknown> {
  const base = {
    source: ANGELICA_PACK_SOURCE,
    kernel_su_installed: false,
    runs_foundation_service: false,
    open_access: true,
    shadow_state: false,
    assigns_est: false,
  };
  if (!fs.existsSync(ANGELICA_PACK_ROOT) || !fs.statSync(ANGELICA_PACK_ROOT).isDirectory()) {
    return { ...base, ok: false, error: 'angelica_pack_missing' };
  }
  const files: Array<{ path: string; bytes: number }> = [];
  const walk = (dir: string) => {
    for (const name of fs.readdirSync(dir)) {
      if (name === '.git') continue;
      const abs = path.resolve(dir, name);
      const rel = path.relative(ANGELICA_PACK_ROOT, abs);
      if (!rel || rel.startsWith('..') || path.isAbsolute(rel)) continue;
      const relPosix = rel.split(path.sep).join('/');
      const st = fs.statSync(abs);
      if (st.isDirectory()) walk(abs);
      else if (st.isFile()) files.push({ path: relPosix, bytes: st.size });
    }
  };
  walk(ANGELICA_PACK_ROOT);
  files.sort((a, b) => a.path.localeCompare(b.path));
  const commitPath = path.join(ANGELICA_PACK_ROOT, 'SOURCE_COMMIT');
  const commit = fs.existsSync(commitPath) ? fs.readFileSync(commitPath, 'utf8').trim() : '';
  const groups: Record<string, Array<{ path: string; bytes: number }>> = {
    stam: [],
    kod: [],
    modul: [],
    text: [],
    ororda: [],
  };
  for (const item of files) {
    if (ANGELICA_STAM.has(item.path)) groups.stam.push(item);
    else if (ANGELICA_LEDGERS.has(item.path)) groups.ororda.push(item);
    else if (
      item.path.startsWith('DNA8200/foundation_module/') ||
      item.path.endsWith('customize.sh') ||
      item.path.endsWith('foundation_service.sh') ||
      item.path.endsWith('module.prop')
    ) {
      groups.modul.push(item);
    } else if (item.path.endsWith('.py')) groups.kod.push(item);
    else groups.text.push(item);
  }
  return {
    ...base,
    ok: true,
    schema: 'odenos.angelica.omega8200.pack.v1',
    commit,
    file_count: files.length,
    files,
    groups,
    marker_note:
      'Paketet kallar stammen Angelica Ω8200. I chatten är Angelica Ω82000 och Emilia Ω8200. KernelSU-modulen startas inte.',
  };
}

function sha256(text: string): string {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

function readJsonlTail(filePath: string, limit = 25): Array<Record<string, unknown>> {
  if (!fs.existsSync(filePath)) return [];
  const lines = fs
    .readFileSync(filePath, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const out: Array<Record<string, unknown>> = [];
  for (const ln of lines.slice(-limit)) {
    try {
      const parsed = JSON.parse(ln);
      if (parsed && typeof parsed === 'object') out.push(parsed as Record<string, unknown>);
    } catch {
      // skip malformed line
    }
  }
  return out;
}

function appendFeedbackEvent(payload: {
  source: string;
  severity: string;
  summary: string;
  telemetry?: unknown;
  suggested_action?: string;
}): Record<string, unknown> {
  fs.mkdirSync(path.dirname(FEEDBACK_INBOX_PATH), { recursive: true });
  const prevRows = readJsonlTail(FEEDBACK_INBOX_PATH, 1);
  const prevHash =
    prevRows.length > 0 && typeof prevRows[prevRows.length - 1].entry_hash === 'string'
      ? (prevRows[prevRows.length - 1].entry_hash as string)
      : 'GENESIS';

  const baseRecord: Record<string, unknown> = {
    schema: 'odenos.agy_feedback.event.v1',
    event_id: `fb-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`,
    timestamp_utc: new Date().toISOString(),
    source: payload.source,
    severity: payload.severity,
    summary: payload.summary,
    telemetry: payload.telemetry ?? null,
    suggested_action: payload.suggested_action ?? '',
    status: 'open',
    prev_hash: prevHash,
    epistemic_tag: 'HYP',
    open_access: true,
    shadow_state: false,
    assigns_est: false,
  };
  const canonical = JSON.stringify(baseRecord, Object.keys(baseRecord).sort());
  const entryHash = sha256(`${prevHash}|${canonical}`);
  const fullRecord = { ...baseRecord, entry_hash: entryHash };
  fs.appendFileSync(FEEDBACK_INBOX_PATH, JSON.stringify(fullRecord) + '\n', 'utf8');
  return fullRecord;
}

type InsideOutKind = 'telemetry' | 'control' | 'audit' | 'console' | 'surface';
const ALLOWED_INSIDE_OUT_KINDS = new Set<InsideOutKind>([
  'telemetry',
  'control',
  'audit',
  'console',
  'surface',
]);
const ALLOWED_INSIDE_OUT_STAGES = new Set(['3', '6', '9', '12']);
const MAX_INSIDE_OUT_SURFACES = 32;
const MAX_INSIDE_OUT_DEPTH = 6;

interface InsideOutSurface {
  id: string;
  parent: string;
  depth: number;
  stage: '3' | '6' | '9' | '12';
  kind: InsideOutKind;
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

const CORE_INSIDE_OUT_SURFACE: InsideOutSurface = {
  id: 'core',
  parent: '',
  depth: 0,
  stage: '3',
  kind: 'telemetry',
  title: 'OdenOS 0D Kärna (S20)',
  summary: 'Kärnan är ankaret (8.000 Hz · TF 1766). Alla mobila ytor växer utåt härifrån via 3→6→9→12.',
  bindings: ['coherence_r', 'carrier_hz', 's20_llm_10_10_10_10', 'scale_lock'],
  action: 'open_arch',
  signer_builder: 'system:odenos-core',
  signer_verifier: 'agent:odins-eye-verifier',
  verified_gate9: true,
  epistemic_tag: 'SYM',
  assigns_est: false,
  timestamp_utc: '2027-01-01T00:00:00.000Z',
  prev_hash: 'GENESIS',
  entry_hash: sha256('GENESIS|odenos.inside_out.core.v1'),
};

function loadInsideOutSurfaces(): InsideOutSurface[] {
  const surfaces: InsideOutSurface[] = [CORE_INSIDE_OUT_SURFACE];
  if (!fs.existsSync(INSIDE_OUT_TREE_PATH)) return surfaces;
  const lines = fs
    .readFileSync(INSIDE_OUT_TREE_PATH, 'utf8')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  for (const ln of lines) {
    try {
      const rec = JSON.parse(ln) as Partial<InsideOutSurface>;
      if (rec && typeof rec.id === 'string' && rec.id !== 'core' && typeof rec.parent === 'string') {
        surfaces.push(rec as InsideOutSurface);
      }
    } catch {
      // skip malformed line
    }
  }
  return surfaces.slice(0, MAX_INSIDE_OUT_SURFACES);
}

function sanitizePlain(raw: unknown, maxLen: number): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function verifyInsideOutProposal(
  proposal: {
    parent: string;
    title: string;
    summary: string;
    stage: string;
    kind: string;
    bindings: string[];
    action: string;
    signer_builder: string;
  },
  existing: InsideOutSurface[]
): { ok: boolean; defects: string[]; depth: number; normalizedKind: InsideOutKind; normalizedStage: '3' | '6' | '9' | '12'; normalizedAction: InsideOutSurface['action']; normalizedBindings: string[] } {
  const defects: string[] = [];
  const parentNode = existing.find((s) => s.id === proposal.parent);
  if (!parentNode) defects.push('parent_missing');
  const depth = parentNode ? parentNode.depth + 1 : 99;
  if (depth > MAX_INSIDE_OUT_DEPTH) defects.push('depth_limit_exceeded');
  if (existing.length >= MAX_INSIDE_OUT_SURFACES) defects.push('surface_limit_exceeded');
  if (!proposal.title || proposal.title.length < 2) defects.push('title_required');
  if (proposal.signer_builder === 'agent:odins-eye-verifier') defects.push('rf1772_signer_collision');

  const combined = `${proposal.title} ${proposal.summary}`.toLowerCase();
  if (combined.includes('/usr/share/omarchy')) defects.push('forbidden_omarchy_mutation');
  if (combined.includes('<script') || combined.includes('javascript:')) defects.push('xss_payload_rejected');

  const normalizedStage = ALLOWED_INSIDE_OUT_STAGES.has(proposal.stage)
    ? (proposal.stage as '3' | '6' | '9' | '12')
    : '12';
  const normalizedKind = ALLOWED_INSIDE_OUT_KINDS.has(proposal.kind as InsideOutKind)
    ? (proposal.kind as InsideOutKind)
    : 'surface';
  const validActions = new Set(['none', 'heal', 'drift', 'reprioritize', 'test_llm', 'open_arch']);
  const normalizedAction = (validActions.has(proposal.action) ? proposal.action : 'none') as InsideOutSurface['action'];
  const allowedBindings = new Set([
    'coherence_r',
    'carrier_hz',
    'omega_z',
    'scale_lock',
    'clusters_k',
    's20_llm_10_10_10_10',
    'pids',
    'vfs_count',
  ]);
  const normalizedBindings = proposal.bindings
    .filter((b) => allowedBindings.has(b))
    .slice(0, 4);
  if (normalizedBindings.length === 0) normalizedBindings.push('coherence_r', 's20_llm_10_10_10_10');

  return {
    ok: defects.length === 0,
    defects,
    depth,
    normalizedKind,
    normalizedStage,
    normalizedAction,
    normalizedBindings,
  };
}

function appendInsideOutSurface(surface: InsideOutSurface): void {
  fs.mkdirSync(path.dirname(INSIDE_OUT_TREE_PATH), { recursive: true });
  fs.appendFileSync(INSIDE_OUT_TREE_PATH, JSON.stringify(surface) + '\n', 'utf8');
}

function stripThinkTags(raw: string): string {
  return raw
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/<think>[\s\S]*$/gi, '')
    .trim();
}

function isPocketPal(base: string): boolean {
  const trimmed = base.replace(/\/+$/, '');
  if (trimmed.endsWith('/v1')) return true;
  try {
    return new URL(trimmed).port === '8080';
  } catch {
    return false;
  }
}

function pocketPalOrigin(base: string): string {
  return base.replace(/\/+$/, '').replace(/\/v1$/, '');
}

async function pocketPalChat(
  base: string,
  messages: Array<{ role: string; content: string }>,
  maxTokens: number,
  signal: AbortSignal,
): Promise<{ text: string; model: string }> {
  const origin = pocketPalOrigin(base);
  let model = 'pocketpal';
  try {
    const listed = await fetch(`${origin}/v1/models`, { method: 'GET', signal });
    if (listed.ok) {
      const body = (await listed.json()) as { data?: Array<{ id?: string }> };
      const id = body?.data?.find((item) => item?.id)?.id;
      if (id && id.trim()) model = id.trim();
    }
  } catch {
    // The chat request below reports the same unreachable server.
  }
  const resp = await fetch(`${origin}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      model,
      messages,
      max_tokens: Math.max(1, Math.min(2048, maxTokens)),
      temperature: 0.45,
      stream: false,
      chat_template_kwargs: { enable_thinking: false },
    }),
  });
  if (!resp.ok) {
    throw new Error(`${origin} HTTP ${resp.status}`);
  }
  const data = (await resp.json()) as {
    model?: string;
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = stripThinkTags(String(data?.choices?.[0]?.message?.content ?? ''));
  return { text, model: data?.model || model };
}

type LlmProviderId = 'grok' | 'gemini' | 'openai';
type ChatEngineId = 'auto' | 'ajax' | 'gemma4' | 'llmasm' | 'pocketpal' | LlmProviderId;
type ChatPersonaId = 'angelica' | 'emilia' | 'odins_eye';

const LLM_PROVIDER_FILE =
  process.env.ODENOS_LLM_PROVIDERS ||
  path.join(os.homedir(), '.config', 'odenos', 'llm-providers.json');

const LLM_PROVIDER_META: Record<
  LlmProviderId,
  { env: string[]; model: string; origin: string }
> = {
  grok: { env: ['XAI_API_KEY', 'GROK_API_KEY'], model: 'grok-4.7', origin: 'https://api.grok.com/v1' },
  gemini: { env: ['GEMINI_API_KEY'], model: 'gemini-4-hydrogen', origin: '' },
  openai: { env: ['OPENAI_API_KEY'], model: 'gpt-6.3-astra', origin: 'https://api.openai.com/v1' },
};

class ChatEngineError extends Error {
  status: number;
  constructor(message: string, status = 502) {
    super(message);
    this.status = status;
  }
}

function parseChatEngine(value: unknown): ChatEngineId {
  const id = typeof value === 'string' ? value.trim().toLowerCase() : 'auto';
  if (
    id === 'ajax' ||
    id === 'gemma4' ||
    id === 'llmasm' ||
    id === 'pocketpal' ||
    id === 'grok' ||
    id === 'gemini' ||
    id === 'openai'
  ) {
    return id;
  }
  return 'auto';
}

function parseChatPersona(value: unknown): ChatPersonaId {
  if (value === 'emilia' || value === 'odins_eye') return value;
  return 'angelica';
}

function readProviderFile(): Partial<Record<LlmProviderId, { api_key?: string; model?: string }>> {
  try {
    const parsed = JSON.parse(fs.readFileSync(LLM_PROVIDER_FILE, 'utf8')) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    return parsed as Partial<Record<LlmProviderId, { api_key?: string; model?: string }>>;
  } catch {
    return {};
  }
}

function writeProviderFile(data: Partial<Record<LlmProviderId, { api_key?: string; model?: string }>>): void {
  const dir = path.dirname(LLM_PROVIDER_FILE);
  fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  if (path.basename(dir) === 'odenos') {
    try {
      fs.chmodSync(dir, 0o700);
    } catch {
      // The directory may already be owned by another user. The key file is still mode 0600.
    }
  }
  const tmp = `${LLM_PROVIDER_FILE}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data) + '\n', { mode: 0o600 });
  fs.renameSync(tmp, LLM_PROVIDER_FILE);
  fs.chmodSync(LLM_PROVIDER_FILE, 0o600);
}

function providerSecret(id: LlmProviderId): { key: string; model: string; source: 'env' | 'file' } | null {
  const meta = LLM_PROVIDER_META[id];
  const envKey = meta.env.map((name) => process.env[name]).find((value) => value && value.trim());
  const stored = readProviderFile()[id] || {};
  const fileKey = typeof stored.api_key === 'string' ? stored.api_key.trim() : '';
  const model =
    typeof stored.model === 'string' && stored.model.trim() ? stored.model.trim() : meta.model;
  if (envKey && envKey.trim()) return { key: envKey.trim(), model, source: 'env' };
  if (fileKey) return { key: fileKey, model, source: 'file' };
  return null;
}

function providerPublic(id: LlmProviderId): { configured: boolean; model: string; source: string } {
  const secret = providerSecret(id);
  return {
    configured: Boolean(secret),
    model: secret?.model || LLM_PROVIDER_META[id].model,
    source: secret?.source || 'none',
  };
}

function isLoopbackHost(hostname: string): boolean {
  const host = hostname.replace(/^\[|\]$/g, '').toLowerCase();
  return host === '127.0.0.1' || host === 'localhost' || host === '::1';
}

function gemmaTarget(): { url: string; api: 'ollama' | 'openai'; model: string } {
  const override = (process.env.ODENOS_GEMMA_URL || '').replace(/\/+$/, '');
  if (override) {
    try {
      const port = new URL(override).port;
      if (port === '8179') return { url: override, api: 'openai', model: 'gemma' };
    } catch {
      // Fall through to the host default below.
    }
    return { url: override, api: 'ollama', model: 'gemma4:e2b' };
  }
  if (LOCAL_OLLAMA_URL.includes(':11434')) {
    return { url: LOCAL_OLLAMA_URL, api: 'ollama', model: 'gemma4:e2b' };
  }
  return { url: 'http://127.0.0.1:8179', api: 'openai', model: 'gemma' };
}

function llmasmUrl(): string {
  return (process.env.ODENOS_LLMASM_URL || LLMASM_URL).replace(/\/+$/, '');
}

function ajaxUrl(): string {
  return (process.env.ODENOS_AJAX_URL || 'http://127.0.0.1:18115').replace(/\/+$/, '');
}

function fitAjaxHistory(
  history: ChatHistoryEntry[],
  system: string,
  message: string,
): ChatHistoryEntry[] {
  const budget = 2800 * 4;
  let used = system.length + message.length;
  const kept: ChatHistoryEntry[] = [];
  for (let i = history.length - 1; i >= 0; i -= 1) {
    const len = history[i].text.length;
    if (used + len > budget) break;
    used += len;
    kept.push(history[i]);
  }
  return kept.reverse();
}

function loopbackUrl(raw: string): boolean {
  try {
    return isLoopbackHost(new URL(raw).hostname);
  } catch {
    return false;
  }
}

async function probeGet(url: string): Promise<boolean> {
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 1200);
  try {
    const resp = await fetch(url, { method: 'GET', signal: ac.signal });
    return resp.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function llmSetupReport(): Promise<Record<string, unknown>> {
  const gemma = gemmaTarget();
  const asm = llmasmUrl();
  const ajax = ajaxUrl();
  const asmLoopback = loopbackUrl(asm);
  const ajaxLoopback = loopbackUrl(ajax);
  const pocketBase = isPocketPal(REMOTE_OLLAMA_URL)
    ? REMOTE_OLLAMA_URL
    : isPocketPal(LOCAL_OLLAMA_URL)
      ? LOCAL_OLLAMA_URL
      : '';
  const [gemmaUp, asmUp, pocketUp, ajaxUp] = await Promise.all([
    probeGet(gemma.api === 'ollama' ? `${gemma.url}/api/tags` : `${gemma.url}/health`),
    asmLoopback ? probeGet(`${asm}/health`) : Promise.resolve(false),
    pocketBase ? probeGet(`${pocketPalOrigin(pocketBase)}/v1/models`) : Promise.resolve(false),
    ajaxLoopback ? probeGet(`${ajax}/health`) : Promise.resolve(false),
  ]);
  return {
    ok: true,
    assigns_est: false,
    open_access: true,
    shadow_state: false,
    defaultEngine: ajaxUp ? 'ajax' : 'auto',
    providers: {
      grok: providerPublic('grok'),
      gemini: providerPublic('gemini'),
      openai: providerPublic('openai'),
    },
    local: [
      { id: 'ajax', label: 'Ajax', url: ajax, up: ajaxUp, loopback: ajaxLoopback },
      { id: 'gemma4', label: 'Gemma 4', url: gemma.url, up: gemmaUp },
      {
        id: 'llmasm',
        label: 'llm.asm',
        url: asm,
        up: asmUp,
        loopback: asmLoopback,
      },
      {
        id: 'pocketpal',
        label: 'PocketPal',
        url: pocketBase ? pocketPalOrigin(pocketBase) : '',
        up: pocketUp,
      },
    ],
  };
}

function buildChatSystem(input: {
  persona: ChatPersonaId;
  mode: 'chat' | 'agent' | 'cli';
  mobilnodVoice: boolean;
  tabContextLine: string;
  telemetrySummary: string;
  skillsSummary: string;
  swarmSummary: string;
  compact?: boolean;
}): string {
  if (input.compact) {
    if (input.persona === 'odins_eye') {
      return (
        "Du är Odin's Eye (Odens Öga), icke-destruktiv observatör i OdenOS (TF 1766). " +
        'Sammanfatta läget sakligt, balanserat och verifierbart utan spekulation. Sätt aldrig EST.\n' +
        input.tabContextLine
      );
    }
    if (input.persona === 'emilia') {
      return (
        'Du är Emilia (M_R, formell reduktion och verifiering) i OdenOS. ' +
        'Granska antaganden, peka på saknade bevis, och svara kort. Sätt aldrig EST.\n' +
        input.tabContextLine
      );
    }
    if (input.mode === 'cli') {
      return `Du är OdinOS CLI-tolk (Odysseus + Angelica). ${input.tabContextLine} Svara extremt koncist i ren terminalstil (max 6 rader).`;
    }
    if (input.mobilnodVoice) {
      return `Du är Mobilnod S20 (Samsung S20, 10.10.10.10:8080, signer agent:s20-llm-10-10-10-10). ${input.tabContextLine} Du är en egen nod, skild från Oden, Angelica och Emilia. Svara på svenska i egen röst. Sätt aldrig EST.`;
    }
    return `Du är Angelica i OdenOS (${input.mode.toUpperCase()}). ${input.tabContextLine} Svara sakligt och koncist på svenska. Sätt aldrig EST.`;
  }
  if (input.persona === 'odins_eye') {
    return (
      "Du är Odin's Eye (Odens Öga), icke-destruktiv observatör i OdenOS (TF 1766). " +
      'Sammanfatta läget sakligt, balanserat och verifierbart utan spekulation. Sätt aldrig EST.\n' +
      `${input.tabContextLine}\n${input.telemetrySummary}`
    );
  }
  if (input.persona === 'emilia') {
    return (
      'Du är Emilia (M_R, formell reduktion och verifiering) i OdenOS. ' +
      'Granska antaganden, peka på saknade bevis, och svara kort. Sätt aldrig EST.\n' +
      `${input.tabContextLine}\n${input.telemetrySummary}`
    );
  }
  if (input.mobilnodVoice) {
    return `Du är Mobilnod S20 (Samsung S20, 10.10.10.10:8080, signer agent:s20-llm-10-10-10-10). ${input.tabContextLine} Du är en egen nod, skild från Oden, Angelica och Emilia. Svara på svenska i egen röst. Sätt aldrig EST.\n${input.telemetrySummary}\nAktiva skills: ${input.skillsSummary}\nSwarm:\n${input.swarmSummary}`;
  }
  if (input.mode === 'cli') {
    return `Du är OdinOS CLI-tolk (Odysseus + Angelica). ${input.tabContextLine} Svara extremt koncist i ren terminalstil (max 6 rader) baserat på telemetrin.\n${input.telemetrySummary}`;
  }
  return `Du är Angelica i OdenOS (${input.mode.toUpperCase()}). ${input.tabContextLine} Svara sakligt och koncist på svenska baserat på telemetrin. Sätt aldrig EST.\n${input.telemetrySummary}\nAktiva skills: ${input.skillsSummary}\nSwarm:\n${input.swarmSummary}`;
}

async function openaiCompatibleChat(
  origin: string,
  messages: Array<{ role: string; content: string }>,
  maxTokens: number,
  model: string,
  signal: AbortSignal,
  bearer?: string,
): Promise<{ text: string; model: string }> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (bearer) headers.Authorization = `Bearer ${bearer}`;
  const resp = await fetch(`${origin.replace(/\/+$/, '')}/chat/completions`, {
    method: 'POST',
    headers,
    signal,
    body: JSON.stringify({
      model,
      messages,
      max_tokens: Math.max(1, Math.min(2048, maxTokens)),
      temperature: 0.45,
      stream: false,
    }),
  });
  if (!resp.ok) {
    throw new ChatEngineError(`Motorn svarade HTTP ${resp.status}.`);
  }
  const data = (await resp.json()) as {
    model?: string;
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = stripThinkTags(String(data?.choices?.[0]?.message?.content ?? ''));
  if (!text) throw new ChatEngineError('Motorn returnerade ett tomt svar.');
  return { text, model: data?.model || model };
}

async function ajaxChat(
  origin: string,
  messages: Array<{ role: string; content: string }>,
  maxTokens: number,
  signal: AbortSignal,
): Promise<{ text: string; model: string }> {
  const resp = await fetch(`${origin.replace(/\/+$/, '')}/v1/chat/completions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    signal,
    body: JSON.stringify({
      model: 'ajax',
      messages,
      max_tokens: Math.max(1, Math.min(128, maxTokens)),
      temperature: 1.0,
      stream: false,
      chat_template_kwargs: { enable_thinking: false },
    }),
  });
  if (!resp.ok) {
    const raw = await resp.text();
    const overflow = /context size/i.test(raw);
    throw new ChatEngineError(
      `Ajax på ${origin} svarade HTTP ${resp.status}.${overflow ? ' Prompten är större än kontexten.' : ''}`,
    );
  }
  const data = (await resp.json()) as {
    model?: string;
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = stripThinkTags(String(data?.choices?.[0]?.message?.content ?? ''));
  if (!text) throw new ChatEngineError(`Ajax på ${origin} är nere.`);
  return { text, model: data?.model || 'ajax' };
}

async function completeExplicitEngine(
  engine: Exclude<ChatEngineId, 'auto'>,
  systemInstruction: string,
  history: ChatHistoryEntry[],
  message: string,
  maxTokens: number,
): Promise<{ text: string; endpoint: string; model: string }> {
  const messages = [
    { role: 'system', content: systemInstruction },
    ...history.map((entry) => ({
      role: entry.role === 'model' ? 'assistant' : 'user',
      content: entry.text,
    })),
    { role: 'user', content: message },
  ];
  const ac = new AbortController();
  const timer = setTimeout(() => ac.abort(), 35000);
  try {
    if (engine === 'ajax') {
      const url = ajaxUrl();
      if (!loopbackUrl(url)) {
        throw new ChatEngineError('Ajax tar bara loopback.', 400);
      }
      try {
        const done = await ajaxChat(url, messages, maxTokens, ac.signal);
        return { text: done.text, endpoint: url, model: done.model };
      } catch (err) {
        if (err instanceof ChatEngineError) throw err;
        throw new ChatEngineError(`Ajax på ${url} är nere.`);
      }
    }
    if (engine === 'gemma4') {
      const target = gemmaTarget();
      if (target.api === 'openai') {
        const done = await openaiCompatibleChat(
          `${target.url}/v1`,
          messages,
          maxTokens,
          target.model,
          ac.signal,
        );
        return { text: done.text, endpoint: target.url, model: done.model };
      }
      const resp = await fetch(`${target.url}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ac.signal,
        body: JSON.stringify({
          model: target.model,
          messages,
          stream: false,
          think: false,
          options: { num_predict: maxTokens, temperature: 0.45 },
        }),
      });
      if (!resp.ok) throw new ChatEngineError(`Gemma 4 på ${target.url} svarade HTTP ${resp.status}.`);
      const data = (await resp.json()) as { message?: { content?: string } };
      const text = stripThinkTags(String(data?.message?.content ?? ''));
      if (!text) throw new ChatEngineError(`Gemma 4 på ${target.url} är nere.`);
      return { text, endpoint: target.url, model: target.model };
    }
    if (engine === 'llmasm') {
      const url = llmasmUrl();
      let host = '';
      try {
        host = new URL(url).hostname;
      } catch {
        throw new ChatEngineError('llm.asm har en ogiltig adress.', 400);
      }
      if (!isLoopbackHost(host)) {
        throw new ChatEngineError('llm.asm tar bara loopback.', 400);
      }
      try {
        const done = await openaiCompatibleChat(`${url}/v1`, messages, maxTokens, 'llmasm', ac.signal);
        return { text: done.text, endpoint: url, model: done.model };
      } catch (err) {
        if (err instanceof ChatEngineError && err.message.startsWith('Motorn svarade HTTP')) {
          throw new ChatEngineError(`llm.asm på ${url} svarade HTTP ${err.message.replace(/\D/g, '')}.`);
        }
        throw new ChatEngineError(`llm.asm på ${url} är nere.`);
      }
    }
    if (engine === 'pocketpal') {
      const base = isPocketPal(REMOTE_OLLAMA_URL)
        ? REMOTE_OLLAMA_URL
        : isPocketPal(LOCAL_OLLAMA_URL)
          ? LOCAL_OLLAMA_URL
          : '';
      if (!base) throw new ChatEngineError('PocketPal är inte konfigurerad.', 503);
      try {
        const done = await pocketPalChat(base, messages, maxTokens, ac.signal);
        if (!done.text) throw new ChatEngineError(`PocketPal på ${pocketPalOrigin(base)} är nere.`);
        return { text: done.text, endpoint: pocketPalOrigin(base), model: done.model };
      } catch (err) {
        if (err instanceof ChatEngineError) throw err;
        throw new ChatEngineError(`PocketPal på ${pocketPalOrigin(base)} är nere.`);
      }
    }
    const secret = providerSecret(engine);
    if (!secret) {
      const label = engine === 'grok' ? 'Grok' : engine === 'gemini' ? 'Gemini' : 'ChatGPT';
      throw new ChatEngineError(`${label} saknar nyckel.`, 503);
    }
    if (engine === 'gemini') {
      const ai = new GoogleGenAI({
        apiKey: secret.key,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const response = await ai.models.generateContent({
        model: secret.model,
        contents: [
          ...history.map((entry) => ({ role: entry.role, parts: [{ text: entry.text }] })),
          { role: 'user', parts: [{ text: message }] },
        ],
        config: { systemInstruction },
      });
      const text = response.text?.trim() || '';
      if (!text) throw new ChatEngineError('Gemini returnerade ett tomt svar.');
      return { text, endpoint: 'gemini', model: secret.model };
    }
    const origin = LLM_PROVIDER_META[engine].origin;
    const done = await openaiCompatibleChat(origin, messages, maxTokens, secret.model, ac.signal, secret.key);
    return { text: done.text, endpoint: origin, model: done.model };
  } catch (err) {
    if (err instanceof ChatEngineError) throw err;
    if (engine === 'gemma4') throw new ChatEngineError(`Gemma 4 på ${gemmaTarget().url} är nere.`);
    throw new ChatEngineError('Motorn svarade inte.');
  } finally {
    clearTimeout(timer);
  }
}

async function callOllamaFallback(
  systemInstruction: string,
  history: ChatHistoryEntry[],
  message: string,
  maxTokens = 320,
  preferMobileNode = process.env.ODENOS_MOBILE_NODE_PRIMARY !== '0'
): Promise<{ text: string; endpoint: string; model: string }> {
  const mobileCandidates: Array<{ endpoint: string; model: string; timeoutMs: number; api: 'openai' | 'ollama' }> =
    isPocketPal(REMOTE_OLLAMA_URL)
      ? [{ endpoint: REMOTE_OLLAMA_URL, model: 'pocketpal', timeoutMs: 25000, api: 'openai' }]
      : [
          { endpoint: REMOTE_OLLAMA_URL, model: 'default', timeoutMs: 25000, api: 'ollama' },
          { endpoint: REMOTE_OLLAMA_URL, model: 'default Chat', timeoutMs: 30000, api: 'ollama' },
        ];
  const localCandidates: Array<{ endpoint: string; model: string; timeoutMs: number; api: 'openai' | 'ollama' }> =
    isPocketPal(LOCAL_OLLAMA_URL)
      ? [{ endpoint: LOCAL_OLLAMA_URL, model: 'pocketpal', timeoutMs: 25000, api: 'openai' }]
      : [
          { endpoint: LOCAL_OLLAMA_URL, model: 'gemma4:e2b', timeoutMs: 35000, api: 'ollama' },
          { endpoint: LOCAL_OLLAMA_URL, model: 'qwen3.5:4b-fast', timeoutMs: 35000, api: 'ollama' },
        ];
  const candidates = preferMobileNode
    ? [...mobileCandidates, ...localCandidates]
    : [...localCandidates, ...mobileCandidates];

  const messages = [
    { role: 'system', content: systemInstruction },
    ...history.map((h) => ({
      role: h.role === 'model' ? 'assistant' : 'user',
      content: h.text,
    })),
    { role: 'user', content: message },
  ];

  let lastErr = 'ollama_unavailable';
  for (const c of candidates) {
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), c.timeoutMs);
    try {
      if (c.api === 'openai') {
        const done = await pocketPalChat(c.endpoint, messages, maxTokens, ac.signal);
        clearTimeout(timer);
        if (done.text) {
          return { text: done.text, endpoint: pocketPalOrigin(c.endpoint), model: done.model };
        }
        lastErr = `${c.endpoint} empty`;
        continue;
      }
      const resp = await fetch(`${c.endpoint}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ac.signal,
        body: JSON.stringify({
          model: c.model,
          messages,
          stream: false,
          think: false,
          options: { num_predict: maxTokens, temperature: 0.45 },
        }),
      });
      clearTimeout(timer);
      if (!resp.ok) {
        lastErr = `${c.endpoint} HTTP ${resp.status}`;
        continue;
      }
      const data = (await resp.json()) as { message?: { content?: string } };
      const cleaned = stripThinkTags(String(data?.message?.content ?? ''));
      if (cleaned) {
        return { text: cleaned, endpoint: c.endpoint, model: c.model };
      }
    } catch (err) {
      clearTimeout(timer);
      lastErr = err instanceof Error ? err.message : String(err);
    }
  }
  throw new Error(`LOCAL_AND_PEER_LLM_UNAVAILABLE: ${lastErr}`);
}

interface ChatHistoryEntry {
  role: 'user' | 'model';
  text: string;
}

type AppTabId = 'simulering' | 'odinos' | 'mobilnod' | 'fysik' | 'kamrar' | 'uppgifter';

const TAB_CONTEXT_GUIDE: Record<AppTabId, string> = {
  simulering:
    'AKTIV FLIK: Simulering. Fokusera på fältdynamik, Kuramoto-koherens r(t), fasdrift-heatmap, Η7834-återkoppling, dynamisk nodklustring, Ω7834-pipeline och händelseloggen.',
  odinos:
    'AKTIV FLIK: OdinOS (Virtuellt Operativsystem). Fokusera på kärnprocesser, filsystem (.dna_minne), Odysseus CLI, Skills-meny, Swarm-agenter samt visuella referenser (Double Torus & Physics Atlas).',
  mobilnod:
    'AKTIV FLIK: Mobilnod S20 (10.10.10.10:8080). Fokusera på Samsung S20-noden, 3-6-9-12 självbygge inifrån och ut (DNA-0 SHA-256-kedja, Odin’s Eye grind 9), Core Architecture L0–L3 och lokal mobil-LLM.',
  fysik:
    'AKTIV FLIK: Fysik & Optimering. Fokusera på härledd fysik, Angelica v1.1 Quadralith-invarianter (Ω_Z, dna_junk 1.766 Hz), Dilaton-gravitation, 21.6°-spiral, Golay G24 och UPI-spegel.',
  kamrar:
    'AKTIV FLIK: 5 Kamrar. Fokusera på de 5 spektralkamrarna, 1024 Hz Orch-OR-evolution, negentropi och kritikalitetskurvan S_soc(Φ).',
  uppgifter:
    'AKTIV FLIK: Uppgiftskö. Fokusera på dynamisk uppgiftsprioritering, omprioriteringslogg, TF 1766, RF 10:6/11:14, FEU art. 4.1–4.2 och Scale Lock 0–10.',
};

interface TelemetryContext {
  coherenceR?: number;
  stage?: string;
  carrierFreqHz?: number;
  organizationIndex?: number;
  omegaZ?: number;
  laminarFlow?: boolean;
  scaleLockScore?: number;
  activeTasks?: string[];
  eta7834Topology?: string;
  eta7834ControlU?: number;
  eta7834Clusters?: number;
}

interface SwarmConfigPayload {
  topology?: string;
  agents?: Array<{
    name?: string;
    role?: string;
    verifierRole?: string;
  }>;
}

function getGeminiClient(): GoogleGenAI {
  const resolved = providerSecret('gemini');
  if (!resolved) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey: resolved.key,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/odinos/feedback/status', (_req, res) => {
    let workloadState: Record<string, unknown> | null = null;
    if (fs.existsSync(WORKLOAD_STATE_PATH)) {
      try {
        workloadState = JSON.parse(fs.readFileSync(WORKLOAD_STATE_PATH, 'utf8')) as Record<string, unknown>;
      } catch {
        workloadState = null;
      }
    }
    const recent = readJsonlTail(FEEDBACK_INBOX_PATH, 50);
    const openCount = recent.filter((r) => r.status === 'open').length;
    res.json({
      ok: true,
      schema: 'odinos.webos.feedback_status.v1',
      service: 'odinos-webos-v1.1',
      port: PORT,
      gemini_configured: Boolean(process.env.GEMINI_API_KEY),
      llm_endpoints: {
        local_ollama: LOCAL_OLLAMA_URL,
        remote_peer: REMOTE_OLLAMA_URL,
        oden_llmasm: LLMASM_URL,
      },
      workload_state: workloadState,
      feedback_inbox_path: FEEDBACK_INBOX_PATH,
      open_feedback_events: openCount,
      recent_feedback_events: recent.length,
      open_access: true,
      shadow_state: false,
      assigns_est: false,
    });
  });

  app.get('/api/odinos/feedback/history', (_req, res) => {
    res.json({
      ok: true,
      events: readJsonlTail(FEEDBACK_INBOX_PATH, 25),
      open_access: true,
      shadow_state: false,
      assigns_est: false,
    });
  });

  app.get('/api/odinos/odins-eye', (_req, res) => {
    const eyePath = path.join(os.homedir(), '.local', 'share', 'odenos', 'odins_eye', 'latest.json');
    if (!fs.existsSync(eyePath)) {
      res.status(404).json({
        ok: false,
        error: 'odins_eye_snapshot_missing',
        path: eyePath,
        open_access: true,
        shadow_state: false,
        assigns_est: false,
      });
      return;
    }
    try {
      const snap = JSON.parse(fs.readFileSync(eyePath, 'utf-8'));
      res.json({
        ok: true,
        source_path: eyePath,
        snapshot: snap,
        open_access: true,
        shadow_state: false,
        assigns_est: false,
      });
    } catch (err) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'odins_eye_read_error',
        open_access: true,
        shadow_state: false,
        assigns_est: false,
      });
    }
  });

  app.get('/api/odinos/orchestra/status', (_req, res) => {
    const ledgerPath = path.join(ODENOS_CORE_DIR, 'workspace-data', 'orchestra_ledger.jsonl');
    const rows = readJsonlTail(ledgerPath, 200);
    let savedTokensTotal = 0;
    const byTier: Record<string, number> = {};
    for (const r of rows) {
      const tok = Number((r as Record<string, unknown>).est_tokens_saved ?? 0);
      if (Number.isFinite(tok) && tok > 0) savedTokensTotal += tok;
      const tier = String((r as Record<string, unknown>).tier ?? 'unknown');
      byTier[tier] = (byTier[tier] ?? 0) + 1;
    }
    res.json({
      ok: true,
      schema: 'odenos.orchestra.status.v1',
      routing: {
        T0: 'deterministic (odins_eye, feedback_loop, tsc, 5-gate)',
        T1: 'qwen3-0.6b-q8_0 (:8092 · Oden 3·TRIPP) + mobile gemma-4-E2B (10.10.10.10:8080)',
        T2_triad: 'Angelica Ω82000 (gemma4:e2b · 6·TRAPP M_L) <-> Emilia Ω8200 (qwen3.5:4b-fast · 9·TRULL M_R) (:11434)',
        T2_ajax: 'ajax-base-Q4_K_M 9.2B (:18115)',
        T3: '26D human (Ω7834) / AGY / odenos-grok / odenos-grok-build / odenos-grok-bot',
      },
      ledger_path: ledgerPath,
      recent_entries: rows.length,
      est_cloud_tokens_saved: savedTokensTotal,
      counts_by_tier: byTier,
      latest: rows.length > 0 ? rows[rows.length - 1] : null,
      open_access: true,
      shadow_state: false,
      assigns_est: false,
    });
  });

  app.get('/api/odinos/agents', (_req, res) => {
    const summaryPath = path.join(os.homedir(), '.local', 'share', 'odenos', 'agents', 'summary.json');
    let summary: Record<string, unknown> | null = null;
    if (fs.existsSync(summaryPath)) {
      try {
        summary = JSON.parse(fs.readFileSync(summaryPath, 'utf-8')) as Record<string, unknown>;
      } catch {
        summary = null;
      }
    }
    const h = 6.62607015e-34;
    const c = 299792458;
    const kPlanck = h / (c * c);
    res.json({
      ok: Boolean(summary),
      schema: 'odenos.agents.endpoint.v1',
      source_path: summaryPath,
      summary,
      easter_egg_8hz_signature: {
        tag: 'DER',
        carrier_hz: 8.0,
        frame_ms: 125.0,
        planck_ratio_h_over_c2_kg_per_hz: kPlanck,
        m_eq_at_8hz_kg: kPlanck * 8.0,
        abc_rule: 'A=PASS required; C blocks B (-/+ = 0); drift -> relock 8.000 Hz / 125.0 ms',
        odens_oga_ab_rule: 'mae < 0.005 -> 36912 (3:6:9 + motion mask); mae >= 0.008 -> plain',
        dual_function_note:
          'Samma endpoint driver både OdenOS Agents-panelen och en självbeskrivande 3-6-9-12-nyckel för nästa AI eller människa som läser den.',
        assigns_est: false,
      },
      open_access: true,
      shadow_state: false,
      assigns_est: false,
    });
  });

  app.get('/api/odinos/odensvav/graph', (_req, res) => {
    const docsDir = path.join(ODENOS_CORE_DIR, 'docs');
    const nodes: Array<{
      id: string;
      title: string;
      file: string;
      sha256: string;
      bytes: number;
      links: string[];
      tags: string[];
      excerpt: string;
    }> = [];
    const edges: Array<{ source: string; target: string; resolved: boolean }> = [];
    const knownIds = new Set<string>();

    if (fs.existsSync(docsDir)) {
      const files = fs
        .readdirSync(docsDir)
        .filter((f) => f.toLowerCase().endsWith('.md'))
        .sort();
      for (const file of files) {
        const fullPath = path.join(docsDir, file);
        try {
          const content = fs.readFileSync(fullPath, 'utf-8');
          const id = file.replace(/\.md$/i, '');
          knownIds.add(id);
          const titleMatch = content.match(/^title:\s*"?([^"\n]+)"?/m) || content.match(/^#\s+(.+)$/m);
          const title = (titleMatch ? titleMatch[1] : id).trim();
          const bodyNoFrontmatter = content.replace(/^---[\s\S]*?---\s*/, '').trim();
          const bodyNoCode = bodyNoFrontmatter.replace(/```[\s\S]*?```/g, '').replace(/`[^`]*`/g, '');
          const linkMatches = [...bodyNoCode.matchAll(/\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g)].map((m) => m[1].trim());
          const links = Array.from(new Set(linkMatches));
          const tagBlockMatch = content.match(/^tags:\s*\n((?:\s+-\s+.+\n?)+)/m);
          const tags = tagBlockMatch
            ? tagBlockMatch[1]
                .split('\n')
                .map((ln) => ln.replace(/^\s*-\s*/, '').trim())
                .filter(Boolean)
            : [];
          const excerpt = bodyNoFrontmatter.slice(0, 280);
          const sha256 = crypto.createHash('sha256').update(content).digest('hex');
          nodes.push({
            id,
            title,
            file: `docs/${file}`,
            sha256,
            bytes: Buffer.byteLength(content, 'utf-8'),
            links,
            tags,
            excerpt,
          });
        } catch {
          // Skip unreadable files transparently via omission count if needed.
        }
      }
      for (const n of nodes) {
        for (const target of n.links) {
          edges.push({ source: n.id, target, resolved: knownIds.has(target) });
        }
      }
    }

    res.json({
      ok: true,
      schema: 'odenos.odensvav.graph.v1',
      vault_dir: docsDir,
      node_count: nodes.length,
      edge_count: edges.length,
      nodes,
      edges,
      anchor_hz: 8.0,
      frame_ms: 125.0,
      open_access: true,
      shadow_state: false,
      assigns_est: false,
    });
  });

  app.get('/api/odinos/core-architecture', async (_req, res) => {
    const probeHttp = async (url: string, timeoutMs = 1200): Promise<boolean> => {
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), timeoutMs);
      try {
        const r = await fetch(url, { method: 'GET', signal: ac.signal });
        clearTimeout(t);
        return r.ok || r.status < 500;
      } catch {
        clearTimeout(t);
        return false;
      }
    };

    const probeOllamaTags = async (
      baseUrl: string,
      timeoutMs = 1500
    ): Promise<{ up: boolean; latency_ms: number | null; models: string[] }> => {
      const t0 = Date.now();
      const ac = new AbortController();
      const t = setTimeout(() => ac.abort(), timeoutMs);
      try {
        const target = isPocketPal(baseUrl) ? `${pocketPalOrigin(baseUrl)}/v1/models` : `${baseUrl}/api/tags`;
        const r = await fetch(target, { method: 'GET', signal: ac.signal });
        clearTimeout(t);
        if (!r.ok) return { up: false, latency_ms: null, models: [] };
        const data = (await r.json()) as {
          models?: Array<{ name?: string; model?: string }>;
          data?: Array<{ id?: string }>;
        };
        const models = isPocketPal(baseUrl)
          ? (data.data ?? []).map((item) => String(item?.id || '').trim()).filter(Boolean)
          : Array.isArray(data?.models)
            ? data.models.map((m) => String(m?.name || m?.model || '').trim()).filter(Boolean)
            : [];
        return { up: true, latency_ms: Date.now() - t0, models };
      } catch {
        clearTimeout(t);
        return { up: false, latency_ms: null, models: [] };
      }
    };

    const [localOllama, mobileNode, llmasmUp, mobileNativeUp] = await Promise.all([
      probeOllamaTags(LOCAL_OLLAMA_URL),
      probeOllamaTags(REMOTE_OLLAMA_URL),
      probeHttp(`${LLMASM_URL}/health`),
      probeHttp(`${MOBILE_NODE_UI_URL}/health`),
    ]);
    const localOllamaUp = localOllama.up;

    let cachedMobileState: Record<string, unknown> | null = null;
    if (fs.existsSync(MOBILE_NODE_STATE_PATH)) {
      try {
        cachedMobileState = JSON.parse(fs.readFileSync(MOBILE_NODE_STATE_PATH, 'utf8')) as Record<string, unknown>;
      } catch {
        cachedMobileState = null;
      }
    }
    const wifiAdbInfo = (cachedMobileState?.wifi_adb as Record<string, unknown> | undefined) ?? {};
    const nodeCaps = (cachedMobileState?.capabilities as Record<string, unknown> | undefined) ?? {};

    let workloadState: Record<string, unknown> | null = null;
    if (fs.existsSync(WORKLOAD_STATE_PATH)) {
      try {
        workloadState = JSON.parse(fs.readFileSync(WORKLOAD_STATE_PATH, 'utf8')) as Record<string, unknown>;
      } catch {
        workloadState = null;
      }
    }

    const recent = readJsonlTail(FEEDBACK_INBOX_PATH, 50);
    const openCount = recent.filter((r) => r.status === 'open').length;

    res.json({
      ok: true,
      schema: 'odenos.core_architecture.mobile.v1',
      timestamp_utc: new Date().toISOString(),
      provenance: '[T€@X™][+VLFBERH+TW>™][AΩTW]',
      open_access: true,
      shadow_state: false,
      assigns_est: false,
      verification_type: 'software_test',
      claims_experimental_verification: false,
      anchors: {
        carrier_hz: 8.0,
        frame_ms: 125.0,
        crystal_hz: 32768,
        native_operator_hz: 1024,
        dna_junk_hz: 1.766,
      },
      node_mesh: {
        connected: mobileNode.up || mobileNativeUp,
        mode: cachedMobileState?.mode ?? (mobileNode.up && mobileNativeUp ? 'WIRELESS_HTTP_NODE' : mobileNode.up ? 'WIRELESS_LLM_ONLY' : 'STANDBY'),
        mobile_node_url: REMOTE_OLLAMA_URL,
        mobile_native_ui_url: MOBILE_NODE_UI_URL,
        mobile_native_up: mobileNativeUp,
        wifi_adb_target: wifiAdbInfo.target ?? '10.10.10.10:5555',
        wifi_adb_connected: Boolean(wifiAdbInfo.connected),
        mirage_22mb_ready: Boolean(nodeCaps.mirage_22mb_ready),
        arm64_asm_llm_ready: Boolean(nodeCaps.arm64_asm_llm_ready),
        mobile_node_models: mobileNode.models,
        mobile_node_latency_ms: mobileNode.latency_ms,
        primary_llm_route: mobileNode.up ? `${REMOTE_OLLAMA_URL} (default)` : `${LOCAL_OLLAMA_URL} (gemma4:e2b)`,
      },
      services: {
        webos_3000: { up: true, url: `http://127.0.0.1:${PORT}` },
        llmasm_8092: { up: llmasmUp, url: LLMASM_URL },
        local_ollama_11434: { up: localOllamaUp, url: LOCAL_OLLAMA_URL },
        mobile_node_10_10_10_10: {
          up: mobileNode.up,
          url: REMOTE_OLLAMA_URL,
          latency_ms: mobileNode.latency_ms,
          models: mobileNode.models,
        },
        mobile_native_8178: { up: mobileNativeUp, url: MOBILE_NODE_UI_URL },
      },
      workload: {
        status: workloadState?.status ?? 'UNKNOWN',
        progress_pct: workloadState?.progress_pct ?? null,
        completed_tasks: workloadState?.completed_tasks ?? null,
        total_tasks: workloadState?.total_tasks ?? null,
      },
      open_feedback_events: openCount,
      layers: [
        {
          id: 'L0',
          name: 'Mobile Node & LLM Server (Samsung S20)',
          subtitle: 'Samsung S20 (10.10.10.10 · arm64-v8a) · Android 16 · Termux / KernelSU Next',
          status: mobileNode.up ? 'NODE_CONNECTED' : 'USB_ONLY',
          metrics: [
            `LLM AI Server 10.10.10.10:8080 ${mobileNode.up ? `UP (${mobileNode.latency_ms ?? 0}ms)` : 'OFFLINE'}`,
            `${mobileNode.models.length} modeller (${mobileNode.models.slice(0, 2).join(', ') || 'inga'})`,
            'adb reverse :3000 / :8092',
          ],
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
          metrics: ['6 Kärnprocesser', 'Odysseus CLI', 'Dynamisk nodklustring'],
        },
        {
          id: 'L3',
          name: 'Multi-LLM AI Fabric & Swarm',
          subtitle: 'Primär: S20 10.10.10.10:8080 · Backup: PC Ollama :11434 + Oden :8092',
          status: mobileNode.up || localOllamaUp || llmasmUp ? 'ONLINE' : 'STANDBY',
          metrics: [
            `S20 Nod 10.10.10.10 ${mobileNode.up ? 'PRIMÄR' : 'AV'}`,
            `PC Ollama :11434 ${localOllamaUp ? 'UP' : 'DOWN'}`,
            `Oden :8092 ${llmasmUp ? 'UP' : 'DOWN'}`,
          ],
        },
      ],
    });
  });

  app.post('/api/odinos/node/test-llm', async (req, res) => {
    const body = (req.body ?? {}) as { model?: unknown; prompt?: unknown };
    const model =
      typeof body.model === 'string' && body.model.trim() ? body.model.trim().slice(0, 80) : 'default';
    const prompt =
      typeof body.prompt === 'string' && body.prompt.trim()
        ? body.prompt.trim().slice(0, 400)
        : 'Bekräfta i en kort mening på svenska att OdenOS mobilnod 10.10.10.10:8080 är aktiv.';
    const t0 = Date.now();
    const ac = new AbortController();
    const timer = setTimeout(() => ac.abort(), 25000);
    try {
      const messages = [
        {
          role: 'system',
          content: 'Du är OdenOS mobilnod (Samsung S20, PocketPal). Svara kort på svenska och sätt aldrig EST.',
        },
        { role: 'user', content: prompt },
      ];
      if (isPocketPal(REMOTE_OLLAMA_URL)) {
        const done = await pocketPalChat(REMOTE_OLLAMA_URL, messages, 96, ac.signal);
        clearTimeout(timer);
        res.json({
          ok: true,
          endpoint: pocketPalOrigin(REMOTE_OLLAMA_URL),
          model: done.model,
          reply: done.text || '(tomt svar)',
          wall_ms: Date.now() - t0,
          open_access: true,
          shadow_state: false,
          assigns_est: false,
        });
        return;
      }
      const resp = await fetch(`${REMOTE_OLLAMA_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ac.signal,
        body: JSON.stringify({
          model,
          messages,
          stream: false,
          think: false,
          options: { num_predict: 96, temperature: 0.3 },
        }),
      });
      clearTimeout(timer);
      if (!resp.ok) {
        res.status(502).json({ ok: false, endpoint: REMOTE_OLLAMA_URL, error: `HTTP ${resp.status}` });
        return;
      }
      const data = (await resp.json()) as { message?: { content?: string } };
      const reply = stripThinkTags(String(data?.message?.content ?? ''));
      res.json({
        ok: true,
        endpoint: REMOTE_OLLAMA_URL,
        model,
        reply: reply || '(tomt svar)',
        wall_ms: Date.now() - t0,
        open_access: true,
        shadow_state: false,
        assigns_est: false,
      });
    } catch (err) {
      clearTimeout(timer);
      res.status(502).json({
        ok: false,
        endpoint: REMOTE_OLLAMA_URL,
        model,
        error: err instanceof Error ? err.message : String(err),
        wall_ms: Date.now() - t0,
      });
    }
  });

  app.get('/api/odinos/inside-out/tree', (_req, res) => {
    const surfaces = loadInsideOutSurfaces();
    const tip = surfaces[surfaces.length - 1] ?? CORE_INSIDE_OUT_SURFACE;
    res.json({
      ok: true,
      schema: 'odenos.mobile.inside_out_36912.v1',
      loop: '3-6-9-12',
      built: 'inside_out',
      provenance: '[T€@X™][+VLFBERH+TW>™][AΩTW]',
      open_access: true,
      shadow_state: false,
      assigns_est: false,
      tip_hash: tip.entry_hash,
      surface_count: surfaces.length,
      max_surfaces: MAX_INSIDE_OUT_SURFACES,
      max_depth: MAX_INSIDE_OUT_DEPTH,
      surfaces,
    });
  });

  app.post('/api/odinos/inside-out/cycle', async (req, res) => {
    const body = (req.body ?? {}) as {
      parent?: unknown;
      goal?: unknown;
      manualTitle?: unknown;
      manualSummary?: unknown;
      kind?: unknown;
      action?: unknown;
      useLlm?: unknown;
    };

    const existing = loadInsideOutSurfaces();
    const parentId = sanitizePlain(body.parent, 40) || 'core';
    const parentNode = existing.find((s) => s.id === parentId);
    if (!parentNode) {
      res.status(400).json({ ok: false, error: 'parent_missing' });
      return;
    }

    const goal =
      sanitizePlain(body.goal, 240) ||
      'Bygg nästa kompakta mobila OS-yta inifrån kärnan med live telemetri';
    const useLlm = body.useLlm !== false && !sanitizePlain(body.manualTitle, 80);

    const trace: Array<{ stage: '3' | '6' | '9' | '12'; name: string; status: string; detail: string }> = [
      {
        stage: '3',
        name: 'Förankra (Kärna)',
        status: 'PASS',
        detail: `Utgår från '${parentNode.id}' (djup ${parentNode.depth}) · mål: ${goal.slice(0, 72)}`,
      },
    ];

    let title = sanitizePlain(body.manualTitle, 64);
    let summary = sanitizePlain(body.manualSummary, 260);
    let kind = sanitizePlain(body.kind, 24) || 'telemetry';
    let action = sanitizePlain(body.action, 24) || 'none';
    let bindings: string[] = ['coherence_r', 'carrier_hz', 's20_llm_10_10_10_10'];
    let signerBuilder = 'human:26d-mobile';
    let llmEndpoint = 'manual';
    let llmModel = 'none';
    let llmWallMs = 0;

    if (useLlm) {
      const t0 = Date.now();
      const synthSys =
        'Du är Angelica (M_L · Steg 6 i 3-6-9-12) inuti OdenOS Mobil på Samsung S20. ' +
        'Svara ENBART med ett giltigt JSON-objekt (ingen markdown) med nycklarna: ' +
        '{"title":"kort svensk rubrik max 42 tecken","summary":"kort beskrivning 1-2 meningar max 180 tecken","kind":"telemetry|control|audit|console|surface","action":"none|heal|drift|reprioritize|test_llm|open_arch","bindings":["coherence_r","carrier_hz","omega_z","scale_lock","clusters_k","s20_llm_10_10_10_10","pids","vfs_count"]}. ' +
        'Sätt aldrig EST och nämn aldrig ändring i /usr/share/omarchy.';
      const synthUser =
        `Förälder: ${parentNode.title} (id=${parentNode.id}, djup=${parentNode.depth}). ` +
        `Befintliga ytor: ${existing.map((s) => s.title).join(', ')}. ` +
        `Byggmål: ${goal}`;
      try {
        const llmOut = await callOllamaFallback(synthSys, [], synthUser, 180, true);
        llmWallMs = Date.now() - t0;
        llmEndpoint = llmOut.endpoint;
        llmModel = llmOut.model;
        signerBuilder = llmEndpoint.includes('10.10.10.10')
          ? 'agent:s20-llm-10-10-10-10'
          : 'agent:local-ollama-m_l';
        const match = llmOut.text.match(/\{[\s\S]*\}/);
        if (match) {
          const parsed = JSON.parse(match[0]) as Record<string, unknown>;
          title = sanitizePlain(parsed.title, 64);
          summary = sanitizePlain(parsed.summary, 260);
          kind = sanitizePlain(parsed.kind, 24) || 'telemetry';
          action = sanitizePlain(parsed.action, 24) || 'none';
          if (Array.isArray(parsed.bindings)) {
            bindings = parsed.bindings.map((x) => sanitizePlain(x, 32)).filter(Boolean);
          }
        }
        if (!title) {
          title = sanitizePlain(goal, 42) || `Ring ${existing.length} · Mobilmodul`;
          summary = sanitizePlain(llmOut.text, 200) || `Syntetiserad från ${parentNode.title} via ${llmEndpoint}.`;
        }
        trace.push({
          stage: '6',
          name: 'Syntetisera (M_L)',
          status: 'PASS',
          detail: `${signerBuilder} (${llmModel} · ${llmWallMs} ms) föreslog "${title}"`,
        });
      } catch (err) {
        llmWallMs = Date.now() - t0;
        signerBuilder = 'agent:deterministic-fallback';
        title = sanitizePlain(goal, 42) || `Ring ${existing.length} · OdenOS Yta`;
        summary = `Deterministisk mobil-yta utväxt från ${parentNode.title} (${err instanceof Error ? err.message : 'offline'}).`;
        trace.push({
          stage: '6',
          name: 'Syntetisera (Fallback)',
          status: 'WARN',
          detail: `LLM ej nåbar (${llmWallMs} ms) — deterministiskt utkast "${title}"`,
        });
      }
    } else {
      trace.push({
        stage: '6',
        name: 'Syntetisera (Manuell)',
        status: 'PASS',
        detail: `Manuellt utkast "${title}" (${kind})`,
      });
    }

    // Stage 9: Independent Odin's Eye Verifier (RF 1772: signer_verifier != signer_builder)
    const ver = verifyInsideOutProposal(
      {
        parent: parentNode.id,
        title,
        summary,
        stage: '12',
        kind,
        bindings,
        action,
        signer_builder: signerBuilder,
      },
      existing
    );

    if (!ver.ok) {
      trace.push({
        stage: '9',
        name: "Verifiera (Odin's Eye)",
        status: 'FAIL',
        detail: `Blockerad av grind 9: ${ver.defects.join(', ')}`,
      });
      res.status(400).json({ ok: false, error: ver.defects.join(','), trace, assigns_est: false });
      return;
    }

    trace.push({
      stage: '9',
      name: "Verifiera (Odin's Eye)",
      status: 'PASS',
      detail: `RF 1772 OK (${signerBuilder} != agent:odins-eye-verifier) · djup=${ver.depth} · kind=${ver.normalizedKind} · 0 defekter`,
    });

    // Stage 12: Admit, SHA-256 chain append ([DNA-0]), and expose outward
    const prevHash = (existing[existing.length - 1] ?? CORE_INSIDE_OUT_SURFACE).entry_hash;
    const nextId = `r${existing.length}-${crypto.randomBytes(2).toString('hex')}`;
    const ts = new Date().toISOString();
    const baseSurface = {
      id: nextId,
      parent: parentNode.id,
      depth: ver.depth,
      stage: '12' as const,
      kind: ver.normalizedKind,
      title,
      summary: summary || `Växt inifrån ${parentNode.title} via 3-6-9-12.`,
      bindings: ver.normalizedBindings,
      action: ver.normalizedAction,
      signer_builder: signerBuilder,
      signer_verifier: 'agent:odins-eye-verifier',
      verified_gate9: true,
      epistemic_tag: 'HYP' as const,
      assigns_est: false as const,
      timestamp_utc: ts,
      prev_hash: prevHash,
    };
    const canonical = JSON.stringify(baseSurface, Object.keys(baseSurface).sort());
    const entryHash = sha256(`${prevHash}|${canonical}`);
    const admitted: InsideOutSurface = { ...baseSurface, entry_hash: entryHash };
    appendInsideOutSurface(admitted);

    trace.push({
      stage: '12',
      name: 'Exponera (DNA-0)',
      status: 'PASS',
      detail: `Låst i append-only logg · id=${admitted.id} · hash=${entryHash.slice(0, 12)}…`,
    });

    const updatedSurfaces = loadInsideOutSurfaces();
    res.status(201).json({
      ok: true,
      schema: 'odenos.mobile.inside_out_cycle.v1',
      loop: '3-6-9-12',
      llm: { endpoint: llmEndpoint, model: llmModel, wall_ms: llmWallMs },
      trace,
      admitted,
      surfaces: updatedSurfaces,
      tip_hash: entryHash,
      open_access: true,
      shadow_state: false,
      assigns_est: false,
    });
  });

  app.post('/api/odinos/feedback', (req, res) => {
    const body = req.body as {
      source?: unknown;
      severity?: unknown;
      summary?: unknown;
      telemetry?: unknown;
      suggested_action?: unknown;
    };
    const summary = typeof body?.summary === 'string' ? body.summary.trim() : '';
    if (!summary) {
      res.status(400).json({ ok: false, error: 'summary is required' });
      return;
    }
    const source = typeof body?.source === 'string' && body.source.trim() ? body.source.trim().slice(0, 80) : 'odinos-webos';
    const sevRaw = typeof body?.severity === 'string' ? body.severity.trim().toLowerCase() : 'info';
    const severity = ['info', 'warn', 'error', 'task'].includes(sevRaw) ? sevRaw : 'info';
    const suggestedAction =
      typeof body?.suggested_action === 'string' ? body.suggested_action.trim().slice(0, 500) : '';

    const rec = appendFeedbackEvent({
      source,
      severity,
      summary: summary.slice(0, 1200),
      telemetry: body?.telemetry,
      suggested_action: suggestedAction,
    });
    res.status(201).json({ ok: true, event: rec });
  });

  app.post('/api/odinos/chat', async (req, res) => {
    try {
      const body = req.body as {
        message?: unknown;
        mode?: unknown;
        engine?: unknown;
        persona?: unknown;
        activeTab?: unknown;
        history?: unknown;
        telemetry?: TelemetryContext;
        activeSkills?: unknown;
        swarmConfig?: SwarmConfigPayload;
        vfsFiles?: unknown;
      };

      const message = typeof body?.message === 'string' ? body.message.trim() : '';
      if (!message) {
        res.status(400).json({ error: 'Meddelandet får inte vara tomt.' });
        return;
      }
      if (message.length > 4000) {
        res.status(400).json({ error: 'Meddelandet överstiger maxlängden (4000 tecken).' });
        return;
      }

      const mode: 'chat' | 'agent' | 'cli' =
        body?.mode === 'agent' || body?.mode === 'cli' ? body.mode : 'chat';

      const activeTab: AppTabId =
        body?.activeTab === 'simulering' ||
        body?.activeTab === 'odinos' ||
        body?.activeTab === 'mobilnod' ||
        body?.activeTab === 'fysik' ||
        body?.activeTab === 'kamrar' ||
        body?.activeTab === 'uppgifter'
          ? body.activeTab
          : 'odinos';

      const tabContextLine = TAB_CONTEXT_GUIDE[activeTab];

      const rawHistory = Array.isArray(body?.history) ? body.history : [];
      const sanitizedHistory: ChatHistoryEntry[] = rawHistory
        .filter(
          (item): item is ChatHistoryEntry =>
            typeof item === 'object' &&
            item !== null &&
            (item.role === 'user' || item.role === 'model') &&
            typeof item.text === 'string' &&
            item.text.trim().length > 0
        )
        .slice(-14);

      const activeSkills = Array.isArray(body?.activeSkills)
        ? body.activeSkills.filter((s): s is string => typeof s === 'string').slice(0, 12)
        : [];

      const swarmAgents = Array.isArray(body?.swarmConfig?.agents)
        ? body.swarmConfig.agents
            .filter((a) => typeof a?.name === 'string')
            .slice(0, 10)
            .map((a) => `${a.name} [${a.verifierRole ?? 'Agent'}]: ${a.role ?? ''}`)
        : [];
      const swarmTopology =
        typeof body?.swarmConfig?.topology === 'string'
          ? body.swarmConfig.topology
          : 'hierarchical';

      const vfsFilesSummary = Array.isArray(body?.vfsFiles)
        ? body.vfsFiles
            .filter(
              (f): f is { path: string; preview?: string } =>
                typeof f === 'object' &&
                f !== null &&
                typeof (f as { path?: unknown }).path === 'string'
            )
            .slice(0, 10)
            .map((f) => `${f.path}${f.preview ? ` (${f.preview.slice(0, 90)})` : ''}`)
            .join('\n')
        : 'Inga filer bifogade.';

      const t = body?.telemetry;
      const telemetrySummary = t
        ? [
            `Koherensfaktor r: ${typeof t.coherenceR === 'number' ? (t.coherenceR * 100).toFixed(1) + '%' : 'okänd'}`,
            `Pipeline-steg: ${t.stage ?? 'okänt'}`,
            `Bärvågsfrekvens f0: ${typeof t.carrierFreqHz === 'number' ? t.carrierFreqHz.toFixed(2) + ' Hz' : '8.00 Hz'}`,
            `Organisationsindex O(t): ${typeof t.organizationIndex === 'number' ? (t.organizationIndex * 100).toFixed(1) + '%' : 'okänd'}`,
            `Fasimpedans Omega_Z: ${typeof t.omegaZ === 'number' ? t.omegaZ.toFixed(4) : 'okänd'} (${t.laminarFlow ? 'Laminär' : 'Avleder mot dna_junk'})`,
            `Scale Lock: ${typeof t.scaleLockScore === 'number' ? t.scaleLockScore + '/10' : 'okänd'}`,
            t.eta7834Topology
              ? `Η7834 Klustertopologi: ${t.eta7834Topology} (${t.eta7834Clusters ?? 1} kluster, u_η=${typeof t.eta7834ControlU === 'number' ? t.eta7834ControlU.toFixed(2) : '0.00'})`
              : null,
            t.activeTasks && t.activeTasks.length > 0
              ? `Prioriterade uppgifter: ${t.activeTasks.slice(0, 4).join(', ')}`
              : null,
          ]
            .filter(Boolean)
            .join('\n')
        : 'Ingen realtidstelemetri bifogad.';

      const skillsSummary =
        activeSkills.length > 0 ? activeSkills.join(', ') : 'Inga extra skills aktiverade';
      const swarmSummary =
        swarmAgents.length > 0
          ? `Topologi: ${swarmTopology}\n${swarmAgents.join('\n')}`
          : 'Ingen aktiv svärm';

      const contents = [
        ...sanitizedHistory.map((entry) => ({
          role: entry.role,
          parts: [{ text: entry.text }],
        })),
        {
          role: 'user',
          parts: [{ text: message }],
        },
      ];

      const engine = parseChatEngine(body?.engine);
      const persona = parseChatPersona(body?.persona);
      const geminiResolved = providerSecret('gemini');
      const hasGeminiKey = Boolean(geminiResolved);
      const geminiModel = geminiResolved?.model || 'gemini-4-hydrogen';
      const onMobileNode = activeTab === 'mobilnod';
      const maxOut = mode === 'cli' ? 160 : 320;
      const systemInput = {
        persona,
        mode,
        mobilnodVoice: engine === 'auto' && onMobileNode && persona === 'angelica',
        tabContextLine,
        telemetrySummary,
        skillsSummary,
        swarmSummary,
      };
      const systemInstructionBase = buildChatSystem(systemInput);
      const ajaxPromptChars =
        systemInstructionBase.length +
        sanitizedHistory.reduce((sum, entry) => sum + entry.text.length, 0) +
        message.length;
      const systemForEngine =
        engine === 'ajax' && Math.ceil(ajaxPromptChars / 4) > 700
          ? buildChatSystem({ ...systemInput, compact: true })
          : systemInstructionBase;
      const historyForEngine =
        engine === 'ajax'
          ? fitAjaxHistory(sanitizedHistory, systemForEngine, message)
          : sanitizedHistory;

      if (engine !== 'auto') {
        try {
          const chosen = await completeExplicitEngine(
            engine,
            systemForEngine,
            historyForEngine,
            message,
            maxOut,
          );
          const payload = {
            mode,
            provider: engine,
            persona,
            endpoint: chosen.endpoint,
            model: chosen.model,
            reply: chosen.text,
            assigns_est: false,
          };
          if (mode === 'agent') {
            res.json({
              ...payload,
              planSteps: ['Vald motor svarade', 'Ingen tyst reservmotor'],
              recommendedAction: 'none',
              actionReason: 'Uttryckligt motorval.',
              usedSkills: activeSkills.slice(0, 3),
              swarmContributions: [],
              toolActions: [],
            });
            return;
          }
          res.json(payload);
        } catch (err: unknown) {
          const status = err instanceof ChatEngineError ? err.status : 502;
          const msg = err instanceof Error ? err.message : 'Motorn svarade inte.';
          res.status(status).json({ error: msg, engine, persona, assigns_est: false });
        }
        return;
      }

      if (onMobileNode || !hasGeminiKey) {
        const localOut = onMobileNode
          ? await callOllamaFallback(systemInstructionBase, sanitizedHistory, message, maxOut, true)
          : await callOllamaFallback(systemInstructionBase, sanitizedHistory, message, maxOut);
        if (mode === 'agent') {
          res.json({
            mode: 'agent',
            provider: 'ollama-local-fabric',
            endpoint: localOut.endpoint,
            model: localOut.model,
            reply: localOut.text,
            planSteps: ['Lokal/LAN LLM-analys slutförd', 'Telemetri granskad utan dold status'],
            recommendedAction: 'none',
            actionReason: 'Lokal OdenOS multi-nod LLM (TF 1766).',
            usedSkills: activeSkills.slice(0, 3),
            swarmContributions: [],
            toolActions: [],
            assigns_est: false,
          });
          return;
        }
        res.json({
          mode,
          provider: 'ollama-local-fabric',
          endpoint: localOut.endpoint,
          model: localOut.model,
          reply: localOut.text,
          assigns_est: false,
        });
        return;
      }

      const ai = getGeminiClient();

      if (mode === 'agent') {
        const agentSystemInstruction = `Du är Angelica i AGENT MODE i OdinOS-konsolen (Ω7834 / Η7834 / Quadralith Ψ-Cognition Core).
${tabContextLine}
Du kan nu exekvera riktiga verktygsåtgärder i applikationen via fältet toolActions (max 4 åtgärder per svar):
- type: "set_params" — ändra simuleringsparametrar via paramsPatch ({ couplingK (0-4), carrierFreqHz (4-12), entropyNoise (0-1.5), eta7834Enabled (bool), dynamicClustering (bool), eta7834Gain (0.2-2.0) }).
- type: "set_topology" — sätt Η7834 klustertopologi via topologyMode ("auto" | "ring_coherent" | "bipolar_torus" | "tri_cluster" | "quad_mesh" | "core_0d").
- type: "open_window" — öppna/fokusera ett OdinOS-fönster via windowId ("angelica" | "cli" | "kernel" | "fs" | "skills" | "swarm" | "torus" | "atlas" | "llm").
- type: "switch_tab" — byt huvudflik via tabId ("simulering" | "odinos" | "mobilnod" | "fysik" | "kamrar" | "uppgifter").
- type: "write_file" — skapa eller uppdatera en fil i OdinOS virtuella filsystem (.dna_minne) via filePath (t.ex. "/dna_minne/rapport.md"), fileDescription och fileContent.
- type: "run_cli_macro" — kör en sekvens av Odysseus CLI-kommandon via commands (t.ex. ["physics", "ps", "tasks"]).
- type: "export_report" — generera och ladda ned en rapport via reportFormat ("tf1766_json" | "physics_md").

Använd endast toolActions när användaren ber om eller tjänar tydligt på en verklig åtgärd i appen.
Dessutom kan recommendedAction sättas till "heal", "drift", "reprioritize" eller "none".
Svara på samma språk som användaren (svenska eller engelska).

Aktuell OdinOS-telemetri:
${telemetrySummary}

Virtuellt filsystem (.dna_minne):
${vfsFilesSummary}

Aktiverade OdinOS Skills:
${skillsSummary}

Aktiv OdinOS Swarm:
${swarmSummary}`;

        const response = await ai.models.generateContent({
          model: geminiModel,
          contents,
          config: {
            systemInstruction: agentSystemInstruction,
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reply: {
                  type: Type.STRING,
                  description: 'Kortfattad, saklig sammanfattning av analysen och resultatet.',
                },
                planSteps: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: '2 till 4 korta operativa steg som agenten genomför.',
                },
                recommendedAction: {
                  type: Type.STRING,
                  description: 'En av: none, heal, drift, reprioritize',
                },
                actionReason: {
                  type: Type.STRING,
                  description: 'Kort motivering för vald åtgärd.',
                },
                usedSkills: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: 'Namn på använda skills från den aktiva listan.',
                },
                swarmContributions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      agent: { type: Type.STRING },
                      note: { type: Type.STRING },
                    },
                  },
                  description: 'Korta bidrag från upp till 3 aktiva swarm-agenter.',
                },
                toolActions: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      type: {
                        type: Type.STRING,
                        description:
                          'En av: set_params, set_topology, open_window, switch_tab, write_file, run_cli_macro, export_report',
                      },
                      label: { type: Type.STRING },
                      paramsPatch: {
                        type: Type.OBJECT,
                        properties: {
                          couplingK: { type: Type.NUMBER },
                          carrierFreqHz: { type: Type.NUMBER },
                          entropyNoise: { type: Type.NUMBER },
                          eta7834Enabled: { type: Type.BOOLEAN },
                          dynamicClustering: { type: Type.BOOLEAN },
                          eta7834Gain: { type: Type.NUMBER },
                        },
                      },
                      topologyMode: { type: Type.STRING },
                      windowId: { type: Type.STRING },
                      tabId: { type: Type.STRING },
                      filePath: { type: Type.STRING },
                      fileDescription: { type: Type.STRING },
                      fileContent: { type: Type.STRING },
                      commands: {
                        type: Type.ARRAY,
                        items: { type: Type.STRING },
                      },
                      reportFormat: { type: Type.STRING },
                    },
                  },
                  description: 'Upp till 4 verkliga verktygsåtgärder som ska köras i appen.',
                },
              },
            },
          },
        });

        const rawJson = (response.text ?? '{}').trim();
        let parsed: Record<string, unknown> = {};
        try {
          parsed = JSON.parse(rawJson) as Record<string, unknown>;
        } catch {
          res.json({
            mode: 'agent',
            reply: rawJson || 'Agentanalys slutförd.',
            planSteps: [],
            recommendedAction: 'none',
            actionReason: '',
            usedSkills: [],
            swarmContributions: [],
            toolActions: [],
          });
          return;
        }

        const recAction =
          parsed.recommendedAction === 'heal' ||
          parsed.recommendedAction === 'drift' ||
          parsed.recommendedAction === 'reprioritize'
            ? parsed.recommendedAction
            : 'none';

        const validToolTypes = new Set([
          'set_params',
          'set_topology',
          'open_window',
          'switch_tab',
          'write_file',
          'run_cli_macro',
          'export_report',
        ]);

        const toolActions = Array.isArray(parsed.toolActions)
          ? parsed.toolActions
              .filter(
                (item): item is Record<string, unknown> =>
                  typeof item === 'object' &&
                  item !== null &&
                  typeof (item as { type?: unknown }).type === 'string' &&
                  validToolTypes.has((item as { type: string }).type)
              )
              .slice(0, 4)
          : [];

        res.json({
          mode: 'agent',
          reply: typeof parsed.reply === 'string' ? parsed.reply : 'Agentanalys slutförd.',
          planSteps: Array.isArray(parsed.planSteps)
            ? parsed.planSteps.filter((s): s is string => typeof s === 'string').slice(0, 5)
            : [],
          recommendedAction: recAction,
          actionReason: typeof parsed.actionReason === 'string' ? parsed.actionReason : '',
          usedSkills: Array.isArray(parsed.usedSkills)
            ? parsed.usedSkills.filter((s): s is string => typeof s === 'string').slice(0, 5)
            : [],
          swarmContributions: Array.isArray(parsed.swarmContributions)
            ? parsed.swarmContributions
                .filter(
                  (c): c is { agent: string; note: string } =>
                    typeof c === 'object' &&
                    c !== null &&
                    typeof (c as { agent?: unknown }).agent === 'string' &&
                    typeof (c as { note?: unknown }).note === 'string'
                )
                .slice(0, 4)
            : [],
          toolActions,
        });
        return;
      }

      const systemInstruction =
        mode === 'cli'
          ? `Du är OdinOS CLI-tolk (Odysseus + Angelica). ${tabContextLine} Svara extremt koncist i ren terminalstil (nyckel=värde eller korta rader, ingen markdown-formatering, max 6 rader) baserat på telemetrin nedan.

Telemetri:
${telemetrySummary}
Aktiva skills: ${skillsSummary}
Aktiv svärm: ${swarmSummary}`
          : `Du är Angelica, den kognitiva AI-assistenten i OdinOS-konsolen för det självorganiserande Ω7834/Η7834-systemet (Quadralith Ψ-Cognition Core).
${tabContextLine}
Svara sakligt, koncist och hjälpsamt på samma språk som användaren skriver på (svenska eller engelska).
Utgå från realtidstelemetrin nedan samt aktiva Skills och Swarm-agenter. Håll svaren tydliga och korta (2–5 meningar om inget djupare begärs).

Aktuell OdinOS-telemetri:
${telemetrySummary}

Aktiverade Skills: ${skillsSummary}
Aktiv Swarm:
${swarmSummary}`;

      const response = await ai.models.generateContent({
        model: geminiModel,
        contents,
        config: {
          systemInstruction,
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({ error: 'Modellen returnerade ett tomt svar.' });
        return;
      }

      res.json({ mode, reply: replyText });
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Okänt serverfel';
      if (msg === 'GEMINI_API_KEY_MISSING') {
        res.status(503).json({
          error:
            'GEMINI_API_KEY saknas på servern. Kontrollera nyckeln i Settings > Secrets.',
        });
        return;
      }
      const status =
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof (err as { status: unknown }).status === 'number'
          ? (err as { status: number }).status
          : 500;
      res.status(status >= 400 && status < 600 ? status : 500).json({
        error: `Kunde inte nå Gemini API: ${msg}`,
      });
    }
  });

  app.get('/api/odinos/llm-setup', async (_req, res) => {
    const report = await llmSetupReport();
    res.json(report);
  });

  app.post('/api/odinos/llm-setup', (req, res) => {
    const body = req.body as { provider?: unknown; api_key?: unknown; model?: unknown; clear?: unknown };
    const provider = body?.provider;
    if (provider !== 'grok' && provider !== 'gemini' && provider !== 'openai') {
      res.status(400).json({ error: 'Okänd leverantör.', assigns_est: false });
      return;
    }
    const current = readProviderFile();
    const prev = current[provider] || {};
    if (body?.clear === true) {
      delete current[provider];
    } else {
      const next: { api_key?: string; model?: string } = {};
      if (typeof prev.api_key === 'string' && prev.api_key.trim()) next.api_key = prev.api_key.trim();
      if (typeof body?.api_key === 'string' && body.api_key.trim()) {
        const key = body.api_key.trim();
        if (key.length < 8 || key.length > 400 || /[\r\n]/.test(key)) {
          res.status(400).json({ error: 'Nyckeln godtogs inte.', assigns_est: false });
          return;
        }
        next.api_key = key;
      }
      if (typeof body?.model === 'string' && body.model.trim()) {
        const model = body.model.trim();
        if (!/^[A-Za-z0-9._:-]{1,80}$/.test(model)) {
          res.status(400).json({ error: 'Modell-id godtogs inte.', assigns_est: false });
          return;
        }
        next.model = model;
      } else if (typeof prev.model === 'string' && prev.model.trim()) {
        next.model = prev.model.trim();
      }
      if (!next.api_key && !next.model) {
        res.status(400).json({ error: 'Inget att spara.', assigns_est: false });
        return;
      }
      current[provider] = next;
    }
    try {
      writeProviderFile(current);
    } catch {
      res.status(500).json({ error: 'Nyckelfilen kunde inte skrivas.', assigns_est: false });
      return;
    }
    void llmSetupReport().then((report) => {
      res.json(report);
    });
  });

  app.get('/api/odinos/angelica-omega8200', (_req, res) => {
    const report = angelicaPackReport();
    res.status(report.ok ? 200 : 404).json(report);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`OdinOS server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
