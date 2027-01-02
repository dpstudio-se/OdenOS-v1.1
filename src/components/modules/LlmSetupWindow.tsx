import React, { useEffect, useId, useState } from 'react';
import {
  LLM_ENGINES,
  LLM_PERSONAS,
  LLM_SELECTION_EVENT,
  LlmEngine,
  LlmPersona,
  applyAjaxTrial,
  readLlmSelection,
  writeLlmSelection,
} from '../../engine/llmSelection';

type ProviderId = 'grok' | 'openai' | 'deepseek' | 'gemini';

type ProviderRow = {
  configured?: boolean;
  model?: string;
  source?: string;
  login_url?: string;
  auth?: string;
};
type LocalRow = { id: string; label: string; url: string; up: boolean; loopback?: boolean };

type SetupReport = {
  providers?: Partial<Record<ProviderId, ProviderRow>>;
  local?: LocalRow[];
  defaultEngine?: string;
  oauth_token?: boolean;
};

const CLOUD: Array<{ id: ProviderId; label: string; login: string }> = [
  { id: 'grok', label: 'Grok', login: 'https://console.x.ai/team/default/api-keys' },
  { id: 'openai', label: 'OpenAI', login: 'https://platform.openai.com/api-keys' },
  { id: 'deepseek', label: 'DeepSeek', login: 'https://platform.deepseek.com/api_keys' },
  { id: 'gemini', label: 'Gemini', login: 'https://aistudio.google.com/apikey' },
];

function blankText(): Record<ProviderId, string> {
  return { grok: '', openai: '', deepseek: '', gemini: '' };
}

function blankShown(): Record<ProviderId, boolean> {
  return { grok: false, openai: false, deepseek: false, gemini: false };
}

const controlClass =
  'min-h-12 w-full rounded border border-[#263247] bg-[#080B10] px-3 text-base font-mono text-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300';

const buttonClass =
  'inline-flex min-h-12 items-center rounded px-3 text-base font-mono focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-300';

export const LlmSetupWindow: React.FC = () => {
  const baseId = useId();
  const [report, setReport] = useState<SetupReport | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [selection, setSelection] = useState(readLlmSelection);
  const [keys, setKeys] = useState<Record<ProviderId, string>>(blankText);
  const [models, setModels] = useState<Record<ProviderId, string>>(blankText);
  const [shown, setShown] = useState<Record<ProviderId, boolean>>(blankShown);
  const [busy, setBusy] = useState('');
  const [routerPrompt, setRouterPrompt] = useState('');
  const [routerTargets, setRouterTargets] = useState<LlmEngine[]>(() =>
    LLM_ENGINES.filter((e) => e.id !== 'auto').slice(0, 3).map((e) => e.id),
  );
  const [routerBusy, setRouterBusy] = useState(false);
  const [routerResults, setRouterResults] = useState<
    Array<{ engine: LlmEngine; label: string; ok: boolean; latencyMs: number; model: string; text: string }>
  >([]);

  const toggleRouterTarget = (id: LlmEngine) => {
    setRouterTargets((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const runRouterCompare = async () => {
    const prompt = routerPrompt.trim();
    if (!prompt || routerTargets.length === 0 || routerBusy) return;
    setRouterBusy(true);
    setRouterResults([]);
    try {
      const settled = await Promise.allSettled(
        routerTargets.map(async (engine) => {
          const label = LLM_ENGINES.find((e) => e.id === engine)?.label || engine;
          const t0 = performance.now();
          const res = await fetch('/api/odinos/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              message: prompt,
              engine,
              persona: selection.persona,
              mode: 'chat',
              history: [],
            }),
          });
          const latencyMs = Math.round(performance.now() - t0);
          const data = (await res.json()) as {
            reply?: string;
            text?: string;
            backend?: string;
            model?: string;
            error?: string;
          };
          if (!res.ok) {
            return {
              engine,
              label,
              ok: false,
              latencyMs,
              model: data.backend || data.model || engine,
              text: data.error || `HTTP ${res.status}`,
            };
          }
          return {
            engine,
            label,
            ok: true,
            latencyMs,
            model: data.model || data.backend || engine,
            text: (data.reply || data.text || '(tomt svar)').slice(0, 1200),
          };
        }),
      );
      setRouterResults(
        settled.map((s, idx) => {
          if (s.status === 'fulfilled') return s.value;
          const engine = routerTargets[idx];
          const label = LLM_ENGINES.find((e) => e.id === engine)?.label || engine;
          return {
            engine,
            label,
            ok: false,
            latencyMs: 0,
            model: engine,
            text: s.reason instanceof Error ? s.reason.message : String(s.reason),
          };
        }),
      );
    } finally {
      setRouterBusy(false);
    }
  };

  const load = () => {
    const ctrl = new AbortController();
    fetch('/api/odinos/llm-setup', { signal: ctrl.signal, cache: 'no-store' })
      .then(async (res) => {
        const data = (await res.json()) as SetupReport & { error?: string };
        if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
        setReport(data);
        setSelection(applyAjaxTrial(data.defaultEngine));
        setModels({
          grok: data.providers?.grok?.model || '',
          openai: data.providers?.openai?.model || '',
          deepseek: data.providers?.deepseek?.model || '',
          gemini: data.providers?.gemini?.model || '',
        });
        setError('');
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Kunde inte läsa inställningarna.');
      });
    return () => ctrl.abort();
  };

  useEffect(() => {
    return load();
  }, []);

  useEffect(() => {
    const sync = () => setSelection(readLlmSelection());
    window.addEventListener(LLM_SELECTION_EVENT, sync);
    return () => window.removeEventListener(LLM_SELECTION_EVENT, sync);
  }, []);

  const saveSelection = (engine: LlmEngine, persona: LlmPersona) => {
    const next = { engine, persona };
    setSelection(next);
    writeLlmSelection(next);
  };

  const saveProvider = async (id: ProviderId, clear = false) => {
    setBusy(id);
    setError('');
    setNotice('');
    const typed = keys[id];
    try {
      const res = await fetch('/api/odinos/llm-setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          clear
            ? { provider: id, clear: true }
            : { provider: id, api_key: typed, model: models[id] },
        ),
      });
      const data = (await res.json()) as SetupReport & { error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setReport(data);
      setKeys((prev) => ({ ...prev, [id]: '' }));
      if (typed && JSON.stringify(data).includes(typed)) {
        setError('Nyckeln syntes i svaret och sparades inte i vyn.');
        return;
      }
      const label = CLOUD.find((item) => item.id === id)?.label || id;
      setNotice(clear ? `${label}-nyckeln glömdes på den här maskinen.` : `${label}-nyckeln sparades på den här maskinen.`);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Kunde inte spara.');
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="h-full overflow-auto space-y-3 px-1 py-1 text-slate-200">
      <h2 id={`${baseId}-h`} className="text-base font-mono text-cyan-200">
        LLM-inställningar
      </h2>
      <p id={`${baseId}-status`} className="text-sm text-slate-300" role="status" aria-live="polite">
        {error || notice || 'Nyckeln stannar på den här maskinen och skickas inte tillbaka till vyn.'}
      </p>
      <section aria-labelledby={`${baseId}-cloud`} className="space-y-3">
        <h3 id={`${baseId}-cloud`} className="text-sm font-mono text-slate-300">
          Moln
        </h3>
        <p id={`${baseId}-auth`} className="text-sm text-slate-400">
          Logga in öppnar leverantörens sida i en ny flik. OdenOS tar inte emot någon OAuth-token.
          Klistra in API-nyckeln här.
        </p>
        {CLOUD.map((provider) => {
          const row = report?.providers?.[provider.id];
          const keyId = `${baseId}-${provider.id}-key`;
          const modelId = `${baseId}-${provider.id}-model`;
          const revealId = `${baseId}-${provider.id}-reveal`;
          const login = row?.login_url || provider.login;
          return (
            <form
              key={provider.id}
              method="post"
              aria-labelledby={`${baseId}-${provider.id}-legend`}
              className="space-y-2 rounded-md border border-[#263247] px-3 py-3"
              onSubmit={(event) => {
                event.preventDefault();
                void saveProvider(provider.id);
              }}
            >
              <p id={`${baseId}-${provider.id}-legend`} className="text-sm font-mono text-slate-200">
                {provider.label}
                <span> · {row?.configured ? 'konfigurerad' : 'saknas'}</span>
                {row?.source === 'env' ? <span> · miljö</span> : null}
              </p>
              <a
                href={login}
                target="_blank"
                rel="noopener noreferrer"
                className={`${buttonClass} border border-[#263247] text-cyan-200`}
              >
                Logga in hos {provider.label}
              </a>
              <label htmlFor={keyId} className="block py-1 text-sm font-mono text-slate-300">
                API-nyckel
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id={keyId}
                  name={`${provider.id}-api-key`}
                  type={shown[provider.id] ? 'text' : 'password'}
                  value={keys[provider.id]}
                  autoComplete="off"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="done"
                  aria-describedby={`${baseId}-auth ${revealId}`}
                  onChange={(event) => setKeys((prev) => ({ ...prev, [provider.id]: event.target.value }))}
                  className={`${controlClass} min-w-0 flex-1`}
                />
                <button
                  type="button"
                  aria-pressed={shown[provider.id]}
                  aria-describedby={revealId}
                  onClick={() => setShown((prev) => ({ ...prev, [provider.id]: !prev[provider.id] }))}
                  className={`${buttonClass} border border-[#263247] text-slate-200`}
                >
                  {shown[provider.id] ? 'Dölj' : 'Visa'}
                </button>
              </div>
              <span id={revealId} className="absolute h-px w-px overflow-hidden [clip-path:inset(50%)]">
                Visning skriver nyckeln i klartext på skärmen.
              </span>
              <label htmlFor={modelId} className="block py-1 text-sm font-mono text-slate-300">
                Modell-id
              </label>
              <input
                id={modelId}
                name={`${provider.id}-model`}
                type="text"
                value={models[provider.id]}
                autoComplete="off"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                enterKeyHint="done"
                onChange={(event) => setModels((prev) => ({ ...prev, [provider.id]: event.target.value }))}
                className={controlClass}
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  disabled={busy === provider.id}
                  className={`${buttonClass} bg-cyan-500/15 text-cyan-200`}
                >
                  Spara nyckel
                </button>
                <button
                  type="button"
                  disabled={busy === provider.id}
                  onClick={() => void saveProvider(provider.id, true)}
                  className={`${buttonClass} border border-[#263247] text-slate-200`}
                >
                  Glöm nyckel
                </button>
              </div>
            </form>
          );
        })}
      </section>
      <fieldset className="space-y-2 rounded-md border border-[#263247] px-3 py-3">
        <legend className="px-1 text-sm font-mono text-slate-300">Lokalt</legend>
        <p className="text-sm text-slate-400">
          Ajax, Gemma, llm.asm och PocketPal körs här. De behöver ingen molnnyckel.
        </p>
        <ul className="space-y-1">
          {(report?.local ?? []).map((row) => (
            <li key={row.id} className="break-all text-sm font-mono text-slate-400">
              <span className={row.up ? 'text-emerald-300' : 'text-amber-300'}>{row.up ? 'uppe' : 'nere'}</span>
              <span>
                {' '}
                · {row.label} · {row.url || 'ingen adress'}
              </span>
            </li>
          ))}
        </ul>
        <label htmlFor={`${baseId}-engine`} className="block py-1 text-sm font-mono text-slate-300">
          Motor i chatten
        </label>
        <select
          id={`${baseId}-engine`}
          value={selection.engine}
          onChange={(event) => saveSelection(event.target.value as LlmEngine, selection.persona)}
          className={controlClass}
        >
          {LLM_ENGINES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        <label htmlFor={`${baseId}-persona`} className="block py-1 text-sm font-mono text-slate-300">
          Röst
        </label>
        <select
          id={`${baseId}-persona`}
          value={selection.persona}
          onChange={(event) => saveSelection(selection.engine, event.target.value as LlmPersona)}
          className={controlClass}
        >
          {LLM_PERSONAS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </fieldset>
      <fieldset className="space-y-2 rounded-md border border-[#263247] px-3 py-3">
        <legend className="px-1 text-sm font-mono text-cyan-200">Parallell Router (A/B-jämförelse)</legend>
        <p className="text-sm text-slate-400">
          Skickar samma prompt parallellt till valda motorer och visar svar + svarstid sida vid sida.
          Inga jailbreak-prompts, ingen tyst fallback, max 1200 tecken per svar (`assigns_est: false`).
        </p>
        <div className="flex flex-wrap gap-2">
          {LLM_ENGINES.filter((item) => item.id !== 'auto').map((item) => {
            const active = routerTargets.includes(item.id);
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleRouterTarget(item.id)}
                className={`${buttonClass} border text-sm ${
                  active
                    ? 'border-cyan-400/70 bg-cyan-500/20 text-cyan-100'
                    : 'border-[#263247] bg-[#080B10] text-slate-400'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={routerPrompt}
            onChange={(event) => setRouterPrompt(event.target.value)}
            placeholder="Skriv en testprompt att jämföra…"
            className={`${controlClass} min-w-[200px] flex-1`}
          />
          <button
            type="button"
            disabled={routerBusy || !routerPrompt.trim() || routerTargets.length === 0}
            onClick={() => void runRouterCompare()}
            className={`${buttonClass} bg-cyan-500/20 text-cyan-100 disabled:opacity-50`}
          >
            {routerBusy ? 'Kör…' : `Jämför (${routerTargets.length})`}
          </button>
        </div>
        {routerResults.length > 0 && (
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {routerResults.map((r) => (
              <div
                key={r.engine}
                className={`rounded-md border px-3 py-2 text-xs font-mono space-y-1 ${
                  r.ok
                    ? 'border-emerald-500/40 bg-emerald-950/20 text-slate-100'
                    : 'border-amber-500/40 bg-amber-950/20 text-amber-100'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold">{r.label}</span>
                  <span className="text-[11px] text-slate-400">
                    {r.ok ? 'OK' : 'FEL'} · {r.latencyMs} ms · {r.model}
                  </span>
                </div>
                <p className="whitespace-pre-wrap text-slate-200 leading-relaxed">{r.text}</p>
              </div>
            ))}
          </div>
        )}
      </fieldset>
    </div>
  );
};
