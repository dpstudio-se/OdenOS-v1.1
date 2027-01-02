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

type ProviderId = 'grok' | 'gemini' | 'openai';

type ProviderRow = { configured?: boolean; model?: string; source?: string };
type LocalRow = { id: string; label: string; url: string; up: boolean; loopback?: boolean };

type SetupReport = {
  providers?: Record<ProviderId, ProviderRow>;
  local?: LocalRow[];
  defaultEngine?: string;
};

const PROVIDERS: Array<{ id: ProviderId; label: string }> = [
  { id: 'grok', label: 'Grok' },
  { id: 'gemini', label: 'Gemini' },
  { id: 'openai', label: 'ChatGPT' },
];

export const LlmSetupWindow: React.FC = () => {
  const baseId = useId();
  const [report, setReport] = useState<SetupReport | null>(null);
  const [error, setError] = useState('');
  const [selection, setSelection] = useState(readLlmSelection);
  const [keys, setKeys] = useState<Record<ProviderId, string>>({ grok: '', gemini: '', openai: '' });
  const [models, setModels] = useState<Record<ProviderId, string>>({ grok: '', gemini: '', openai: '' });
  const [shown, setShown] = useState<Record<ProviderId, boolean>>({
    grok: false,
    gemini: false,
    openai: false,
  });
  const [busy, setBusy] = useState('');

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
          gemini: data.providers?.gemini?.model || '',
          openai: data.providers?.openai?.model || '',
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
    try {
      const res = await fetch('/api/odinos/llm-setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          clear
            ? { provider: id, clear: true }
            : { provider: id, api_key: keys[id], model: models[id] },
        ),
      });
      const data = (await res.json()) as SetupReport & { error?: string };
      if (!res.ok) throw new Error(data.error || `HTTP ${res.status}`);
      setReport(data);
      setKeys((prev) => ({ ...prev, [id]: '' }));
      if (JSON.stringify(data).includes(keys[id]) && keys[id]) {
        setError('Nyckeln syntes i svaret och sparades inte i vyn.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Kunde inte spara.');
    } finally {
      setBusy('');
    }
  };

  return (
    <form
      aria-labelledby={`${baseId}-h`}
      className="h-full overflow-auto space-y-3 text-slate-200"
      onSubmit={(event) => event.preventDefault()}
    >
      <h2 id={`${baseId}-h`} className="text-sm font-mono text-cyan-200">
        LLM setup
      </h2>
      <p className="text-xs text-slate-400" aria-live="polite">
        {error || 'Nyckeln stannar på den här maskinen och skickas inte tillbaka till vyn.'}
      </p>
      <fieldset className="space-y-3 rounded-md border border-[#263247] px-3 py-2">
        <legend className="px-1 text-xs font-mono text-slate-300">Moln</legend>
        {PROVIDERS.map((provider) => {
          const row = report?.providers?.[provider.id];
          const keyId = `${baseId}-${provider.id}-key`;
          const modelId = `${baseId}-${provider.id}-model`;
          return (
            <div key={provider.id} className="space-y-1">
              <label htmlFor={keyId} className="block text-xs font-mono text-slate-300">
                {provider.label}
                <span> · {row?.configured ? 'konfigurerad' : 'saknas'}</span>
                {row?.source === 'env' ? <span> · miljö</span> : null}
              </label>
              <div className="flex flex-wrap items-center gap-1.5">
                <input
                  id={keyId}
                  name={`${provider.id}-api-key`}
                  type={shown[provider.id] ? 'text' : 'password'}
                  value={keys[provider.id]}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="done"
                  onChange={(event) => setKeys((prev) => ({ ...prev, [provider.id]: event.target.value }))}
                  className="min-w-0 flex-1 rounded border border-[#263247] bg-[#080B10] px-2 py-1 text-xs font-mono"
                />
                <button
                  type="button"
                  aria-pressed={shown[provider.id]}
                  aria-label={shown[provider.id] ? 'Dölj nyckel' : 'Visa nyckel'}
                  onClick={() => setShown((prev) => ({ ...prev, [provider.id]: !prev[provider.id] }))}
                  className="rounded border border-[#263247] px-2 py-1 text-[11px] font-mono"
                >
                  {shown[provider.id] ? 'Dölj' : 'Visa'}
                </button>
              </div>
              <label htmlFor={modelId} className="block text-[11px] font-mono text-slate-400">
                Modell-id
              </label>
              <input
                id={modelId}
                name={`${provider.id}-model`}
                type="text"
                value={models[provider.id]}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                onChange={(event) => setModels((prev) => ({ ...prev, [provider.id]: event.target.value }))}
                className="w-full rounded border border-[#263247] bg-[#080B10] px-2 py-1 text-xs font-mono"
              />
              <div className="flex gap-1.5">
                <button
                  type="button"
                  disabled={busy === provider.id}
                  onClick={() => void saveProvider(provider.id)}
                  className="rounded bg-cyan-500/15 px-2 py-1 text-[11px] font-mono text-cyan-200"
                >
                  Spara
                </button>
                <button
                  type="button"
                  disabled={busy === provider.id}
                  onClick={() => void saveProvider(provider.id, true)}
                  className="rounded border border-[#263247] px-2 py-1 text-[11px] font-mono text-slate-300"
                >
                  Glöm nyckel
                </button>
              </div>
            </div>
          );
        })}
      </fieldset>
      <fieldset className="space-y-2 rounded-md border border-[#263247] px-3 py-2">
        <legend className="px-1 text-xs font-mono text-slate-300">Lokalt</legend>
        <ul className="space-y-1">
          {(report?.local ?? []).map((row) => (
            <li key={row.id} className="text-[11px] font-mono text-slate-400 break-all">
              <span className={row.up ? 'text-emerald-300' : 'text-amber-300'}>{row.up ? 'uppe' : 'nere'}</span>
              <span> · {row.label} · {row.url || 'ingen adress'}</span>
            </li>
          ))}
        </ul>
        <label htmlFor={`${baseId}-engine`} className="block text-xs font-mono text-slate-300">
          Motor i chatten
        </label>
        <select
          id={`${baseId}-engine`}
          value={selection.engine}
          onChange={(event) => saveSelection(event.target.value as LlmEngine, selection.persona)}
          className="w-full rounded border border-[#263247] bg-[#080B10] px-2 py-1 text-xs font-mono"
        >
          {LLM_ENGINES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        <label htmlFor={`${baseId}-persona`} className="block text-xs font-mono text-slate-300">
          Röst
        </label>
        <select
          id={`${baseId}-persona`}
          value={selection.persona}
          onChange={(event) => saveSelection(selection.engine, event.target.value as LlmPersona)}
          className="w-full rounded border border-[#263247] bg-[#080B10] px-2 py-1 text-xs font-mono"
        >
          {LLM_PERSONAS.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </fieldset>
    </form>
  );
};
