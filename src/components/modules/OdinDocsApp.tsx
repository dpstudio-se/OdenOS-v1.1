import React, { useEffect, useRef, useState } from 'react';
import { FileText, Loader2, Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  loadDocumentAnalysesFromDb,
  PersistedDocumentAnalysis,
  saveDocumentAnalysisToDb,
} from '../../lib/firebase';

type DocMode = 'summary' | 'extract' | 'qa';

export const OdinDocsApp: React.FC = () => {
  const { user, authReady } = useAuth();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [mode, setMode] = useState<DocMode>('summary');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [analysisText, setAnalysisText] = useState('');
  const [history, setHistory] = useState<PersistedDocumentAnalysis[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!authReady || !user) {
      setHistory([]);
      return;
    }
    loadDocumentAnalysesFromDb()
      .then(setHistory)
      .catch((err) => console.error('Failed loading doc history:', err));
  }, [authReady, user]);

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMsg('Välj en fil (.pdf, .docx, .xlsx, .pptx, .csv eller .txt/.md) först.');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('mode', mode);
      formData.append('prompt', prompt.trim());

      const res = await fetch('/api/ai/documents/analyze', {
        method: 'POST',
        body: formData,
      });
      const data = (await res.json()) as {
        analysis?: string;
        filename?: string;
        mimeType?: string;
        error?: string;
      };
      if (!res.ok || !data.analysis) {
        throw new Error(data.error || 'Dokumentanalysen misslyckades.');
      }

      setAnalysisText(data.analysis);

      if (user) {
        const savedId = await saveDocumentAnalysisToDb({
          filename: data.filename || selectedFile.name,
          mimeType: data.mimeType || selectedFile.type || 'application/octet-stream',
          prompt: prompt.trim() || `Läge: ${mode}`,
          summary: data.analysis,
        });
        if (savedId) {
          setHistory((prev) => [
            {
              id: savedId,
              filename: data.filename || selectedFile.name,
              mimeType: data.mimeType || selectedFile.type || 'application/octet-stream',
              prompt: prompt.trim() || `Läge: ${mode}`,
              summary: data.analysis!,
              createdAtMs: Date.now(),
            },
            ...prev.slice(0, 24),
          ]);
        }
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Kunde inte analysera dokumentet.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#0B0E14] text-slate-200">
      <form onSubmit={handleAnalyze} className="p-3 border-b border-[#1E2636] space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.xlsx,.pptx,.txt,.md,.csv"
            onChange={(e) => {
              const f = e.target.files?.[0] ?? null;
              setSelectedFile(f);
              setErrorMsg(null);
            }}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-1.5 border border-cyan-500/50 bg-cyan-500/10 text-cyan-200 hover:bg-cyan-500/20 text-xs font-mono flex items-center gap-1.5"
          >
            <Upload className="w-3.5 h-3.5" />
            {selectedFile ? selectedFile.name : 'Välj fil (.pdf/.docx/.xlsx/.pptx)'}
          </button>

          {selectedFile && (
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
              {(selectedFile.size / 1024).toFixed(1)} KB
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
          {([
            ['summary', 'Sammanfattning'],
            ['extract', 'Extrahera data'],
            ['qa', 'Fråga dokumentet'],
          ] as Array<[DocMode, string]>).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setMode(id)}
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

        <div className="flex gap-2">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              mode === 'qa'
                ? 'Ställ en konkret fråga om dokumentet...'
                : 'Valfri extra fokusinstruktion...'
            }
            className="flex-1 bg-[#111620] border border-[#1E2636] px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60"
          />
          <button
            type="submit"
            disabled={loading || !selectedFile}
            className="px-3 py-1.5 bg-emerald-500/20 border border-emerald-500/60 text-emerald-200 hover:bg-emerald-500/30 disabled:opacity-40 text-xs font-mono flex items-center gap-1.5"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
            Analysera
          </button>
        </div>

        {errorMsg && (
          <div className="p-2 border border-rose-500/50 bg-rose-500/10 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}
      </form>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-3 min-h-0">
        {/* Output View */}
        <div className="md:col-span-2 p-3 overflow-y-auto border-b md:border-b-0 md:border-r border-[#1E2636]">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-2">
            Analysresultat (Gemini Helium)
          </div>
          {analysisText ? (
            <div className="text-xs text-slate-200 leading-relaxed whitespace-pre-wrap">
              {analysisText}
            </div>
          ) : (
            <div className="text-xs text-slate-500 py-8 text-center">
              Ladda upp ett PDF-, Word-, Excel- eller PowerPoint-dokument för sammanfattning, tabell- och dataextraktion eller uppföljningsfrågor.
            </div>
          )}
        </div>

        {/* Saved History */}
        <div className="p-3 overflow-y-auto bg-[#080B10]/60">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-2">
            Sparad historik ({history.length})
          </div>
          {history.length === 0 ? (
            <p className="text-[11px] text-slate-500">
              {user
                ? 'Inga sparade dokumentanalyser än.'
                : 'Logga in med Google i sidhuvudet för att spara analyser.'}
            </p>
          ) : (
            <div className="space-y-2">
              {history.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setAnalysisText(item.summary)}
                  className="w-full text-left p-2 border border-[#1E2636] bg-[#111620] hover:border-cyan-500/50"
                >
                  <div className="text-xs font-medium text-cyan-200 truncate">{item.filename}</div>
                  <div className="text-[10px] text-slate-400 truncate mt-0.5">{item.prompt}</div>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
