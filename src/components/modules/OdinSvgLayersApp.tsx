import React, { useCallback, useEffect, useMemo, useState } from 'react';
import DOMPurify from 'dompurify';
import {
  ArrowDown,
  ArrowUp,
  Download,
  Eye,
  EyeOff,
  Layers,
  Loader2,
  Save,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import {
  loadSvgProjectsFromDb,
  PersistedSvgProject,
  saveSvgProjectToDb,
} from '../../lib/firebase';

interface ParsedLayer {
  index: number;
  id: string;
  label: string;
  visible: boolean;
}

interface ParsedTextNode {
  index: number;
  text: string;
}

const DEFAULT_STARTER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 500">
  <g id="layer-bakgrund" data-label="Bakgrund">
    <rect width="800" height="500" fill="#0B0E14"/>
  </g>
  <g id="layer-rutnat" data-label="Rutnät &amp; Ram">
    <rect x="28" y="28" width="744" height="444" fill="none" stroke="#1E2636" stroke-width="2"/>
    <circle cx="400" cy="250" r="165" fill="none" stroke="#1E2636" stroke-dasharray="6 6" stroke-width="1.5"/>
  </g>
  <g id="layer-geometri" data-label="Ω7834 Resonanskärna">
    <circle cx="400" cy="250" r="95" fill="#111620" stroke="#38BDF8" stroke-width="2.5"/>
    <polygon points="400,175 465,250 400,325 335,250" fill="#0E2433" stroke="#34D399" stroke-width="2"/>
  </g>
  <g id="layer-kopplingar" data-label="8 Hz Kopplingsvektorer">
    <line x1="160" y1="250" x2="305" y2="250" stroke="#38BDF8" stroke-width="2"/>
    <line x1="495" y1="250" x2="640" y2="250" stroke="#38BDF8" stroke-width="2"/>
    <circle cx="160" cy="250" r="14" fill="#111620" stroke="#F59E0B" stroke-width="2"/>
    <circle cx="640" cy="250" r="14" fill="#111620" stroke="#34D399" stroke-width="2"/>
  </g>
  <g id="layer-text" data-label="Etiketter &amp; Text">
    <text x="400" y="74" text-anchor="middle" fill="#E2E8F0" font-family="ui-sans-serif, system-ui, sans-serif" font-size="22" font-weight="600">Ω7834 · 8 Hz Resonansarkitektur</text>
    <text x="400" y="255" text-anchor="middle" fill="#38BDF8" font-family="ui-sans-serif, system-ui, sans-serif" font-size="16" font-weight="600">0D KÄRNA</text>
    <text x="160" y="290" text-anchor="middle" fill="#F59E0B" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12">DRIFT-INGÅNG</text>
    <text x="640" y="290" text-anchor="middle" fill="#34D399" font-family="ui-sans-serif, system-ui, sans-serif" font-size="12">TF1766 EXPONERING</text>
  </g>
</svg>`;

function sanitizeSvg(raw: string): string {
  return DOMPurify.sanitize(raw, {
    USE_PROFILES: { svg: true, svgFilters: true },
    ADD_ATTR: ['data-label', 'viewBox', 'preserveAspectRatio'],
  });
}

function parseSvgStructure(svgCode: string): {
  layers: ParsedLayer[];
  texts: ParsedTextNode[];
} {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(svgCode, 'image/svg+xml');
    const svgEl = doc.querySelector('svg');
    if (!svgEl) return { layers: [], texts: [] };

    const gEls = Array.from(svgEl.children).filter((el) => el.tagName.toLowerCase() === 'g');
    const layers: ParsedLayer[] = gEls.map((g, index) => ({
      index,
      id: g.getAttribute('id') || `layer-${index + 1}`,
      label: g.getAttribute('data-label') || g.getAttribute('id') || `Lager ${index + 1}`,
      visible: g.getAttribute('display') !== 'none',
    }));

    const textEls = Array.from(svgEl.querySelectorAll('text'));
    const texts: ParsedTextNode[] = textEls.map((t, index) => ({
      index,
      text: t.textContent ?? '',
    }));

    return { layers, texts };
  } catch {
    return { layers: [], texts: [] };
  }
}

export const OdinSvgLayersApp: React.FC = () => {
  const { user, authReady } = useAuth();
  const [title, setTitle] = useState('Ω7834 Resonansdiagram');
  const [prompt, setPrompt] = useState('');
  const [svgCode, setSvgCode] = useState(() => sanitizeSvg(DEFAULT_STARTER_SVG));
  const [activeProjectId, setActiveProjectId] = useState<string | undefined>(undefined);
  const [selectedLayerIdx, setSelectedLayerIdx] = useState<number>(2);
  const [accentColor, setAccentColor] = useState('#38BDF8');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [savedProjects, setSavedProjects] = useState<PersistedSvgProject[]>([]);

  useEffect(() => {
    if (!authReady || !user) {
      setSavedProjects([]);
      return;
    }
    loadSvgProjectsFromDb()
      .then(setSavedProjects)
      .catch((err) => console.error('Failed loading SVG projects:', err));
  }, [authReady, user]);

  const safeSvg = useMemo(() => sanitizeSvg(svgCode), [svgCode]);
  const { layers, texts } = useMemo(() => parseSvgStructure(safeSvg), [safeSvg]);

  const mutateSvgDom = useCallback(
    (mutator: (svgEl: SVGSVGElement) => void) => {
      const parser = new DOMParser();
      const doc = parser.parseFromString(safeSvg, 'image/svg+xml');
      const svgEl = doc.querySelector('svg');
      if (!svgEl) return;
      mutator(svgEl);
      const serialized = new XMLSerializer().serializeToString(svgEl);
      setSvgCode(sanitizeSvg(serialized));
    },
    [safeSvg]
  );

  const toggleLayerVisibility = (layerIdx: number) => {
    mutateSvgDom((svgEl) => {
      const gEls = Array.from(svgEl.children).filter((el) => el.tagName.toLowerCase() === 'g');
      const target = gEls[layerIdx];
      if (!target) return;
      if (target.getAttribute('display') === 'none') {
        target.removeAttribute('display');
      } else {
        target.setAttribute('display', 'none');
      }
    });
  };

  const moveLayer = (layerIdx: number, direction: -1 | 1) => {
    mutateSvgDom((svgEl) => {
      const gEls = Array.from(svgEl.children).filter((el) => el.tagName.toLowerCase() === 'g');
      const nextIdx = layerIdx + direction;
      if (nextIdx < 0 || nextIdx >= gEls.length) return;
      const cur = gEls[layerIdx];
      const sib = gEls[nextIdx];
      if (direction === -1) {
        svgEl.insertBefore(cur, sib);
      } else {
        svgEl.insertBefore(sib, cur);
      }
      setSelectedLayerIdx(nextIdx);
    });
  };

  const applyColorToSelectedLayer = (hex: string) => {
    setAccentColor(hex);
    mutateSvgDom((svgEl) => {
      const gEls = Array.from(svgEl.children).filter((el) => el.tagName.toLowerCase() === 'g');
      const target = gEls[selectedLayerIdx];
      if (!target) return;
      target.querySelectorAll('path, circle, rect, polygon, line, polyline, ellipse').forEach((el) => {
        if (el.getAttribute('stroke') && el.getAttribute('stroke') !== 'none') {
          el.setAttribute('stroke', hex);
        }
      });
      target.querySelectorAll('text').forEach((el) => {
        el.setAttribute('fill', hex);
      });
    });
  };

  const updateTextNode = (textIdx: number, newVal: string) => {
    mutateSvgDom((svgEl) => {
      const textEls = Array.from(svgEl.querySelectorAll('text'));
      if (textEls[textIdx]) {
        textEls[textIdx].textContent = newVal;
      }
    });
  };

  const handleGenerate = async (refineExisting: boolean) => {
    if (!prompt.trim()) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch('/api/ai/layers/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: prompt.trim(),
          existingSvg: refineExisting ? safeSvg : undefined,
        }),
      });
      const data = (await res.json()) as { title?: string; svgCode?: string; error?: string };
      if (!res.ok || !data.svgCode) {
        throw new Error(data.error || 'Kunde inte generera SVG-lager.');
      }
      setSvgCode(sanitizeSvg(data.svgCode));
      if (data.title) setTitle(data.title);
      if (!refineExisting) setActiveProjectId(undefined);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'SVG-generering misslyckades.');
    } finally {
      setLoading(false);
    }
  };

  const handleExportSvg = () => {
    const blob = new Blob([safeSvg], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'odinos-layers'}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveProject = async () => {
    if (!user) {
      setErrorMsg('Logga in med Google i sidhuvudet för att spara SVG-projekt.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);
    try {
      const savedId = await saveSvgProjectToDb({
        id: activeProjectId,
        title,
        prompt: prompt.trim() || title,
        svgCode: safeSvg,
      });
      if (savedId) {
        setActiveProjectId(savedId);
        const refreshed = await loadSvgProjectsFromDb();
        setSavedProjects(refreshed);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'Kunde inte spara SVG-projekt.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="h-full flex flex-col bg-[#0B0E14] text-slate-200">
      {/* Prompt & Export Bar */}
      <div className="p-3 border-b border-[#1E2636] space-y-2">
        <div className="flex flex-wrap gap-2">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Beskriv ett flerlagers diagram, arkitektur eller ikon att generera/ändra..."
            className="flex-1 min-w-[200px] bg-[#111620] border border-[#1E2636] px-2.5 py-1.5 text-xs text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60"
          />
          <button
            type="button"
            disabled={loading || !prompt.trim()}
            onClick={() => handleGenerate(false)}
            className="px-3 py-1.5 bg-cyan-500/20 border border-cyan-500/60 text-cyan-200 hover:bg-cyan-500/30 disabled:opacity-40 text-xs font-mono flex items-center gap-1"
          >
            {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
            Generera ny
          </button>
          <button
            type="button"
            disabled={loading || !prompt.trim()}
            onClick={() => handleGenerate(true)}
            className="px-2.5 py-1.5 border border-[#1E2636] text-slate-300 hover:border-cyan-500/50 disabled:opacity-40 text-xs font-mono"
          >
            Justera lager
          </button>
          <button
            type="button"
            onClick={handleSaveProject}
            disabled={saving}
            className="px-2.5 py-1.5 border border-emerald-500/50 text-emerald-200 hover:bg-emerald-500/20 text-xs font-mono flex items-center gap-1"
          >
            <Save className="w-3.5 h-3.5" />
            Spara
          </button>
          <button
            type="button"
            onClick={handleExportSvg}
            className="px-2.5 py-1.5 border border-[#1E2636] text-slate-200 hover:bg-[#161D2B] text-xs font-mono flex items-center gap-1"
          >
            <Download className="w-3.5 h-3.5" />
            .SVG
          </button>
        </div>

        {errorMsg && (
          <div className="p-2 border border-rose-500/50 bg-rose-500/10 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Main Split: Sanitized SVG Stage + Layer/Text Inspector */}
      <div className="flex-1 grid grid-cols-1 md:grid-cols-3 min-h-0">
        {/* Live SVG Canvas */}
        <div className="md:col-span-2 p-3 bg-[#080B10] flex flex-col items-center justify-center overflow-auto border-b md:border-b-0 md:border-r border-[#1E2636]">
          <div
            className="w-full max-w-[760px] border border-[#1E2636] bg-[#0B0E14] [&_svg]:w-full [&_svg]:h-auto"
            dangerouslySetInnerHTML={{ __html: safeSvg }}
          />
        </div>

        {/* Layer & Text Controls */}
        <div className="p-3 overflow-y-auto space-y-4">
          {/* Layer Stack */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 flex items-center gap-1">
                <Layers className="w-3 h-3" /> Lager ({layers.length})
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono text-slate-500">Färg:</span>
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => applyColorToSelectedLayer(e.target.value)}
                  className="w-5 h-5 bg-transparent border border-[#1E2636] cursor-pointer"
                />
              </div>
            </div>

            <div className="space-y-1">
              {layers.map((layer) => (
                <div
                  key={`${layer.id}-${layer.index}`}
                  onClick={() => setSelectedLayerIdx(layer.index)}
                  className={`px-2 py-1.5 border flex items-center justify-between gap-2 cursor-pointer text-xs ${
                    selectedLayerIdx === layer.index
                      ? 'border-cyan-500/60 bg-cyan-500/10 text-cyan-200'
                      : 'border-[#1E2636] bg-[#111620] text-slate-300'
                  }`}
                >
                  <span className="truncate font-mono text-[11px]">{layer.label}</span>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveLayer(layer.index, -1);
                      }}
                      className="p-0.5 text-slate-400 hover:text-slate-100"
                    >
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        moveLayer(layer.index, 1);
                      }}
                      className="p-0.5 text-slate-400 hover:text-slate-100"
                    >
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleLayerVisibility(layer.index);
                      }}
                      className="p-0.5 text-slate-400 hover:text-cyan-300"
                    >
                      {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Live Text Nodes */}
          <div>
            <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-2">
              Redigerbar text ({texts.length})
            </div>
            <div className="space-y-1.5">
              {texts.map((t) => (
                <input
                  key={t.index}
                  type="text"
                  value={t.text}
                  onChange={(e) => updateTextNode(t.index, e.target.value)}
                  className="w-full bg-[#111620] border border-[#1E2636] px-2 py-1 text-xs text-slate-200 focus:outline-none focus:border-cyan-500/60"
                />
              ))}
            </div>
          </div>

          {/* Saved SVG Projects */}
          {savedProjects.length > 0 && (
            <div>
              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5">
                Sparade projekt
              </div>
              <div className="space-y-1">
                {savedProjects.map((proj) => (
                  <button
                    key={proj.id}
                    type="button"
                    onClick={() => {
                      setActiveProjectId(proj.id);
                      setTitle(proj.title);
                      setSvgCode(sanitizeSvg(proj.svgCode));
                    }}
                    className="w-full text-left px-2 py-1.5 border border-[#1E2636] bg-[#111620] hover:border-cyan-500/50 text-xs text-cyan-200 truncate"
                  >
                    {proj.title}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
