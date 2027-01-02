export type LlmEngine = 'auto' | 'ajax' | 'gemma4' | 'llmasm' | 'pocketpal' | 'grok' | 'gemini' | 'openai';
export type LlmPersona = 'angelica' | 'emilia' | 'odins_eye';

export const LLM_ENGINES: Array<{ id: LlmEngine; label: string }> = [
  { id: 'auto', label: 'Auto' },
  { id: 'ajax', label: 'Ajax' },
  { id: 'gemma4', label: 'Gemma 4' },
  { id: 'llmasm', label: 'llm.asm' },
  { id: 'pocketpal', label: 'PocketPal' },
  { id: 'grok', label: 'Grok' },
  { id: 'gemini', label: 'Gemini' },
  { id: 'openai', label: 'ChatGPT' },
];

export const LLM_PERSONAS: Array<{ id: LlmPersona; label: string }> = [
  { id: 'angelica', label: 'Angelica' },
  { id: 'emilia', label: 'Emilia' },
  { id: 'odins_eye', label: 'Odens öga' },
];

const STORAGE_KEY = 'odenos.llm.selection';
const TRIAL_KEY = 'odenos.llm.trial';
export const LLM_SELECTION_EVENT = 'odenos-llm-selection';

export function readLlmSelection(): { engine: LlmEngine; persona: LlmPersona } {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { engine: 'auto', persona: 'angelica' };
    const parsed = JSON.parse(raw) as { engine?: string; persona?: string };
    const engine = LLM_ENGINES.some((item) => item.id === parsed.engine)
      ? (parsed.engine as LlmEngine)
      : 'auto';
    const persona = LLM_PERSONAS.some((item) => item.id === parsed.persona)
      ? (parsed.persona as LlmPersona)
      : 'angelica';
    return { engine, persona };
  } catch {
    return { engine: 'auto', persona: 'angelica' };
  }
}

export function writeLlmSelection(next: { engine: LlmEngine; persona: LlmPersona }): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  window.dispatchEvent(new Event(LLM_SELECTION_EVENT));
}

/** One-shot trial: implicit Auto becomes Ajax while that server is up. A later manual choice stays. */
export function applyAjaxTrial(defaultEngine: unknown): { engine: LlmEngine; persona: LlmPersona } {
  const current = readLlmSelection();
  if (defaultEngine !== 'ajax') return current;
  try {
    if (localStorage.getItem(TRIAL_KEY) === 'ajax') return current;
    const raw = localStorage.getItem(STORAGE_KEY);
    const implicit = raw === null || current.engine === 'auto';
    if (!implicit) {
      localStorage.setItem(TRIAL_KEY, 'ajax');
      return current;
    }
    const next = { engine: 'ajax' as const, persona: current.persona };
    writeLlmSelection(next);
    localStorage.setItem(TRIAL_KEY, 'ajax');
    return next;
  } catch {
    return current;
  }
}
