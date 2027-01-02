import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  FolderPlus,
  Play,
  Plus,
  RotateCcw,
  Send,
  Trash2,
} from 'lucide-react';
import {
  createDefaultPipelineStages,
  DEFAULT_MAX_DEPTH_LIMIT,
  DEFAULT_PIPELINE_PAYLOAD,
  generatePythonPipelineModule,
  PipelineRunResult,
  PipelineStageConfig,
  PipelineStageKind,
  PipelineStagePhase,
  runPipelineStages,
} from '../../engine/modules/llmPipelineModule';

type PipelineSubTab = 'builder' | 'runner' | 'python';

interface OdinPipelineAppProps {
  onSaveToVfs?: (path: string, content: string, description?: string) => void;
}

const SUB_TABS: Array<{ id: PipelineSubTab; label: string }> = [
  { id: 'builder', label: 'Lagerkedja' },
  { id: 'runner', label: 'Kör & Spåra' },
  { id: 'python', label: 'Python-export (.py)' },
];

const ADD_STAGE_TEMPLATES: Array<{
  kind: PipelineStageKind;
  label: string;
  phase: PipelineStagePhase;
  defaultParams: PipelineStageConfig['params'];
}> = [
  {
    kind: 'input_validator',
    label: 'InputValidator (pre)',
    phase: 'pre',
    defaultParams: { maxChars: 2000 },
  },
  {
    kind: 'context_injector',
    label: 'ContextInjector (pre)',
    phase: 'pre',
    defaultParams: { systemPrefix: 'Håll svaret kort och verifierbart.' },
  },
  {
    kind: 'numeric_filter',
    label: 'NumericTransformFilter (transform)',
    phase: 'transform',
    defaultParams: { exponent: 1.5, minMagnitude: 0.5 },
  },
  {
    kind: 'custom_regex',
    label: 'RegexTransformStage (pre/post)',
    phase: 'post',
    defaultParams: { pattern: 'TODO', replacement: '[GRANSKAS]' },
  },
  {
    kind: 'output_guard',
    label: 'OutputGuard (post)',
    phase: 'post',
    defaultParams: { maxChars: 3000, blockedTerms: 'SECRET_KEY,PASSWORD' },
  },
  {
    kind: 'trace_logger',
    label: 'TraceLogger (post)',
    phase: 'post',
    defaultParams: {},
  },
];

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export const OdinPipelineApp: React.FC<OdinPipelineAppProps> = ({ onSaveToVfs }) => {
  const [subTab, setSubTab] = useState<PipelineSubTab>('builder');
  const [stages, setStages] = useState<PipelineStageConfig[]>(() =>
    createDefaultPipelineStages()
  );
  const [maxDepthLimit, setMaxDepthLimit] = useState<number>(DEFAULT_MAX_DEPTH_LIMIT);
  const [newStageKind, setNewStageKind] = useState<PipelineStageKind>('custom_regex');

  // Runner inputs
  const [identity, setIdentity] = useState<string>(DEFAULT_PIPELINE_PAYLOAD.identity);
  const [prompt, setPrompt] = useState<string>(DEFAULT_PIPELINE_PAYLOAD.prompt);
  const [vectorJson, setVectorJson] = useState<string>(
    JSON.stringify(DEFAULT_PIPELINE_PAYLOAD.vector)
  );
  const [mockResponse, setMockResponse] = useState<string>(
    DEFAULT_PIPELINE_PAYLOAD.mockLlmResponse ?? ''
  );
  const [vectorParseError, setVectorParseError] = useState<string>('');
  const [llmLoading, setLlmLoading] = useState<boolean>(false);
  const [llmError, setLlmError] = useState<string>('');
  const [lastRun, setLastRun] = useState<PipelineRunResult>(() =>
    runPipelineStages(
      createDefaultPipelineStages(),
      DEFAULT_PIPELINE_PAYLOAD,
      DEFAULT_MAX_DEPTH_LIMIT
    )
  );

  // Export feedback
  const [copiedPy, setCopiedPy] = useState<boolean>(false);
  const [vfsNotice, setVfsNotice] = useState<string>('');

  const pythonCode = useMemo(
    () => generatePythonPipelineModule(stages, maxDepthLimit),
    [stages, maxDepthLimit]
  );

  const activeCount = useMemo(
    () => stages.filter((s) => s.enabled).length,
    [stages]
  );

  const parseVectorSafe = (): Record<string, number> | null => {
    try {
      const parsed = JSON.parse(vectorJson) as unknown;
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
        setVectorParseError('Vektorn måste vara ett JSON-objekt med nyckel → tal.');
        return null;
      }
      const clean: Record<string, number> = {};
      for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
        const num = Number(v);
        if (!Number.isFinite(num)) {
          setVectorParseError(`Värdet för "${k}" måste vara ett ändligt tal.`);
          return null;
        }
        clean[k] = num;
      }
      setVectorParseError('');
      return clean;
    } catch {
      setVectorParseError('Ogiltig JSON i vektorfältet.');
      return null;
    }
  };

  const handleAddStage = () => {
    const tpl = ADD_STAGE_TEMPLATES.find((t) => t.kind === newStageKind);
    if (!tpl) return;
    const maxExistingDepth = stages.reduce((m, s) => Math.max(m, s.depth), 0);
    const nextDepth = Number(Math.min(maxDepthLimit - 0.5, maxExistingDepth + 1).toFixed(1));
    const created: PipelineStageConfig = {
      id: `stage-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: `${tpl.label.split(' ')[0]}_${stages.length + 1}`,
      phase: tpl.phase,
      kind: tpl.kind,
      enabled: true,
      depth: Math.max(0.5, nextDepth),
      params: { ...tpl.defaultParams },
    };
    setStages((prev) => [...prev, created]);
  };

  const handleMoveStage = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= stages.length) return;
    setStages((prev) => {
      const next = [...prev];
      const [moved] = next.splice(index, 1);
      next.splice(target, 0, moved);
      return next;
    });
  };

  const handleRemoveStage = (id: string) => {
    setStages((prev) => prev.filter((s) => s.id !== id));
  };

  const handleUpdateStage = (
    id: string,
    patch: Partial<PipelineStageConfig>
  ) => {
    setStages((prev) =>
      prev.map((s) => (s.id === id ? { ...s, ...patch } : s))
    );
  };

  const handleUpdateStageParam = (
    id: string,
    key: keyof PipelineStageConfig['params'],
    value: string | number
  ) => {
    setStages((prev) =>
      prev.map((s) =>
        s.id === id ? { ...s, params: { ...s.params, [key]: value } } : s
      )
    );
  };

  const handleRunSandbox = () => {
    const vec = parseVectorSafe();
    if (!vec) return;
    setLlmError('');
    const result = runPipelineStages(
      stages,
      {
        identity,
        prompt,
        vector: vec,
        mockLlmResponse: mockResponse,
      },
      maxDepthLimit
    );
    setLastRun(result);
  };

  const handleRunLiveLlm = async () => {
    const vec = parseVectorSafe();
    if (!vec) return;
    setLlmError('');
    setLlmLoading(true);
    try {
      // 1. Kör pre- och transform-steg lokalt
      const preRun = runPipelineStages(
        stages,
        { identity, prompt, vector: vec, mockLlmResponse: '' },
        maxDepthLimit,
        ['pre', 'transform']
      );
      if (preRun.aborted) {
        setLastRun(preRun);
        return;
      }

      // 2. Anropa backend-rutten med den förbehandlade prompten
      const resp = await fetch('/api/odinos/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: preRun.finalPrompt,
          mode: 'chat',
          activeTab: 'odinos',
        }),
      });
      const data = (await resp.json()) as { reply?: string; error?: string };
      if (!resp.ok || !data.reply) {
        setLlmError(data.error || `HTTP ${resp.status}: Kunde inte hämta svar från LLM-API.`);
        setLastRun(preRun);
        return;
      }

      // 3. Kör post-steg på det faktiska modellsvar som kom tillbaka
      const postRun = runPipelineStages(
        stages,
        {
          identity,
          prompt: preRun.finalPrompt,
          vector: preRun.finalVector,
          mockLlmResponse: data.reply,
        },
        maxDepthLimit,
        ['post']
      );

      setLastRun({
        startedAt: preRun.startedAt,
        totalDurationMs: Number(
          (preRun.totalDurationMs + postRun.totalDurationMs).toFixed(3)
        ),
        maxDepthLimit,
        aborted: postRun.aborted,
        abortReason: postRun.abortReason,
        finalPrompt: preRun.finalPrompt,
        finalResponse: postRun.finalResponse,
        finalVector: preRun.finalVector,
        warnings: [...preRun.warnings, ...postRun.warnings],
        traces: [...preRun.traces, ...postRun.traces],
      });
    } catch (err: unknown) {
      setLlmError(err instanceof Error ? err.message : 'Nätverksfel mot /api/odinos/chat.');
    } finally {
      setLlmLoading(false);
    }
  };

  const handleCopyPython = async () => {
    try {
      await navigator.clipboard.writeText(pythonCode);
      setCopiedPy(true);
      setTimeout(() => setCopiedPy(false), 1800);
    } catch {
      setCopiedPy(false);
    }
  };

  const handleSaveToVfs = () => {
    if (!onSaveToVfs) return;
    onSaveToVfs(
      '/pipeline/llm_pipeline.py',
      pythonCode,
      `Deterministisk LLM-middleware (${activeCount} aktiva lager)`
    );
    setVfsNotice('Sparad i /pipeline/llm_pipeline.py');
  };

  return (
    <div className="flex flex-col h-full gap-2.5 text-slate-200 select-text">
      {/* Top Sub-Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1E2636] shrink-0">
        <div
          className="flex items-center gap-1 bg-[#080B10] border border-[#1E2636] rounded p-0.5 overflow-x-auto"
          role="tablist"
          aria-label="Pipeline-sektioner"
        >
          {SUB_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={subTab === tab.id}
              onClick={() => setSubTab(tab.id)}
              className={`px-2.5 py-1 rounded text-[11px] font-mono transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                subTab === tab.id
                  ? 'bg-[#1B2434] text-cyan-300 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="text-[11px] font-mono text-slate-400 tabular-nums whitespace-nowrap">
          {activeCount}/{stages.length} lager aktiva · Gräns depth &lt; {maxDepthLimit}
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-3">
        {/* ================= TAB 1: LAGERKEDJA ================= */}
        {subTab === 'builder' && (
          <div className="space-y-2.5">
            {/* Toolbar: Add Stage + Max Depth Limit + Reset */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#080B10] border border-[#1E2636] rounded p-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <select
                  value={newStageKind}
                  onChange={(e) => setNewStageKind(e.target.value as PipelineStageKind)}
                  className="bg-[#111620] border border-[#1E2636] rounded px-2 py-1 text-[11px] font-mono text-slate-100 focus:outline-none focus:border-cyan-500/60"
                >
                  {ADD_STAGE_TEMPLATES.map((tpl) => (
                    <option key={tpl.kind} value={tpl.kind}>
                      {tpl.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddStage}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-500/15 border border-cyan-500/40 text-[11px] font-mono text-cyan-200 hover:bg-cyan-500/25 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Plus className="w-3 h-3" />
                  <span>Lägg till lager</span>
                </button>
              </div>

              <div className="flex items-center gap-2 text-[11px] font-mono">
                <label className="flex items-center gap-1.5 text-slate-400">
                  <span>Max depth:</span>
                  <input
                    type="number"
                    min={2}
                    max={50}
                    step={1}
                    value={maxDepthLimit}
                    onChange={(e) =>
                      setMaxDepthLimit(Math.max(2, Number(e.target.value) || 10))
                    }
                    className="w-14 bg-[#111620] border border-[#1E2636] rounded px-1.5 py-0.5 text-slate-100 tabular-nums"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setStages(createDefaultPipelineStages());
                    setMaxDepthLimit(DEFAULT_MAX_DEPTH_LIMIT);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#111620] border border-[#1E2636] text-slate-300 hover:text-cyan-300 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Återställ</span>
                </button>
              </div>
            </div>

            {/* Stage List */}
            {stages.length === 0 ? (
              <div className="p-6 text-center bg-[#080B10] border border-[#1E2636] rounded text-xs text-slate-400 space-y-2">
                <div>Inga lager i kedjan.</div>
                <button
                  type="button"
                  onClick={() => setStages(createDefaultPipelineStages())}
                  className="px-3 py-1 rounded bg-[#111620] border border-[#1E2636] text-cyan-300 font-mono text-[11px] cursor-pointer"
                >
                  Ladda standardkedja
                </button>
              </div>
            ) : (
              <div className="divide-y divide-[#1E2636] border border-[#1E2636] rounded bg-[#080B10]">
                {stages.map((stage, idx) => {
                  const depthOutOfBounds =
                    !Number.isFinite(stage.depth) ||
                    stage.depth < 0 ||
                    stage.depth >= maxDepthLimit;
                  return (
                    <div
                      key={stage.id}
                      className={`p-2.5 space-y-2 ${
                        stage.enabled ? '' : 'opacity-60'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-mono text-slate-500 tabular-nums w-5">
                            {String(idx + 1).padStart(2, '0')}
                          </span>
                          <input
                            type="text"
                            value={stage.name}
                            onChange={(e) =>
                              handleUpdateStage(stage.id, { name: e.target.value })
                            }
                            aria-label="Lagernamn"
                            className="bg-[#111620] border border-[#1E2636] rounded px-2 py-0.5 text-xs font-mono font-semibold text-slate-100 w-44 focus:outline-none focus:border-cyan-500/60"
                          />
                          <select
                            value={stage.phase}
                            onChange={(e) =>
                              handleUpdateStage(stage.id, {
                                phase: e.target.value as PipelineStagePhase,
                              })
                            }
                            aria-label="Lagerfas"
                            className="bg-[#111620] border border-[#1E2636] rounded px-1.5 py-0.5 text-[11px] font-mono text-cyan-300"
                          >
                            <option value="pre">pre</option>
                            <option value="transform">transform</option>
                            <option value="post">post</option>
                          </select>
                          <label className="inline-flex items-center gap-1 text-[11px] font-mono text-slate-400">
                            <span>depth=</span>
                            <input
                              type="number"
                              step={0.5}
                              value={stage.depth}
                              onChange={(e) =>
                                handleUpdateStage(stage.id, {
                                  depth: Number(e.target.value),
                                })
                              }
                              className={`w-16 bg-[#111620] border rounded px-1.5 py-0.5 tabular-nums ${
                                depthOutOfBounds
                                  ? 'border-rose-500/70 text-rose-300'
                                  : 'border-[#1E2636] text-slate-100'
                              }`}
                            />
                          </label>
                          {depthOutOfBounds && (
                            <span className="text-[10px] font-mono text-rose-400">
                              ✖ Överskrider gräns {maxDepthLimit}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateStage(stage.id, { enabled: !stage.enabled })
                            }
                            className={`px-2 py-0.5 rounded border text-[10px] font-mono cursor-pointer whitespace-nowrap shrink-0 ${
                              stage.enabled
                                ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-300'
                                : 'bg-[#111620] border-[#1E2636] text-slate-400'
                            }`}
                          >
                            {stage.enabled ? '● Aktiv' : '○ Av'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveStage(idx, -1)}
                            disabled={idx === 0}
                            title="Flytta upp"
                            className="p-1 rounded bg-[#111620] border border-[#1E2636] text-slate-300 hover:text-cyan-300 disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveStage(idx, 1)}
                            disabled={idx === stages.length - 1}
                            title="Flytta ned"
                            className="p-1 rounded bg-[#111620] border border-[#1E2636] text-slate-300 hover:text-cyan-300 disabled:opacity-35 cursor-pointer"
                          >
                            <ArrowDown className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveStage(stage.id)}
                            title="Ta bort lager"
                            className="p-1 rounded bg-[#111620] border border-[#1E2636] text-slate-400 hover:text-rose-300 hover:border-rose-500/40 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {/* Stage-specific parameter controls */}
                      <div className="pl-7 flex flex-wrap items-center gap-3 text-[11px] font-mono">
                        {stage.kind === 'input_validator' && (
                          <label className="flex items-center gap-1.5 text-slate-400">
                            <span>Max tecken:</span>
                            <input
                              type="number"
                              min={10}
                              max={20000}
                              value={stage.params.maxChars ?? 2000}
                              onChange={(e) =>
                                handleUpdateStageParam(
                                  stage.id,
                                  'maxChars',
                                  Number(e.target.value)
                                )
                              }
                              className="w-24 bg-[#111620] border border-[#1E2636] rounded px-1.5 py-0.5 text-slate-100 tabular-nums"
                            />
                          </label>
                        )}

                        {stage.kind === 'context_injector' && (
                          <label className="flex items-center gap-1.5 text-slate-400 flex-1 min-w-[240px]">
                            <span>Systemprefix:</span>
                            <input
                              type="text"
                              value={stage.params.systemPrefix ?? ''}
                              onChange={(e) =>
                                handleUpdateStageParam(
                                  stage.id,
                                  'systemPrefix',
                                  e.target.value
                                )
                              }
                              className="flex-1 bg-[#111620] border border-[#1E2636] rounded px-2 py-0.5 text-slate-100 font-sans"
                            />
                          </label>
                        )}

                        {stage.kind === 'numeric_filter' && (
                          <>
                            <label className="flex items-center gap-1.5 text-slate-400">
                              <span>Exponent (teckenbevarande):</span>
                              <input
                                type="number"
                                step={0.1}
                                value={stage.params.exponent ?? 1.5}
                                onChange={(e) =>
                                  handleUpdateStageParam(
                                    stage.id,
                                    'exponent',
                                    Number(e.target.value)
                                  )
                                }
                                className="w-16 bg-[#111620] border border-[#1E2636] rounded px-1.5 py-0.5 text-slate-100 tabular-nums"
                              />
                            </label>
                            <label className="flex items-center gap-1.5 text-slate-400">
                              <span>Min |värde|:</span>
                              <input
                                type="number"
                                step={0.1}
                                min={0}
                                value={stage.params.minMagnitude ?? 0.5}
                                onChange={(e) =>
                                  handleUpdateStageParam(
                                    stage.id,
                                    'minMagnitude',
                                    Number(e.target.value)
                                  )
                                }
                                className="w-16 bg-[#111620] border border-[#1E2636] rounded px-1.5 py-0.5 text-slate-100 tabular-nums"
                              />
                            </label>
                          </>
                        )}

                        {stage.kind === 'output_guard' && (
                          <>
                            <label className="flex items-center gap-1.5 text-slate-400">
                              <span>Max tecken:</span>
                              <input
                                type="number"
                                min={10}
                                max={20000}
                                value={stage.params.maxChars ?? 3000}
                                onChange={(e) =>
                                  handleUpdateStageParam(
                                    stage.id,
                                    'maxChars',
                                    Number(e.target.value)
                                  )
                                }
                                className="w-24 bg-[#111620] border border-[#1E2636] rounded px-1.5 py-0.5 text-slate-100 tabular-nums"
                              />
                            </label>
                            <label className="flex items-center gap-1.5 text-slate-400 flex-1 min-w-[200px]">
                              <span>Spärrord (komma):</span>
                              <input
                                type="text"
                                value={stage.params.blockedTerms ?? ''}
                                onChange={(e) =>
                                  handleUpdateStageParam(
                                    stage.id,
                                    'blockedTerms',
                                    e.target.value
                                  )
                                }
                                className="flex-1 bg-[#111620] border border-[#1E2636] rounded px-2 py-0.5 text-slate-100"
                              />
                            </label>
                          </>
                        )}

                        {stage.kind === 'custom_regex' && (
                          <>
                            <label className="flex items-center gap-1.5 text-slate-400">
                              <span>Regex:</span>
                              <input
                                type="text"
                                value={stage.params.pattern ?? ''}
                                onChange={(e) =>
                                  handleUpdateStageParam(
                                    stage.id,
                                    'pattern',
                                    e.target.value
                                  )
                                }
                                className="w-32 bg-[#111620] border border-[#1E2636] rounded px-1.5 py-0.5 text-slate-100"
                              />
                            </label>
                            <label className="flex items-center gap-1.5 text-slate-400">
                              <span>Ersätt med:</span>
                              <input
                                type="text"
                                value={stage.params.replacement ?? ''}
                                onChange={(e) =>
                                  handleUpdateStageParam(
                                    stage.id,
                                    'replacement',
                                    e.target.value
                                  )
                                }
                                className="w-32 bg-[#111620] border border-[#1E2636] rounded px-1.5 py-0.5 text-slate-100"
                              />
                            </label>
                          </>
                        )}

                        {stage.kind === 'trace_logger' && (
                          <span className="text-slate-500">
                            Loggar komplett, läsbar ögonblicksbild av indata, vektorer och varningar utan dolda tillstånd.
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 2: KÖR & SPÅRA ================= */}
        {subTab === 'runner' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              {/* Payload Form */}
              <div className="lg:col-span-5 bg-[#080B10] border border-[#1E2636] rounded p-3 space-y-2.5">
                <div className="text-xs font-semibold text-slate-100">
                  Testindata till kedjan
                </div>

                <label className="block space-y-1">
                  <span className="text-[11px] font-mono text-slate-400">Användar-ID</span>
                  <input
                    type="text"
                    value={identity}
                    onChange={(e) => setIdentity(e.target.value)}
                    className="w-full bg-[#111620] border border-[#1E2636] rounded px-2 py-1 text-xs font-mono text-slate-100"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-mono text-slate-400">Prompt</span>
                  <textarea
                    rows={3}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                    className="w-full bg-[#111620] border border-[#1E2636] rounded px-2 py-1.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-500/60"
                  />
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-mono text-slate-400">
                    Testvektor (JSON — stödjer negativa tal)
                  </span>
                  <input
                    type="text"
                    value={vectorJson}
                    onChange={(e) => setVectorJson(e.target.value)}
                    className="w-full bg-[#111620] border border-[#1E2636] rounded px-2 py-1 text-xs font-mono text-slate-100"
                  />
                  {vectorParseError && (
                    <span className="text-[11px] text-rose-400">{vectorParseError}</span>
                  )}
                </label>

                <label className="block space-y-1">
                  <span className="text-[11px] font-mono text-slate-400">
                    Exempelsvar (används endast i sandlådeläge)
                  </span>
                  <textarea
                    rows={2}
                    value={mockResponse}
                    onChange={(e) => setMockResponse(e.target.value)}
                    className="w-full bg-[#111620] border border-[#1E2636] rounded px-2 py-1 text-xs text-slate-100"
                  />
                </label>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleRunSandbox}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-cyan-500/15 border border-cyan-500/45 text-[11px] font-mono text-cyan-200 hover:bg-cyan-500/25 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Play className="w-3.5 h-3.5" />
                    <span>Kör sandlåda</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRunLiveLlm}
                    disabled={llmLoading}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#111620] border border-[#1E2636] text-[11px] font-mono text-slate-200 hover:border-emerald-500/50 hover:text-emerald-300 disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{llmLoading ? 'Anropar LLM...' : 'Kör mot LLM-API'}</span>
                  </button>
                </div>

                {llmError && (
                  <div className="p-2 rounded bg-rose-500/10 border border-rose-500/35 text-[11px] text-rose-300">
                    {llmError}
                  </div>
                )}
              </div>

              {/* Execution Result + Trace Table */}
              <div className="lg:col-span-7 bg-[#080B10] border border-[#1E2636] rounded p-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1E2636] pb-2">
                  <span className="text-xs font-semibold text-slate-100">
                    Spårningsresultat (Transparent körning)
                  </span>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400">
                    {lastRun.aborted ? (
                      <span className="text-rose-400">✖ AVBRUTEN</span>
                    ) : (
                      <span className="text-emerald-400">● KLAR</span>
                    )}{' '}
                    · {lastRun.traces.length} steg · {lastRun.totalDurationMs.toFixed(2)} ms
                  </span>
                </div>

                {lastRun.aborted && lastRun.abortReason && (
                  <div className="p-2 rounded bg-rose-500/10 border border-rose-500/40 text-[11px] text-rose-300">
                    {lastRun.abortReason}
                  </div>
                )}

                {/* Trace Table */}
                <div className="border border-[#1E2636] rounded overflow-x-auto bg-[#0B0E14]">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="border-b border-[#1E2636] text-slate-400 font-mono">
                        <th className="py-1.5 px-2">Lager</th>
                        <th className="py-1.5 px-2">Fas · Depth</th>
                        <th className="py-1.5 px-2">Tid</th>
                        <th className="py-1.5 px-2">Status</th>
                        <th className="py-1.5 px-2">Detaljer</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1E2636]">
                      {lastRun.traces.map((tr, i) => (
                        <tr key={`${tr.stageId}-${i}`} className="align-top">
                          <td className="py-1.5 px-2 font-mono font-semibold text-slate-100 whitespace-nowrap">
                            {tr.stageName}
                          </td>
                          <td className="py-1.5 px-2 font-mono text-slate-400 whitespace-nowrap tabular-nums">
                            {tr.phase} · {tr.depth}
                          </td>
                          <td className="py-1.5 px-2 font-mono text-slate-300 whitespace-nowrap tabular-nums">
                            {tr.durationMs.toFixed(2)} ms
                          </td>
                          <td
                            className={`py-1.5 px-2 font-mono whitespace-nowrap ${
                              tr.status === 'OK'
                                ? 'text-emerald-400'
                                : tr.status === 'WARNING'
                                  ? 'text-amber-300'
                                  : 'text-rose-400'
                            }`}
                          >
                            {tr.status === 'OK'
                              ? '● OK'
                              : tr.status === 'WARNING'
                                ? '▲ VARNING'
                                : '✖ FEL'}
                          </td>
                          <td className="py-1.5 px-2 text-slate-300">
                            {tr.notes.join(' ')}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Final Outputs */}
                <div className="space-y-1.5 text-[11px]">
                  <div className="p-2 rounded bg-[#0B0E14] border border-[#1E2636]">
                    <div className="font-mono text-slate-400 mb-0.5">Slutlig prompt</div>
                    <pre className="whitespace-pre-wrap font-mono text-[11px] text-slate-200">
                      {lastRun.finalPrompt}
                    </pre>
                  </div>
                  <div className="p-2 rounded bg-[#0B0E14] border border-[#1E2636]">
                    <div className="font-mono text-slate-400 mb-0.5">Slutligt svar</div>
                    <div className="text-slate-200 leading-snug whitespace-pre-wrap">
                      {lastRun.finalResponse || '—'}
                    </div>
                  </div>
                  <div className="p-2 rounded bg-[#0B0E14] border border-[#1E2636] font-mono">
                    <span className="text-slate-400">Slutlig vektor: </span>
                    <span className="text-cyan-300 tabular-nums">
                      {JSON.stringify(lastRun.finalVector)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: PYTHON-EXPORT ================= */}
        {subTab === 'python' && (
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#080B10] border border-[#1E2636] rounded p-2.5">
              <div className="text-[11px] text-slate-300">
                <span className="font-mono font-semibold text-cyan-300">llm_pipeline.py</span> ·
                Korrigerad Python 3-modul (teckenbevarande transform, komplett typning, PyTorch{' '}
                <span className="font-mono">register_forward_hook</span>-hjälpare)
                {vfsNotice && <span className="text-emerald-400 ml-2">· {vfsNotice}</span>}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyPython}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#111620] border border-[#1E2636] text-[11px] font-mono text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300 cursor-pointer whitespace-nowrap shrink-0"
                >
                  {copiedPy ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedPy ? 'Kopierad' : 'Kopiera Python'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile('llm_pipeline.py', pythonCode, 'text/x-python;charset=utf-8')
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#111620] border border-[#1E2636] text-[11px] font-mono text-slate-200 hover:border-cyan-500/50 hover:text-cyan-300 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Download className="w-3 h-3" />
                  <span>Ladda ned .py</span>
                </button>
                {onSaveToVfs && (
                  <button
                    type="button"
                    onClick={handleSaveToVfs}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-500/15 border border-cyan-500/40 text-[11px] font-mono text-cyan-200 hover:bg-cyan-500/25 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <FolderPlus className="w-3 h-3" />
                    <span>Spara i .dna_minne</span>
                  </button>
                )}
              </div>
            </div>

            <pre className="p-3 bg-[#06090F] border border-[#1E2636] rounded text-[11px] font-mono text-slate-200 overflow-x-auto leading-relaxed">
              {pythonCode}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
};
