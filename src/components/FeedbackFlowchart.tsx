import React, { useState } from 'react';
import { ArrowDown, ArrowRight, Eye, X } from 'lucide-react';
import { PIPELINE_STAGES } from '../engine/omegaEngine';
import { InvariantMetrics, PipelineStageId } from '../types/omega7834';

interface FeedbackFlowchartProps {
  activeStage: PipelineStageId;
  stageElapsed: number;
  autoHeal: boolean;
  metrics: InvariantMetrics;
  onSelectStage: (stageId: PipelineStageId) => void;
  onAdvanceStep: () => void;
}

export const FeedbackFlowchart: React.FC<FeedbackFlowchartProps> = ({
  activeStage,
  stageElapsed,
  autoHeal,
  metrics,
  onSelectStage,
  onAdvanceStep,
}) => {
  const [inspectedStageId, setInspectedStageId] = useState<PipelineStageId>('return_0d');
  const [showBlueprintModal, setShowBlueprintModal] = useState(false);

  const displayStage =
    PIPELINE_STAGES.find((s) => s.id === inspectedStageId) ??
    PIPELINE_STAGES.find((s) => s.id === activeStage) ??
    PIPELINE_STAGES[0];

  return (
    <section
      id="feedback-loop"
      className="flex flex-col h-full bg-[#111620] border border-[#1E2636] rounded-md overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-[#1E2636] bg-[#0F141D]">
        <div>
          <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
            Ω7834 Feedback-loop
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Självläkande tillståndsflöde · {autoHeal ? 'Automatisk' : 'Manuell stegning'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {!autoHeal && (
            <button
              type="button"
              onClick={onAdvanceStep}
              className="px-2.5 py-1 text-xs font-medium bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 rounded hover:bg-cyan-500/25 transition-colors whitespace-nowrap cursor-pointer"
            >
              Nästa steg
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowBlueprintModal(true)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-300 bg-[#0B0E14] border border-[#1E2636] rounded hover:border-slate-600 transition-colors whitespace-nowrap cursor-pointer"
            title="Visa ursprungligt schema"
          >
            <Eye className="w-3.5 h-3.5" />
            <span>Schema</span>
          </button>
        </div>
      </div>

      {/* 7-Stage Vertical + Lateral Flowchart matching the reference architecture */}
      <div className="flex-1 p-4 overflow-y-auto space-y-1.5">
        {PIPELINE_STAGES.map((stage, index) => {
          const isActive = stage.id === activeStage;
          const isInspected = stage.id === inspectedStageId;
          const isAlertStage = stage.id === 'drift_detected' || stage.id === 'execute_fallback';
          const isCoherentStage = stage.id === 'coherent';

          let activeClasses = 'bg-[#0B0E14] border-[#1E2636] text-slate-300 hover:border-slate-600';
          let glyph = '○';
          if (isActive) {
            if (isAlertStage) {
              activeClasses = 'bg-amber-500/10 border-amber-500/60 text-amber-200';
              glyph = '▲';
            } else if (isCoherentStage) {
              activeClasses = 'bg-emerald-500/10 border-emerald-500/60 text-emerald-200';
              glyph = '●';
            } else {
              activeClasses = 'bg-cyan-500/10 border-cyan-400/70 text-cyan-200';
              glyph = '◆';
            }
          } else if (isInspected) {
            activeClasses = 'bg-[#151C28] border-slate-600 text-slate-100';
          }

          return (
            <React.Fragment key={stage.id}>
              <div className="flex items-stretch gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setInspectedStageId(stage.id);
                    if (!autoHeal) {
                      onSelectStage(stage.id);
                    }
                  }}
                  className={`flex-1 text-left px-3 py-2 rounded border transition-colors cursor-pointer ${activeClasses}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-medium truncate">
                      <span className="mr-1.5" aria-hidden="true">
                        {glyph}
                      </span>
                      {stage.primaryLabel}
                    </span>
                    {isActive && (
                      <span className="font-mono text-[11px] opacity-80 shrink-0">
                        {stageElapsed.toFixed(1)}s
                      </span>
                    )}
                  </div>

                  {stage.order >= 3 && (
                    <div className="flex items-center gap-1.5 mt-1 pl-4 text-[11px] font-mono text-slate-400">
                      <ArrowRight className="w-3 h-3 text-slate-500 shrink-0" />
                      <span className="truncate">{stage.targetLabel}</span>
                    </div>
                  )}
                </button>
              </div>

              {index < PIPELINE_STAGES.length - 1 && (
                <div className="flex justify-center py-0.5" aria-hidden="true">
                  <ArrowDown
                    className={`w-3.5 h-3.5 ${
                      isActive ? 'text-cyan-400' : 'text-slate-600'
                    }`}
                  />
                </div>
              )}
            </React.Fragment>
          );
        })}
      </div>

      {/* Stage Operator Inspector */}
      <div className="px-4 py-3 border-t border-[#1E2636] bg-[#0D1119]">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-1">
          <span className="font-medium text-slate-200">{displayStage.subsystem}</span>
          <span className="font-mono">Steg {displayStage.order} / 7</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed mb-2">
          {displayStage.swedishSummary}
        </p>
        <div className="px-2.5 py-1.5 bg-[#080B10] border border-[#1E2636] rounded font-mono text-[11px] text-cyan-300 overflow-x-auto whitespace-nowrap">
          {displayStage.operatorFormula}
        </div>
        <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-slate-400">
          <span>|Δk| residual: {metrics.invariantResidualK.toFixed(4)}</span>
          <span>TF1766-buffert: {(metrics.tf1766BufferLoad * 100).toFixed(1)}%</span>
        </div>
      </div>

      {/* Original Blueprint Reference Modal */}
      {showBlueprintModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Ursprungligt Ω7834-schema"
        >
          <div className="max-w-2xl w-full bg-[#111620] border border-[#1E2636] rounded-md overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#1E2636]">
              <h3 className="text-sm font-semibold text-slate-100">
                Referensarkitektur: Ω7834 Återställningssekvens
              </h3>
              <button
                type="button"
                onClick={() => setShowBlueprintModal(false)}
                className="p-1.5 text-slate-400 hover:text-slate-100 rounded border border-transparent hover:border-[#1E2636] cursor-pointer"
                aria-label="Stäng referensschema"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 bg-[#090C12]">
              <img
                src="/assets/aistudio/HWFKrkAW4AAxhck_8802ac32.png"
                alt="Ursprungligt flödesschema för Ω7834 självorganiserande återställning"
                referrerPolicy="no-referrer"
                className="w-full h-auto rounded border border-[#1E2636]"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
