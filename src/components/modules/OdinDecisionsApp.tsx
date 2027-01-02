import React, { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, Sliders } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  loadDecisionRunsFromDb,
  PersistedDecisionRun,
  saveDecisionRunToDb,
} from '../../lib/firebase';

type DecisionMode = 'noul' | 'choice' | 'score';

interface DecisionAnswer {
  type: 'noul' | 'choice' | 'score';
  noul?: number;
  choice?: string;
  score?: number;
  confidence: number;
  probabilities?: Record<string, number>;
  legend?: Record<string, string>;
}

export const OdinDecisionsApp: React.FC = () => {
  const { user, authReady } = useAuth();
  const [mode, setMode] = useState<DecisionMode>('noul');
  const [inputText, setInputText] = useState(
    'Myndigheten har lämnat ut den begärda allmänna handlingen inom 24 timmar utan att efterfråga sökandens identitet eller syfte.'
  );
  const [instructions, setInstructions] = useState(
    'Uppfyller handläggningen offentlighetsprincipens krav på skyndsamt utlämnande och efterforskningsförbud enligt TF?'
  );
  const [trueDesc, setTrueDesc] = useState('Handling lämnas ut skyndsamt utan otillåten identitetskontroll.');
  const [falseDesc, setFalseDesc] = useState('Fördröjning, obehörig sekretess eller otillåten identitetsfråga.');

  const [choicesText, setChoicesText] = useState(
    'grundlag: Frågor om TF 1766, RF eller YGL\nfysik: Simulering, koherens och bärvåg\nsakerhet: Autentisering, dataskydd eller behörighet\novrigt: Övriga ärenden'
  );
  const [rubricText, setRubricText] = useState(
    'Låg risk: Kosmetisk avvikelse utan driftpåverkan\nMedel risk: Delvis störd koherens men självläkning aktiv\nHög risk: Kritisk driftstörning eller bruten invarians'
  );

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [answer, setAnswer] = useState<DecisionAnswer | null>(null);
  const [history, setHistory] = useState<PersistedDecisionRun[]>([]);

  useEffect(() => {
    if (!authReady || !user) {
      setHistory([]);
      return;
    }
    loadDecisionRunsFromDb()
      .then(setHistory)
      .catch((err) => console.error('Failed loading decisions history:', err));
  }, [authReady, user]);

  const handleEvaluate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);

    try {
      const payload: Record<string, unknown> = {
        mode,
        inputText,
        instructions,
      };

      if (mode === 'noul') {
        payload.trueDescription = trueDesc;
        payload.falseDescription = falseDesc;
      } else if (mode === 'choice') {
        const map: Record<string, string> = {};
        for (const line of choicesText.split('\n')) {
          const idx = line.indexOf(':');
          if (idx > 0) {
            const k = line.slice(0, idx).trim();
            const v = line.slice(idx + 1).trim();
            if (k) map[k] = v;
          } else if (line.trim()) {
            map[line.trim()] = '';
          }
        }
        payload.choices = map;
      } else {
        payload.rubricLevels = rubricText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean);
      }

      const res = await fetch('/api/ai/decisions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { answer?: DecisionAnswer; error?: string };
      if (!res.ok || !data.answer) {
        throw new Error(data.error || 'Beslutsutvärderingen misslyckades.');
      }
      setAnswer(data.answer);

      const verdictLabel =
        data.answer.type === 'noul'
          ? `P(Ja) = ${((data.answer.noul ?? 0) * 100).toFixed(1)}%`
          : data.answer.type === 'choice'
            ? `Val: ${data.answer.choice ?? '-'}`
            : `Poäng: ${(data.answer.score ?? 0).toFixed(2)}`;

      if (user) {
        const savedId = await saveDecisionRunToDb({
          mode,
          prompt: instructions,
          verdict: verdictLabel,
          confidence: data.answer.confidence ?? 0,
        });
        if (savedId) {
          setHistory((prev) => [
            {
              id: savedId,
              mode,
              prompt: instructions,
              verdict: verdictLabel,
              confidence: data.answer!.confidence ?? 0,
              createdAtMs: Date.now(),
            },
            ...prev.slice(0, 29),
          ]);
        }
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Kunde inte köra Gemini Decision 2.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#0B0E14] text-slate-200">
      <div className="p-3 border-b border-[#1E2636] flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[11px] font-mono">
          {([
            ['noul', 'Ja / Nej (Noul)'],
            ['choice', 'Kategorisera (Choice)'],
            ['score', 'Poängskala (Score)'],
          ] as Array<[DecisionMode, string]>).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setMode(id);
                setAnswer(null);
              }}
              className={`px-2.5 py-1 border ${
                mode === id
                  ? 'border-cyan-500/60 bg-cyan-500/15 text-cyan-200'
                  : 'border-[#1E2636] text-slate-400 hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-[10px] font-mono text-slate-500">gemini-decision-2 · 0 output-tokens</span>
      </div>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 min-h-0">
        <form onSubmit={handleEvaluate} className="p-3 overflow-y-auto space-y-2.5 border-b md:border-b-0 md:border-r border-[#1E2636]">
          <div>
            <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
              Underlagstext att bedöma
            </label>
            <textarea
              rows={3}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              className="w-full bg-[#111620] border border-[#1E2636] p-2 text-xs text-slate-200 focus:outline-none focus:border-cyan-500/60"
            />
          </div>

          <div>
            <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
              Beslutsfråga / Kriterium
            </label>
            <input
              type="text"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              className="w-full bg-[#111620] border border-[#1E2636] px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-500/60"
            />
          </div>

          {mode === 'noul' && (
            <div className="grid grid-cols-1 gap-2">
              <input
                type="text"
                value={trueDesc}
                onChange={(e) => setTrueDesc(e.target.value)}
                placeholder="Beskrivning för JA (sant)"
                className="bg-[#111620] border border-[#1E2636] px-2.5 py-1 text-xs text-slate-200"
              />
              <input
                type="text"
                value={falseDesc}
                onChange={(e) => setFalseDesc(e.target.value)}
                placeholder="Beskrivning för NEJ (falskt)"
                className="bg-[#111620] border border-[#1E2636] px-2.5 py-1 text-xs text-slate-200"
              />
            </div>
          )}

          {mode === 'choice' && (
            <div>
              <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                Kategorier (en per rad: nyckel: beskrivning)
              </label>
              <textarea
                rows={4}
                value={choicesText}
                onChange={(e) => setChoicesText(e.target.value)}
                className="w-full bg-[#111620] border border-[#1E2636] p-2 text-xs font-mono text-slate-200"
              />
            </div>
          )}

          {mode === 'score' && (
            <div>
              <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                Skalnivåer (lägst först, en per rad)
              </label>
              <textarea
                rows={4}
                value={rubricText}
                onChange={(e) => setRubricText(e.target.value)}
                className="w-full bg-[#111620] border border-[#1E2636] p-2 text-xs text-slate-200"
              />
            </div>
          )}

          {errorMsg && (
            <div className="p-2 border border-rose-500/50 bg-rose-500/10 text-xs text-rose-200">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2 bg-cyan-500/20 border border-cyan-500/60 text-cyan-200 hover:bg-cyan-500/30 text-xs font-mono flex items-center justify-center gap-1.5"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sliders className="w-3.5 h-3.5" />}
            Kör kalibrerad bedömning
          </button>
        </form>

        {/* Result & History */}
        <div className="p-3 overflow-y-auto space-y-4 bg-[#080B10]/50">
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-2">
              Kalibrerat Utfall
            </div>
            {!answer ? (
              <p className="text-xs text-slate-500 py-4">
                Kör en utvärdering för att se kalibrerade sannolikheter och konfidensnivå.
              </p>
            ) : (
              <div className="p-3 border border-cyan-500/40 bg-[#111620] space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono text-cyan-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" />
                    {answer.type === 'noul'
                      ? (answer.noul ?? 0) >= 0.5
                        ? 'UTSLAG: JA'
                        : 'UTSLAG: NEJ'
                      : answer.type === 'choice'
                        ? `VAL: ${answer.choice}`
                        : `FÖRVÄNTAD POÄNG: ${(answer.score ?? 0).toFixed(2)}`}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-emerald-300">
                    Konfidens {(answer.confidence * 100).toFixed(1)}%
                  </span>
                </div>

                {answer.type === 'noul' && typeof answer.noul === 'number' && (
                  <div className="space-y-1.5 text-xs font-mono tabular-nums">
                    <div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-emerald-300">JA (Sant)</span>
                        <span>{(answer.noul * 100).toFixed(1)}%</span>
                      </div>
                      <div className="h-2 bg-[#080B10] mt-0.5">
                        <div className="h-full bg-emerald-400" style={{ width: `${answer.noul * 100}%` }} />
                      </div>
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-amber-300">NEJ (Falskt)</span>
                        <span>{((1 - answer.noul) * 100).toFixed(1)}%</span>
                      </div>
                      <div className="h-2 bg-[#080B10] mt-0.5">
                        <div
                          className="h-full bg-amber-400"
                          style={{ width: `${(1 - answer.noul) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {answer.probabilities && (
                  <div className="space-y-1.5 text-xs font-mono tabular-nums">
                    {Object.entries(answer.probabilities)
                      .sort(([, a], [, b]) => b - a)
                      .map(([k, p]) => (
                        <div key={k}>
                          <div className="flex justify-between text-[11px] gap-2">
                            <span className="text-slate-200 truncate">
                              {answer.legend?.[k] ? `[${k}] ${answer.legend[k]}` : k}
                            </span>
                            <span className="text-cyan-300 shrink-0">{(p * 100).toFixed(1)}%</span>
                          </div>
                          <div className="h-1.5 bg-[#080B10] mt-0.5">
                            <div className="h-full bg-cyan-400" style={{ width: `${p * 100}%` }} />
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-2">
              Tidigare bedömningar ({history.length})
            </div>
            <div className="space-y-1.5">
              {history.slice(0, 8).map((run) => (
                <div key={run.id} className="p-2 border border-[#1E2636] bg-[#111620] text-[11px]">
                  <div className="flex justify-between font-mono text-cyan-300">
                    <span>{run.verdict}</span>
                    <span className="tabular-nums">{(run.confidence * 100).toFixed(0)}%</span>
                  </div>
                  <div className="text-slate-400 truncate mt-0.5">{run.prompt}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
