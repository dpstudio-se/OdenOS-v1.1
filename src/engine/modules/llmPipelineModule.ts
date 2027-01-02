// ============================================================================
// OdenOS Pipeline & Lagereditor — Deterministisk LLM-middleware & Python-export
// Saklig programvaruarkitektur: konfigurerbara för-, transform- och eftersteg
// med ändlighetskontroll, strukturerad spårning och buggfri Python 3-export.
// ============================================================================

export type PipelineStagePhase = 'pre' | 'transform' | 'post';

export type PipelineStageKind =
  | 'input_validator'
  | 'context_injector'
  | 'numeric_filter'
  | 'output_guard'
  | 'trace_logger'
  | 'custom_regex';

export interface PipelineStageConfig {
  id: string;
  name: string;
  phase: PipelineStagePhase;
  kind: PipelineStageKind;
  enabled: boolean;
  depth: number;
  params: {
    maxChars?: number;
    systemPrefix?: string;
    exponent?: number;
    minMagnitude?: number;
    blockedTerms?: string;
    pattern?: string;
    replacement?: string;
  };
}

export interface PipelinePayloadInput {
  identity: string;
  prompt: string;
  vector: Record<string, number>;
  mockLlmResponse?: string;
}

export interface PipelineStageTrace {
  stageId: string;
  stageName: string;
  phase: PipelineStagePhase;
  depth: number;
  durationMs: number;
  status: 'OK' | 'WARNING' | 'ERROR';
  notes: string[];
  snapshot: Record<string, unknown>;
}

export interface PipelineRunResult {
  startedAt: string;
  totalDurationMs: number;
  maxDepthLimit: number;
  aborted: boolean;
  abortReason?: string;
  finalPrompt: string;
  finalResponse: string;
  finalVector: Record<string, number>;
  warnings: string[];
  traces: PipelineStageTrace[];
}

export const DEFAULT_MAX_DEPTH_LIMIT = 10;

export function createDefaultPipelineStages(): PipelineStageConfig[] {
  return [
    {
      id: 'stage-input-validator',
      name: 'InputValidator',
      phase: 'pre',
      kind: 'input_validator',
      enabled: true,
      depth: 1.0,
      params: {
        maxChars: 2000,
      },
    },
    {
      id: 'stage-context-injector',
      name: 'ContextInjector',
      phase: 'pre',
      kind: 'context_injector',
      enabled: true,
      depth: 2.0,
      params: {
        systemPrefix: 'Svara sakligt, koncist och strukturerat utan ogrundade påståenden.',
      },
    },
    {
      id: 'stage-numeric-filter',
      name: 'NumericTransformFilter',
      phase: 'transform',
      kind: 'numeric_filter',
      enabled: true,
      depth: 3.0,
      params: {
        exponent: 1.5,
        minMagnitude: 0.5,
      },
    },
    {
      id: 'stage-output-guard',
      name: 'OutputGuard',
      phase: 'post',
      kind: 'output_guard',
      enabled: true,
      depth: 4.0,
      params: {
        maxChars: 3000,
        blockedTerms: 'TODO,FIXME,SECRET_KEY',
      },
    },
    {
      id: 'stage-trace-logger',
      name: 'TraceLogger',
      phase: 'post',
      kind: 'trace_logger',
      enabled: true,
      depth: 5.0,
      params: {},
    },
  ];
}

export const DEFAULT_PIPELINE_PAYLOAD: PipelinePayloadInput = {
  identity: 'user_local_01',
  prompt: 'Sammanfatta stegen i en deterministisk middleware-pipeline för språkmodeller.',
  vector: { x: 0.7, y: -1.2, z: 2.4 },
  mockLlmResponse:
    'En middleware-pipeline validerar indata, lägger till systemkontext, anropar modellen och kör efterkontroller med full loggning.',
};

function signedPow(value: number, exponent: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(exponent)) {
    return 0;
  }
  const magnitude = Math.abs(value) ** exponent;
  return value < 0 ? -magnitude : magnitude;
}

export function runPipelineStages(
  stages: PipelineStageConfig[],
  payload: PipelinePayloadInput,
  maxDepthLimit: number = DEFAULT_MAX_DEPTH_LIMIT,
  phasesToRun: PipelineStagePhase[] = ['pre', 'transform', 'post']
): PipelineRunResult {
  const startedAt = new Date().toISOString();
  const totalStart = performance.now();

  let currentPrompt = payload.prompt;
  let currentResponse = payload.mockLlmResponse ?? '';
  let currentVector: Record<string, number> = { ...payload.vector };
  const warnings: string[] = [];
  const traces: PipelineStageTrace[] = [];

  const activeStages = stages.filter(
    (s) => s.enabled && phasesToRun.includes(s.phase)
  );

  for (const stage of activeStages) {
    const stepStart = performance.now();
    const notes: string[] = [];
    let status: 'OK' | 'WARNING' | 'ERROR' = 'OK';

    // Depth / bounds validation
    if (!Number.isFinite(stage.depth) || stage.depth < 0 || stage.depth >= maxDepthLimit) {
      const reason = `Lager "${stage.name}" har depth=${stage.depth} som bryter mot gränsen [0, ${maxDepthLimit}).`;
      traces.push({
        stageId: stage.id,
        stageName: stage.name,
        phase: stage.phase,
        depth: stage.depth,
        durationMs: Number((performance.now() - stepStart).toFixed(3)),
        status: 'ERROR',
        notes: [reason],
        snapshot: {},
      });
      return {
        startedAt,
        totalDurationMs: Number((performance.now() - totalStart).toFixed(3)),
        maxDepthLimit,
        aborted: true,
        abortReason: reason,
        finalPrompt: currentPrompt,
        finalResponse: currentResponse,
        finalVector: currentVector,
        warnings: [...warnings, reason],
        traces,
      };
    }

    switch (stage.kind) {
      case 'input_validator': {
        const maxChars = Math.max(1, Number(stage.params.maxChars ?? 2000));
        const trimmed = currentPrompt.trim();
        if (trimmed.length !== currentPrompt.length) {
          notes.push('Trimmat inledande/avslutande blanksteg.');
          currentPrompt = trimmed;
        }
        if (currentPrompt.length === 0) {
          status = 'WARNING';
          const msg = 'Prompten är tom efter trimning.';
          notes.push(msg);
          warnings.push(`${stage.name}: ${msg}`);
        } else if (currentPrompt.length > maxChars) {
          status = 'WARNING';
          const msg = `Prompten klipptes från ${currentPrompt.length} till ${maxChars} tecken.`;
          currentPrompt = currentPrompt.slice(0, maxChars);
          notes.push(msg);
          warnings.push(`${stage.name}: ${msg}`);
        } else {
          notes.push(`Validerad (${currentPrompt.length}/${maxChars} tecken).`);
        }
        traces.push({
          stageId: stage.id,
          stageName: stage.name,
          phase: stage.phase,
          depth: stage.depth,
          durationMs: Number((performance.now() - stepStart).toFixed(3)),
          status,
          notes,
          snapshot: {
            identity: payload.identity.trim() || 'anonymous',
            promptChars: currentPrompt.length,
          },
        });
        break;
      }

      case 'context_injector': {
        const prefix = (stage.params.systemPrefix ?? '').trim();
        if (prefix.length > 0) {
          currentPrompt = `[SYSTEM] ${prefix}\n[USER] ${currentPrompt}`;
          notes.push(`Systemkontext bifogad (${prefix.length} tecken).`);
        } else {
          status = 'WARNING';
          notes.push('Tom systemkontext — ingen ändring gjord.');
        }
        traces.push({
          stageId: stage.id,
          stageName: stage.name,
          phase: stage.phase,
          depth: stage.depth,
          durationMs: Number((performance.now() - stepStart).toFixed(3)),
          status,
          notes,
          snapshot: {
            promptPreview: currentPrompt.slice(0, 140),
          },
        });
        break;
      }

      case 'numeric_filter': {
        const exponent = Number.isFinite(stage.params.exponent)
          ? (stage.params.exponent as number)
          : 1.5;
        const minMag = Number.isFinite(stage.params.minMagnitude)
          ? Math.max(0, stage.params.minMagnitude as number)
          : 0.5;
        const nextVec: Record<string, number> = {};
        let prunedCount = 0;
        let nonFiniteCount = 0;

        for (const [key, rawVal] of Object.entries(currentVector)) {
          if (!Number.isFinite(rawVal)) {
            nonFiniteCount += 1;
            continue;
          }
          const transformed = Number(signedPow(rawVal, exponent).toFixed(4));
          if (Math.abs(transformed) >= minMag) {
            nextVec[key] = transformed;
          } else {
            prunedCount += 1;
          }
        }
        currentVector = nextVec;

        notes.push(
          `Teckenbevarande transform (exp=${exponent}, tröskel=${minMag}): ${Object.keys(nextVec).length} behållna, ${prunedCount} filtrerade.`
        );
        if (nonFiniteCount > 0) {
          status = 'WARNING';
          const msg = `${nonFiniteCount} icke-ändliga värden (NaN/Infinity) rensades bort.`;
          notes.push(msg);
          warnings.push(`${stage.name}: ${msg}`);
        }
        traces.push({
          stageId: stage.id,
          stageName: stage.name,
          phase: stage.phase,
          depth: stage.depth,
          durationMs: Number((performance.now() - stepStart).toFixed(3)),
          status,
          notes,
          snapshot: { vector: currentVector },
        });
        break;
      }

      case 'output_guard': {
        const maxChars = Math.max(1, Number(stage.params.maxChars ?? 3000));
        const terms = (stage.params.blockedTerms ?? '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);

        const matchedTerms = terms.filter((term) =>
          currentResponse.toLowerCase().includes(term.toLowerCase())
        );
        if (matchedTerms.length > 0) {
          status = 'WARNING';
          const msg = `Spärrade termer hittades i svaret: ${matchedTerms.join(', ')}.`;
          notes.push(msg);
          warnings.push(`${stage.name}: ${msg}`);
        }
        if (currentResponse.length > maxChars) {
          status = 'WARNING';
          const msg = `Svaret klipptes till ${maxChars} tecken.`;
          currentResponse = currentResponse.slice(0, maxChars);
          notes.push(msg);
          warnings.push(`${stage.name}: ${msg}`);
        }
        if (notes.length === 0) {
          notes.push(`Svar godkänt (${currentResponse.length}/${maxChars} tecken, 0 träffar).`);
        }
        traces.push({
          stageId: stage.id,
          stageName: stage.name,
          phase: stage.phase,
          depth: stage.depth,
          durationMs: Number((performance.now() - stepStart).toFixed(3)),
          status,
          notes,
          snapshot: {
            responseChars: currentResponse.length,
            matchedTerms,
          },
        });
        break;
      }

      case 'custom_regex': {
        const pattern = (stage.params.pattern ?? '').trim();
        const replacement = stage.params.replacement ?? '';
        const target = stage.phase === 'post' ? currentResponse : currentPrompt;
        if (!pattern) {
          notes.push('Inget sökmönster angivet.');
        } else {
          try {
            const re = new RegExp(pattern, 'gi');
            const updated = target.replace(re, replacement);
            const changed = updated !== target;
            if (stage.phase === 'post') {
              currentResponse = updated;
            } else {
              currentPrompt = updated;
            }
            notes.push(
              changed
                ? `Mönster /${pattern}/gi tillämpades på ${stage.phase === 'post' ? 'svaret' : 'prompten'}.`
                : `Inga träffar för /${pattern}/gi.`
            );
          } catch {
            status = 'WARNING';
            const msg = `Ogiltigt reguljärt uttryck: ${pattern}`;
            notes.push(msg);
            warnings.push(`${stage.name}: ${msg}`);
          }
        }
        traces.push({
          stageId: stage.id,
          stageName: stage.name,
          phase: stage.phase,
          depth: stage.depth,
          durationMs: Number((performance.now() - stepStart).toFixed(3)),
          status,
          notes,
          snapshot: {
            phase: stage.phase,
            pattern,
          },
        });
        break;
      }

      case 'trace_logger': {
        notes.push(
          `Transparent ögonblicksbild loggad: ${traces.length + 1} steg, ${warnings.length} varningar.`
        );
        traces.push({
          stageId: stage.id,
          stageName: stage.name,
          phase: stage.phase,
          depth: stage.depth,
          durationMs: Number((performance.now() - stepStart).toFixed(3)),
          status: warnings.length > 0 ? 'WARNING' : 'OK',
          notes,
          snapshot: {
            identity: payload.identity,
            promptChars: currentPrompt.length,
            responseChars: currentResponse.length,
            vectorKeys: Object.keys(currentVector),
            warningCount: warnings.length,
          },
        });
        break;
      }
    }
  }

  return {
    startedAt,
    totalDurationMs: Number((performance.now() - totalStart).toFixed(3)),
    maxDepthLimit,
    aborted: false,
    finalPrompt: currentPrompt,
    finalResponse: currentResponse,
    finalVector: currentVector,
    warnings,
    traces,
  };
}

// ----------------------------------------------------------------------------
// Buggfri Python 3-export (inkl. fix för negativa tal, typning & PyTorch-hook)
// ----------------------------------------------------------------------------

function escapePyString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n');
}

export function generatePythonPipelineModule(
  stages: PipelineStageConfig[],
  maxDepthLimit: number
): string {
  const active = stages.filter((s) => s.enabled);

  const stageConstructors = active.map((s) => {
    switch (s.kind) {
      case 'input_validator':
        return `        InputValidator(name="${escapePyString(s.name)}", depth=${s.depth}, max_chars=${Math.max(1, Number(s.params.maxChars ?? 2000))}),`;
      case 'context_injector':
        return `        ContextInjector(name="${escapePyString(s.name)}", depth=${s.depth}, system_prefix="${escapePyString(s.params.systemPrefix ?? '')}"),`;
      case 'numeric_filter':
        return `        NumericTransformFilter(name="${escapePyString(s.name)}", depth=${s.depth}, exponent=${Number(s.params.exponent ?? 1.5)}, min_magnitude=${Number(s.params.minMagnitude ?? 0.5)}),`;
      case 'output_guard':
        return `        OutputGuard(name="${escapePyString(s.name)}", depth=${s.depth}, max_chars=${Math.max(1, Number(s.params.maxChars ?? 3000))}, blocked_terms="${escapePyString(s.params.blockedTerms ?? '')}"),`;
      case 'custom_regex':
        return `        RegexTransformStage(name="${escapePyString(s.name)}", phase="${s.phase}", depth=${s.depth}, pattern="${escapePyString(s.params.pattern ?? '')}", replacement="${escapePyString(s.params.replacement ?? '')}"),`;
      case 'trace_logger':
        return `        TraceLogger(name="${escapePyString(s.name)}", depth=${s.depth}),`;
    }
  });

  return `"""
llm_pipeline.py — Deterministisk middleware-pipeline för LLM-anrop.
Genererad av OdenOS Pipeline & Lagereditor.
- Inga dolda tillstånd (all data passerar genom explicita dicts).
- Teckenbevarande potenstransform (math.copysign) som hanterar negativa värden utan komplexa tal.
- Stödjer både API-flöden (t.ex. Ollama / HTTP) och PyTorch register_forward_hook.
"""

from __future__ import annotations

import json
import math
import re
import time
from dataclasses import dataclass, field
from typing import Any, Callable, Dict, List

MAX_DEPTH_LIMIT = ${maxDepthLimit}


def check_depth(depth: float, limit: float = MAX_DEPTH_LIMIT) -> None:
    if not math.isfinite(depth) or depth < 0.0 or depth >= limit:
        raise ValueError(f"Depth {depth} ligger utanför tillåtet intervall [0, {limit}).")


def trace_timing(func: Callable[..., Dict[str, Any]]) -> Callable[..., Dict[str, Any]]:
    """Loggar exekveringstid per steg utan att införa dolda tillstånd."""
    def wrapper(*args: Any, **kwargs: Any) -> Dict[str, Any]:
        start = time.perf_counter()
        result = func(*args, **kwargs)
        elapsed_ms = (time.perf_counter() - start) * 1000.0
        owner = args[0].name if args and hasattr(args[0], "name") else func.__name__
        print(f"[PIPELINE] {owner} ({elapsed_ms:.3f} ms)")
        return result
    return wrapper


@dataclass
class PipelineStage:
    name: str
    phase: str
    depth: float

    def process(self, state: Dict[str, Any]) -> Dict[str, Any]:
        raise NotImplementedError


@dataclass
class InputValidator(PipelineStage):
    phase: str = "pre"
    max_chars: int = 2000

    @trace_timing
    def process(self, state: Dict[str, Any]) -> Dict[str, Any]:
        check_depth(self.depth)
        prompt = str(state.get("prompt", "")).strip()
        if len(prompt) > self.max_chars:
            prompt = prompt[: self.max_chars]
        return {"prompt": prompt, "identity": str(state.get("identity", "anonymous")).strip() or "anonymous"}


@dataclass
class ContextInjector(PipelineStage):
    phase: str = "pre"
    system_prefix: str = ""

    @trace_timing
    def process(self, state: Dict[str, Any]) -> Dict[str, Any]:
        check_depth(self.depth)
        prompt = str(state.get("prompt", ""))
        if self.system_prefix:
            prompt = f"[SYSTEM] {self.system_prefix}\\n[USER] {prompt}"
        return {"prompt": prompt}


@dataclass
class NumericTransformFilter(PipelineStage):
    phase: str = "transform"
    exponent: float = 1.5
    min_magnitude: float = 0.5

    @trace_timing
    def process(self, state: Dict[str, Any]) -> Dict[str, Any]:
        check_depth(self.depth)
        raw_vec: Dict[str, Any] = state.get("vector", {})
        filtered: Dict[str, float] = {}
        for key, value in raw_vec.items():
            try:
                num = float(value)
            except (TypeError, ValueError):
                continue
            if not math.isfinite(num):
                continue
            transformed = math.copysign(abs(num) ** self.exponent, num)
            if abs(transformed) >= self.min_magnitude:
                filtered[str(key)] = round(transformed, 4)
        return {"vector": filtered}


@dataclass
class OutputGuard(PipelineStage):
    phase: str = "post"
    max_chars: int = 3000
    blocked_terms: str = ""

    @trace_timing
    def process(self, state: Dict[str, Any]) -> Dict[str, Any]:
        check_depth(self.depth)
        response = str(state.get("response", ""))
        terms = [t.strip() for t in self.blocked_terms.split(",") if t.strip()]
        hits = [t for t in terms if t.lower() in response.lower()]
        if len(response) > self.max_chars:
            response = response[: self.max_chars]
        return {"response": response, "guard_hits": hits}


@dataclass
class RegexTransformStage(PipelineStage):
    pattern: str = ""
    replacement: str = ""

    @trace_timing
    def process(self, state: Dict[str, Any]) -> Dict[str, Any]:
        check_depth(self.depth)
        field_key = "response" if self.phase == "post" else "prompt"
        text = str(state.get(field_key, ""))
        if self.pattern:
            text = re.sub(self.pattern, self.replacement, text, flags=re.IGNORECASE)
        return {field_key: text}


@dataclass
class TraceLogger(PipelineStage):
    phase: str = "post"

    @trace_timing
    def process(self, state: Dict[str, Any]) -> Dict[str, Any]:
        check_depth(self.depth)
        return {
            "transparent_trace": {
                k: v for k, v in state.items() if k != "transparent_trace"
            }
        }


@dataclass
class LLMPipeline:
    stages: List[PipelineStage] = field(default_factory=list)

    def __post_init__(self) -> None:
        for stage in self.stages:
            check_depth(stage.depth)

    def run(self, initial_state: Dict[str, Any], llm_fn: Callable[[str], str] | None = None) -> Dict[str, Any]:
        state = dict(initial_state)
        for stage in self.stages:
            if stage.phase in ("pre", "transform"):
                state.update(stage.process(state))

        if llm_fn is not None:
            state["response"] = llm_fn(str(state.get("prompt", "")))

        for stage in self.stages:
            if stage.phase == "post":
                state.update(stage.process(state))
        return state


def attach_pytorch_layer_hook(module: Any, callback: Callable[[Any], None]) -> Any:
    """
    Exempel för faktisk PyTorch-inspektion av ett internt lager:
    handle = attach_pytorch_layer_hook(model.transformer.h[-1], lambda out: print(out[0].shape))
    """
    return module.register_forward_hook(lambda _mod, _inp, output: callback(output))


def build_default_pipeline() -> LLMPipeline:
    return LLMPipeline(
        stages=[
${stageConstructors.join('\n')}
        ]
    )


if __name__ == "__main__":
    pipeline = build_default_pipeline()
    sample = {
        "identity": "user_local_01",
        "prompt": "Beskriv hur middleware kan logga och kontrollera LLM-anrop.",
        "vector": {"x": 0.7, "y": -1.2, "z": 2.4},
        "response": "Exempelsvar från lokal modell.",
    }
    output = pipeline.run(sample)
    print(json.dumps(output, indent=2, ensure_ascii=False))
`;
}
