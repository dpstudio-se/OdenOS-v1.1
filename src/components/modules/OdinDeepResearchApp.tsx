import React, { useEffect, useState } from 'react';
import { BookOpen, ExternalLink, Globe, Loader2, Play, Plus, Trash2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  loadResearchJobsFromDb,
  PersistedResearchJob,
  saveResearchJobToDb,
} from '../../lib/firebase';

interface ResearchStepResult {
  question: string;
  summary: string;
  sourceCount: number;
}

interface SourceLink {
  title: string;
  url: string;
}

export const OdinDeepResearchApp: React.FC = () => {
  const { user, authReady } = useAuth();
  const [topic, setTopic] = useState('');
  const [planTitle, setPlanTitle] = useState('');
  const [planObjective, setPlanObjective] = useState('');
  const [subQuestions, setSubQuestions] = useState<string[]>([]);
  const [planning, setPlanning] = useState(false);
  const [executing, setExecuting] = useState(false);
  const [steps, setSteps] = useState<ResearchStepResult[]>([]);
  const [report, setReport] = useState('');
  const [sources, setSources] = useState<SourceLink[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [history, setHistory] = useState<PersistedResearchJob[]>([]);

  useEffect(() => {
    if (!authReady || !user) {
      setHistory([]);
      return;
    }
    loadResearchJobsFromDb()
      .then(setHistory)
      .catch((err) => console.error('Failed loading research history:', err));
  }, [authReady, user]);

  const handleGeneratePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;
    setPlanning(true);
    setErrorMsg(null);
    setReport('');
    setSteps([]);
    setSources([]);

    try {
      const res = await fetch('/api/ai/research/plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: topic.trim() }),
      });
      const data = (await res.json()) as {
        title?: string;
        objective?: string;
        subQuestions?: string[];
        error?: string;
      };
      if (!res.ok || !data.subQuestions) {
        throw new Error(data.error || 'Kunde inte skapa forskningsplan.');
      }
      setPlanTitle(data.title || topic.trim());
      setPlanObjective(data.objective || '');
      setSubQuestions(data.subQuestions);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Planeringsfel.');
    } finally {
      setPlanning(false);
    }
  };

  const handleExecuteResearch = async () => {
    const cleanQuestions = subQuestions.map((q) => q.trim()).filter(Boolean);
    if (!topic.trim() || cleanQuestions.length === 0) return;

    setExecuting(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/research/execute', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          topic: topic.trim(),
          subQuestions: cleanQuestions,
        }),
      });
      const data = (await res.json()) as {
        steps?: ResearchStepResult[];
        report?: string;
        sources?: SourceLink[];
        error?: string;
      };
      if (!res.ok || !data.report) {
        throw new Error(data.error || 'Djupanalysen misslyckades.');
      }
      setSteps(data.steps ?? []);
      setReport(data.report);
      setSources(data.sources ?? []);

      if (user) {
        const planText = cleanQuestions.map((q, i) => `${i + 1}. ${q}`).join('\n');
        const savedId = await saveResearchJobToDb({
          topic: topic.trim(),
          status: 'completed',
          plan: planText,
          report: data.report,
        });
        if (savedId) {
          setHistory((prev) => [
            {
              id: savedId,
              topic: topic.trim(),
              status: 'completed',
              plan: planText,
              report: data.report!,
              createdAtMs: Date.now(),
            },
            ...prev.slice(0, 19),
          ]);
        }
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Kunde inte slutföra research.');
    } finally {
      setExecuting(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#0B0E14] text-slate-200">
      <form onSubmit={handleGeneratePlan} className="p-3 border-b border-[#1E2636] flex gap-2">
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="Ange ämne eller forskningsfråga för flerstegs webbresearch..."
          className="flex-1 bg-[#111620] border border-[#1E2636] px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60"
        />
        <button
          type="submit"
          disabled={planning || executing || !topic.trim()}
          className="px-3 py-1.5 bg-cyan-500/20 border border-cyan-500/60 text-cyan-200 hover:bg-cyan-500/30 disabled:opacity-40 text-xs font-mono flex items-center gap-1.5"
        >
          {planning ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BookOpen className="w-3.5 h-3.5" />}
          Skapa plan
        </button>
      </form>

      {errorMsg && (
        <div className="mx-3 mt-2 p-2 border border-rose-500/50 bg-rose-500/10 text-xs text-rose-200">
          {errorMsg}
        </div>
      )}

      <div className="flex-1 grid grid-cols-1 md:grid-cols-3 min-h-0">
        {/* Main Plan & Report */}
        <div className="md:col-span-2 p-3 overflow-y-auto space-y-3 border-b md:border-b-0 md:border-r border-[#1E2636]">
          {subQuestions.length > 0 && (
            <div className="p-3 border border-[#1E2636] bg-[#111620] space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-cyan-200">{planTitle}</div>
                  {planObjective && <div className="text-[11px] text-slate-400">{planObjective}</div>}
                </div>
                <button
                  type="button"
                  onClick={handleExecuteResearch}
                  disabled={executing}
                  className="px-3 py-1.5 bg-emerald-500/20 border border-emerald-500/60 text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-40 text-xs font-mono flex items-center gap-1.5 shrink-0"
                >
                  {executing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
                  {executing ? 'Söker & syntetiserar...' : 'Godkänn & Kör'}
                </button>
              </div>

              <div className="space-y-1.5">
                {subQuestions.map((q, idx) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <span className="text-[10px] font-mono text-slate-500 w-4">{idx + 1}.</span>
                    <input
                      type="text"
                      value={q}
                      onChange={(e) =>
                        setSubQuestions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                      }
                      className="flex-1 bg-[#080B10] border border-[#1E2636] px-2 py-1 text-xs text-slate-200"
                    />
                    <button
                      type="button"
                      onClick={() => setSubQuestions((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-slate-500 hover:text-rose-400 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                {subQuestions.length < 4 && (
                  <button
                    type="button"
                    onClick={() => setSubQuestions((prev) => [...prev, ''])}
                    className="text-[11px] font-mono text-cyan-300 hover:underline flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" /> Lägg till delfråga
                  </button>
                )}
              </div>
            </div>
          )}

          {steps.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {steps.map((s, i) => (
                <div key={i} className="p-2 border border-[#1E2636] bg-[#080B10] text-[11px]">
                  <div className="flex justify-between font-mono text-cyan-300 mb-1">
                    <span>STEG {i + 1}</span>
                    <span>{s.sourceCount} källor</span>
                  </div>
                  <div className="text-slate-300 font-medium">{s.question}</div>
                </div>
              ))}
            </div>
          )}

          {report ? (
            <div className="space-y-3">
              <div className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap border border-[#1E2636] bg-[#111620] p-3">
                {report}
              </div>

              {sources.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono uppercase text-slate-500 flex items-center gap-1">
                    <Globe className="w-3 h-3" /> Verifierade källor ({sources.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {sources.map((src) => (
                      <a
                        key={src.url}
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2 py-1 border border-cyan-500/40 bg-cyan-500/10 text-[11px] text-cyan-200 hover:bg-cyan-500/20 flex items-center gap-1"
                      >
                        <span className="max-w-[200px] truncate">{src.title}</span>
                        <ExternalLink className="w-3 h-3 shrink-0" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            subQuestions.length === 0 && (
              <div className="text-xs text-slate-500 py-8 text-center">
                Skriv ett ämne ovan för att först generera en redigerbar forskningsplan, och kör därefter flerstegs Google-grundad analys och rapportgenerering.
              </div>
            )
          )}
        </div>

        {/* Saved Reports */}
        <div className="p-3 overflow-y-auto bg-[#080B10]/60">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-2">
            Sparade rapporter ({history.length})
          </div>
          {history.length === 0 ? (
            <p className="text-[11px] text-slate-500">
              {user ? 'Inga sparade rapporter ännu.' : 'Logga in för att spara forskningsrapporter.'}
            </p>
          ) : (
            <div className="space-y-2">
              {history.map((job) => (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => {
                    setTopic(job.topic);
                    setReport(job.report);
                  }}
                  className="w-full text-left p-2 border border-[#1E2636] bg-[#111620] hover:border-cyan-500/50"
                >
                  <div className="text-xs text-cyan-200 font-medium line-clamp-2">{job.topic}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
