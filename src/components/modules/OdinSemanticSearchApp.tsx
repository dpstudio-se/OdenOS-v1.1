import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Plus, Search, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  deleteKnowledgeItemFromDb,
  loadKnowledgeItemsFromDb,
  saveKnowledgeItemToDb,
} from '../../lib/firebase';

interface KnowledgeRecord {
  id: string;
  title: string;
  content: string;
  modality: 'text' | 'image' | 'audio';
  persisted?: boolean;
}

interface SearchHit extends KnowledgeRecord {
  similarity: number;
}

const DEFAULT_KNOWLEDGE: KnowledgeRecord[] = [
  {
    id: 'seed-tf1766',
    title: 'TF 1766 Offentlighetsprincipen & R(x)-transparens',
    content:
      'Tryckfrihetsförordningen 1766 utgör grunden för allmänna handlingars offentlighet och förbud mot förhandscensur. I OdinOS kontrolleras öppenhet via TF 1766-grinden och OdenOS Grundlag.',
    modality: 'text',
  },
  {
    id: 'seed-eta7834',
    title: 'Η7834 Adaptiv Klusteråterkoppling & 8 Hz Bärvåg',
    content:
      'Η7834-regulatorn övervakar Kuramoto-koherensen r(t) och omstrukturerar nodkluster dynamiskt mellan ring, bipolär torus, triad och quad-mesh för att hålla fältet låst vid 8.00 Hz.',
    modality: 'text',
  },
  {
    id: 'seed-golay',
    title: 'Golay G24 Felkorrigeringskod (24,12,8)',
    content:
      'Den utökade binära Golay-koden G24 har minimal Hamming-distans 8 och korrigerar upp till 3 bitfel samt detekterar 4 bitfel i ett 24-bitars kodord.',
    modality: 'text',
  },
  {
    id: 'seed-pipeline',
    title: 'OdenOS Pipeline & Deterministisk Python-middleware',
    content:
      'Modulär flerstegs-middleware för LLM-anrop med verifierbara gränser, budgetkontroll, latensmätning och export till körbar Python 3-kod.',
    modality: 'text',
  },
];

export const OdinSemanticSearchApp: React.FC = () => {
  const { user, authReady } = useAuth();
  const [items, setItems] = useState<KnowledgeRecord[]>(DEFAULT_KNOWLEDGE);
  const [queryText, setQueryText] = useState('');
  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [results, setResults] = useState<SearchHit[]>([]);
  const [dimensions, setDimensions] = useState<number | null>(null);
  const [searching, setSearching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [adding, setAdding] = useState(false);
  const mediaInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!authReady || !user) {
      setItems(DEFAULT_KNOWLEDGE);
      return;
    }
    loadKnowledgeItemsFromDb()
      .then((saved) => {
        const mapped: KnowledgeRecord[] = saved.map((s) => ({
          id: s.id,
          title: s.title,
          content: s.content,
          modality: s.modality,
          persisted: true,
        }));
        setItems([...mapped, ...DEFAULT_KNOWLEDGE]);
      })
      .catch((err) => console.error('Failed loading knowledge items:', err));
  }, [authReady, user]);

  const handleAddItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) return;
    setAdding(true);
    setErrorMsg(null);
    try {
      let id = `local_${Date.now()}`;
      let persisted = false;
      if (user) {
        const savedId = await saveKnowledgeItemToDb({
          title: newTitle.trim(),
          content: newContent.trim(),
          modality: 'text',
        });
        if (savedId) {
          id = savedId;
          persisted = true;
        }
      }
      setItems((prev) => [
        {
          id,
          title: newTitle.trim(),
          content: newContent.trim(),
          modality: 'text',
          persisted,
        },
        ...prev,
      ]);
      setNewTitle('');
      setNewContent('');
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Kunde inte spara kunskapspost.');
    } finally {
      setAdding(false);
    }
  };

  const handleDeleteItem = async (item: KnowledgeRecord) => {
    setItems((prev) => prev.filter((x) => x.id !== item.id));
    if (item.persisted && user) {
      try {
        await deleteKnowledgeItemFromDb(item.id);
      } catch (err) {
        console.error('Failed deleting knowledge item:', err);
      }
    }
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!queryText.trim() && !mediaFile) {
      setErrorMsg('Skriv en sökfråga eller bifoga en bild-/ljudfil.');
      return;
    }
    setSearching(true);
    setErrorMsg(null);
    try {
      const formData = new FormData();
      formData.append('queryText', queryText.trim());
      formData.append('candidates', JSON.stringify(items));
      if (mediaFile) formData.append('media', mediaFile);

      const res = await fetch('/api/ai/embeddings/search', {
        method: 'POST',
        body: formData,
      });
      const data = (await res.json()) as {
        results?: SearchHit[];
        dimensions?: number;
        error?: string;
      };
      if (!res.ok || !data.results) {
        throw new Error(data.error || 'Semantisk sökning misslyckades.');
      }
      setResults(data.results);
      setDimensions(data.dimensions ?? null);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Kunde inte köra vektor-matchning.');
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#0B0E14] text-slate-200">
      {/* Search Bar */}
      <form onSubmit={handleSearch} className="p-3 border-b border-[#1E2636] space-y-2">
        <div className="flex gap-2">
          <input
            type="text"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Semantisk sökning över kunskapsbasen (Gemini Embedding 2)..."
            className="flex-1 bg-[#111620] border border-[#1E2636] px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60"
          />
          <input
            ref={mediaInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,audio/mpeg,audio/wav,audio/webm"
            onChange={(e) => setMediaFile(e.target.files?.[0] ?? null)}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => mediaInputRef.current?.click()}
            title="Bifoga bild eller ljud för multimodal matchning"
            className={`px-2.5 py-1.5 border text-xs font-mono flex items-center gap-1 ${
              mediaFile
                ? 'border-amber-500/60 bg-amber-500/15 text-amber-200'
                : 'border-[#1E2636] text-slate-400 hover:text-slate-200'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            {mediaFile ? mediaFile.name.slice(0, 14) : 'Media'}
          </button>
          <button
            type="submit"
            disabled={searching}
            className="px-3 py-1.5 bg-cyan-500/20 border border-cyan-500/60 text-cyan-200 hover:bg-cyan-500/30 text-xs font-mono flex items-center gap-1.5"
          >
            {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            Matcha
          </button>
        </div>

        {dimensions && (
          <div className="text-[10px] font-mono text-slate-500 tabular-nums">
            MODELL: gemini-embedding-2 · DIMENSIONER: {dimensions} · KOSINUSLIKHET RANKAD
          </div>
        )}

        {errorMsg && (
          <div className="p-2 border border-rose-500/50 bg-rose-500/10 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}
      </form>

      <div className="flex-1 grid grid-cols-1 md:grid-cols-2 min-h-0">
        {/* Ranked Results */}
        <div className="p-3 overflow-y-auto border-b md:border-b-0 md:border-r border-[#1E2636] space-y-2">
          <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
            Matchningsresultat ({results.length})
          </div>
          {results.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">
              Skriv ett koncept, en fråga eller ladda upp en bild/ljudfil för att hitta mest semantiskt lika poster.
            </p>
          ) : (
            results.map((hit) => {
              const pct = Math.max(0, Math.min(100, Math.round(hit.similarity * 100)));
              return (
                <div key={hit.id} className="p-2.5 border border-[#1E2636] bg-[#111620] space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-cyan-200">{hit.title}</span>
                    <span className="text-xs font-mono tabular-nums text-emerald-300">{pct}%</span>
                  </div>
                  <div className="h-1 bg-[#080B10] overflow-hidden">
                    <div className="h-full bg-emerald-400" style={{ width: `${pct}%` }} />
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{hit.content}</p>
                </div>
              );
            })
          )}
        </div>

        {/* Knowledge Base Manager */}
        <div className="p-3 overflow-y-auto space-y-3 bg-[#080B10]/50">
          <form onSubmit={handleAddItem} className="space-y-2 border-b border-[#1E2636] pb-3">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
              Lägg till i kunskapsbasen
            </div>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Titel..."
              className="w-full bg-[#111620] border border-[#1E2636] px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-500/60"
            />
            <textarea
              rows={2}
              value={newContent}
              onChange={(e) => setNewContent(e.target.value)}
              placeholder="Innehåll att indexera..."
              className="w-full bg-[#111620] border border-[#1E2636] px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-500/60"
            />
            <button
              type="submit"
              disabled={adding || !newTitle.trim() || !newContent.trim()}
              className="px-2.5 py-1 border border-emerald-500/50 text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-40 text-xs font-mono flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              Indexera post
            </button>
          </form>

          <div className="space-y-1.5">
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500">
              Indexerade poster ({items.length})
            </div>
            {items.map((item) => (
              <div
                key={item.id}
                className="p-2 border border-[#1E2636] bg-[#111620] flex items-start justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-xs text-slate-200 truncate">{item.title}</div>
                  <div className="text-[10px] text-slate-500 truncate">{item.content}</div>
                </div>
                {!item.id.startsWith('seed-') && (
                  <button
                    type="button"
                    onClick={() => handleDeleteItem(item)}
                    className="text-slate-500 hover:text-rose-400 p-0.5 shrink-0"
                    title="Ta bort"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
