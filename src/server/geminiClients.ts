import { GoogleGenAI } from '@google/genai';

let cachedDefaultAi: GoogleGenAI | null = null;
let cachedBetaAi: GoogleGenAI | null = null;

function requireApiKey(): string {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return apiKey;
}

export function getDefaultAi(): GoogleGenAI {
  const apiKey = requireApiKey();
  if (!cachedDefaultAi) {
    cachedDefaultAi = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedDefaultAi;
}

export function getBetaAi(): GoogleGenAI {
  const apiKey = requireApiKey();
  if (!cachedBetaAi) {
    cachedBetaAi = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return cachedBetaAi;
}

export interface GroundedSource {
  title: string;
  url: string;
}

// ---------------------------------------------------------------------------
// Centralized Rate-Limit Pacing, Retry/Backoff & Automatic Model Fallback
// ---------------------------------------------------------------------------

const MAX_CONCURRENT_GEMINI = 2;
const MIN_REQUEST_GAP_MS = 400;

let activeGeminiRequests = 0;
let lastRequestStartMs = 0;
let globalCooldownUntilMs = 0;
const waitQueue: Array<() => void> = [];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function acquireGeminiSlot(): Promise<void> {
  while (activeGeminiRequests >= MAX_CONCURRENT_GEMINI) {
    await new Promise<void>((resolve) => waitQueue.push(resolve));
  }
  activeGeminiRequests += 1;

  const now = Date.now();
  const earliestNext = Math.max(lastRequestStartMs + MIN_REQUEST_GAP_MS, globalCooldownUntilMs);
  if (earliestNext > now) {
    await sleep(earliestNext - now);
  }
  lastRequestStartMs = Date.now();
}

function releaseGeminiSlot(): void {
  activeGeminiRequests = Math.max(0, activeGeminiRequests - 1);
  const next = waitQueue.shift();
  if (next) next();
}

export function isRateLimitError(err: unknown): boolean {
  if (!err) return false;
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const st = (err as { status?: unknown }).status;
    if (st === 429) return true;
  }
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes('429') ||
    msg.includes('rate exceeded') ||
    msg.includes('rate limit') ||
    msg.includes('resource_exhausted') ||
    msg.includes('quota') ||
    msg.includes('too many requests')
  );
}

function isTransientServerError(err: unknown): boolean {
  if (typeof err === 'object' && err !== null && 'status' in err) {
    const st = (err as { status?: unknown }).status;
    if (st === 503 || st === 504 || st === 502) return true;
  }
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return msg.includes('503') || msg.includes('overloaded') || msg.includes('unavailable');
}

export interface RetryOptions<T> {
  maxRetries?: number;
  baseDelayMs?: number;
  fallbackFn?: () => Promise<T>;
}

export async function callGeminiWithRetry<T>(
  fn: () => Promise<T>,
  options: RetryOptions<T> = {}
): Promise<T> {
  const maxRetries = options.maxRetries ?? 2;
  const baseDelayMs = options.baseDelayMs ?? 1400;
  let lastErr: unknown;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    await acquireGeminiSlot();
    try {
      const result = await fn();
      releaseGeminiSlot();
      return result;
    } catch (err) {
      releaseGeminiSlot();
      lastErr = err;

      const rateLimited = isRateLimitError(err);
      const transient = isTransientServerError(err);

      if (rateLimited) {
        // Set a modest global cooldown so concurrent callers pace themselves
        const cooldownMs = Math.min(8000, baseDelayMs * Math.pow(2, attempt));
        globalCooldownUntilMs = Math.max(globalCooldownUntilMs, Date.now() + cooldownMs);

        // Immediately try lighter fallback model on first 429 if provided
        if (options.fallbackFn && attempt === 0) {
          await sleep(650);
          await acquireGeminiSlot();
          try {
            const fallbackRes = await options.fallbackFn();
            releaseGeminiSlot();
            return fallbackRes;
          } catch (fbErr) {
            releaseGeminiSlot();
            lastErr = fbErr;
            if (!isRateLimitError(fbErr)) {
              throw fbErr;
            }
          }
        }
      }

      if ((rateLimited || transient) && attempt < maxRetries) {
        const jitter = Math.floor(Math.random() * 350);
        const delayMs = baseDelayMs * Math.pow(2, attempt) + jitter;
        await sleep(delayMs);
        continue;
      }

      throw lastErr;
    }
  }

  throw lastErr;
}

type InteractionCreateParams = Parameters<GoogleGenAI['interactions']['create']>[0];

/**
 * Executes an `ai.interactions.create` call with centralized pacing, retry/backoff,
 * and automatic downgrade from `gemini-helium` -> `gemini-3.5-flash-lite` if 429 occurs.
 */
export async function runInteractionResilient(
  ai: GoogleGenAI,
  params: InteractionCreateParams
): Promise<{ interaction: Awaited<ReturnType<GoogleGenAI['interactions']['create']>>; usedModel: string }> {
  const primaryModel =
    'model' in params && typeof params.model === 'string' ? params.model : 'gemini-helium';
  const canFallbackToLite = primaryModel !== 'gemini-3.5-flash-lite';

  let usedModel = primaryModel;

  const interaction = await callGeminiWithRetry(
    async () => {
      usedModel = primaryModel;
      return ai.interactions.create(params);
    },
    {
      maxRetries: 2,
      baseDelayMs: 1300,
      fallbackFn: canFallbackToLite
        ? async () => {
            usedModel = 'gemini-3.5-flash-lite';
            // Strip helium-only options (google_search / thinking_level) on flash-lite fallback
            const liteParams: Record<string, unknown> = {
              ...params,
              model: 'gemini-3.5-flash-lite',
            };
            delete liteParams.tools;
            delete liteParams.generation_config;
            return ai.interactions.create(liteParams as InteractionCreateParams);
          }
        : undefined,
    }
  );

  return { interaction, usedModel };
}

// ---------------------------------------------------------------------------
// In-Memory LRU Cache for Text Embeddings (eliminates repeated burst calls)
// ---------------------------------------------------------------------------

const EMBED_CACHE_MAX = 250;
const embedVectorCache = new Map<string, number[]>();

export function getCachedEmbedding(key: string): number[] | undefined {
  const existing = embedVectorCache.get(key);
  if (existing) {
    // Refresh LRU position
    embedVectorCache.delete(key);
    embedVectorCache.set(key, existing);
  }
  return existing;
}

export function setCachedEmbedding(key: string, vec: number[]): void {
  if (embedVectorCache.has(key)) {
    embedVectorCache.delete(key);
  } else if (embedVectorCache.size >= EMBED_CACHE_MAX) {
    const oldestKey = embedVectorCache.keys().next().value;
    if (oldestKey !== undefined) {
      embedVectorCache.delete(oldestKey);
    }
  }
  embedVectorCache.set(key, vec);
}

export function extractInteractionOutput(interaction: unknown): {
  text: string;
  sources: GroundedSource[];
} {
  const obj = interaction as {
    output_text?: string;
    steps?: Array<{
      type?: string;
      content?: Array<{
        type?: string;
        text?: string;
        annotations?: Array<{
          type?: string;
          source?: string;
          title?: string;
          url?: string;
        }>;
      }>;
    }>;
  };

  const partsText: string[] = [];
  const sourceMap = new Map<string, GroundedSource>();

  for (const step of obj?.steps ?? []) {
    if (step?.type !== 'model_output' || !Array.isArray(step.content)) continue;
    for (const part of step.content) {
      if (part?.type === 'text' && typeof part.text === 'string') {
        partsText.push(part.text);
      }
      if (Array.isArray(part?.annotations)) {
        for (const ann of part.annotations) {
          if (ann?.type === 'url_citation') {
            const url =
              typeof ann.source === 'string'
                ? ann.source
                : typeof ann.url === 'string'
                  ? ann.url
                  : '';
            if (url && /^https?:\/\//i.test(url)) {
              const title =
                typeof ann.title === 'string' && ann.title.trim()
                  ? ann.title.trim()
                  : new URL(url).hostname;
              if (!sourceMap.has(url)) {
                sourceMap.set(url, { title, url });
              }
            }
          }
        }
      }
    }
  }

  const text =
    (typeof obj?.output_text === 'string' && obj.output_text.trim()) ||
    partsText.join('\n').trim();

  return {
    text,
    sources: Array.from(sourceMap.values()),
  };
}

export function formatGeminiError(err: unknown): {
  status: number;
  error: string;
  rateLimited: boolean;
  retryAfterSec?: number;
} {
  const msg = err instanceof Error ? err.message : 'Okänt serverfel';
  if (msg === 'GEMINI_API_KEY_MISSING') {
    return {
      status: 503,
      error: 'GEMINI_API_KEY saknas på servern. Kontrollera nyckeln i Settings > Secrets.',
      rateLimited: false,
    };
  }
  if (isRateLimitError(err)) {
    const retryAfterSec = 15;
    return {
      status: 429,
      error: `Gemini API-kvoten är tillfälligt full (Rate exceeded). Vänta ${retryAfterSec} sek och försök igen — lokala CLI-kommandon (/biosync, /quad27d, /tir, /sanitize, /audit) fungerar direkt utan API-kvot.`,
      rateLimited: true,
      retryAfterSec,
    };
  }
  const status =
    typeof err === 'object' &&
    err !== null &&
    'status' in err &&
    typeof (err as { status: unknown }).status === 'number'
      ? (err as { status: number }).status
      : 500;
  return {
    status: status >= 400 && status < 600 ? status : 500,
    error: `Kunde inte nå Gemini API: ${msg}`,
    rateLimited: false,
  };
}
