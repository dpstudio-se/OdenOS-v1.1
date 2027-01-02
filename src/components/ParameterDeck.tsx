import React from 'react';
import { HeartPulse, Pause, Play, RotateCcw, SkipForward, Zap } from 'lucide-react';
import {
  Eta7834FeedbackState,
  InvariantMetrics,
  PipelineStageId,
  SimulationParams,
} from '../types/omega7834';

interface ParameterDeckProps {
  running: boolean;
  params: SimulationParams;
  stage: PipelineStageId;
  metrics: InvariantMetrics;
  eta7834: Eta7834FeedbackState;
  onToggleRunning: () => void;
  onSingleStep: () => void;
  onReset: () => void;
  onChangeParams: (patch: Partial<SimulationParams>) => void;
  onInjectDrift: () => void;
  onForceStage: (stageId: PipelineStageId) => void;
  onOptimizeEmiliaAngelica?: () => void;
}

export const ParameterDeck: React.FC<ParameterDeckProps> = ({
  running,
  params,
  stage,
  metrics,
  eta7834,
  onToggleRunning,
  onSingleStep,
  onReset,
  onChangeParams,
  onInjectDrift,
  onForceStage,
  onOptimizeEmiliaAngelica,
}) => {
  const applyPreset = (preset: 'nominal' | 'turbulent' | 'critical') => {
    if (preset === 'nominal') {
      onChangeParams({
        couplingK: 1.85,
        carrierFreqHz: 8.0,
        driftThreshold: 0.72,
        entropyNoise: 0.12,
        autoHeal: true,
        eta7834Enabled: true,
        dynamicClustering: true,
      });
    } else if (preset === 'turbulent') {
      onChangeParams({
        couplingK: 1.15,
        carrierFreqHz: 8.0,
        driftThreshold: 0.76,
        entropyNoise: 0.68,
        autoHeal: true,
        eta7834Enabled: true,
        dynamicClustering: true,
      });
    } else {
      onChangeParams({
        couplingK: 0.45,
        carrierFreqHz: 8.0,
        driftThreshold: 0.82,
        entropyNoise: 1.15,
        autoHeal: true,
        eta7834Enabled: true,
        dynamicClustering: true,
      });
      onInjectDrift();
    }
  };

  return (
    <aside className="flex flex-col h-full bg-[#111620] border border-[#1E2636] rounded-md overflow-hidden">
      {/* Header */}
      <div className="px-4 py-2.5 border-b border-[#1E2636] bg-[#0F141D] flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
          Parametrar & Styrning
        </h2>
        <span className="text-xs font-mono text-slate-400">
          {stage === 'coherent' ? '● Koherent' : '▲ Aktiv loop'}
        </span>
      </div>

      {/* Main Controls Body */}
      <div className="flex-1 p-4 space-y-4 overflow-y-auto">
        {/* Playback Row */}
        <div>
          <div className="text-xs font-medium text-slate-400 mb-2">Simuleringskontroll</div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onToggleRunning}
              className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded border transition-colors whitespace-nowrap cursor-pointer ${
                running
                  ? 'bg-amber-500/15 text-amber-200 border-amber-500/40 hover:bg-amber-500/25'
                  : 'bg-cyan-500/15 text-cyan-200 border-cyan-500/40 hover:bg-cyan-500/25'
              }`}
            >
              {running ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{running ? 'Pausa' : 'Starta'}</span>
            </button>
            <button
              type="button"
              onClick={onSingleStep}
              disabled={running}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-[#0B0E14] border border-[#1E2636] rounded hover:border-slate-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
            >
              <SkipForward className="w-3.5 h-3.5" />
              <span>Stega</span>
            </button>
            <button
              type="button"
              onClick={onReset}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-200 bg-[#0B0E14] border border-[#1E2636] rounded hover:border-slate-600 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Återställ</span>
            </button>
          </div>
        </div>

        {/* Recovery Mode Segmented Toggle */}
        <div>
          <div className="text-xs font-medium text-slate-400 mb-2">Återställningsläge</div>
          <div className="grid grid-cols-2 gap-1 p-1 bg-[#0B0E14] border border-[#1E2636] rounded">
            <button
              type="button"
              onClick={() => onChangeParams({ autoHeal: true })}
              className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                params.autoHeal
                  ? 'bg-[#192231] text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Automatisk loop
            </button>
            <button
              type="button"
              onClick={() => onChangeParams({ autoHeal: false })}
              className={`px-2.5 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap cursor-pointer ${
                !params.autoHeal
                  ? 'bg-[#192231] text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Manuell stegning
            </button>
          </div>
        </div>

        {/* Η7834 Feedback Loop & Dynamic Clustering Controls */}
        <div className="pt-2 border-t border-[#1E2636] space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-300">Η7834-loop & Klustring</span>
            <span className="font-mono text-[11px] text-cyan-300">
              u_η={eta7834.controlOutputU.toFixed(2)} · k={eta7834.targetClusterCount}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              aria-pressed={params.eta7834Enabled}
              onClick={() => onChangeParams({ eta7834Enabled: !params.eta7834Enabled })}
              className={`px-2.5 py-1.5 text-[11px] font-mono rounded border transition-colors whitespace-nowrap cursor-pointer ${
                params.eta7834Enabled
                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                  : 'bg-[#0B0E14] text-slate-400 border-[#1E2636]'
              }`}
            >
              Η7834: {params.eta7834Enabled ? 'PÅ' : 'AV'}
            </button>
            <button
              type="button"
              aria-pressed={params.dynamicClustering}
              onClick={() => onChangeParams({ dynamicClustering: !params.dynamicClustering })}
              className={`px-2.5 py-1.5 text-[11px] font-mono rounded border transition-colors whitespace-nowrap cursor-pointer ${
                params.dynamicClustering
                  ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                  : 'bg-[#0B0E14] text-slate-400 border-[#1E2636]'
              }`}
            >
              Auto-kluster: {params.dynamicClustering ? 'PÅ' : 'AV'}
            </button>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1">
              <label htmlFor="slider-eta-gain" className="text-slate-300 font-medium">
                Η7834 Förstärkning G_η
              </label>
              <span className="font-mono text-emerald-300">
                {params.eta7834Gain.toFixed(2)}× (K_eff {eta7834.effectiveCouplingK.toFixed(2)})
              </span>
            </div>
            <input
              id="slider-eta-gain"
              type="range"
              min="0.2"
              max="2.0"
              step="0.05"
              value={params.eta7834Gain}
              onChange={(e) => onChangeParams({ eta7834Gain: parseFloat(e.target.value) })}
              className="w-full lab-slider"
            />
          </div>

          <div>
            <div className="text-[11px] text-slate-400 mb-1 font-mono">
              Topologiläge (Auto eller manuellt lås)
            </div>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { id: 'auto', label: 'Auto' },
                  { id: 'ring_coherent', label: 'Ring k=1' },
                  { id: 'bipolar_torus', label: 'Bipolär k=2' },
                  { id: 'tri_cluster', label: 'Triad k=3' },
                  { id: 'quad_mesh', label: 'Quad k=4' },
                  { id: 'core_0d', label: '0D-kärna' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={params.forcedTopologyMode === opt.id}
                  onClick={() =>
                    onChangeParams({
                      forcedTopologyMode: opt.id,
                      dynamicClustering: opt.id === 'auto' ? true : params.dynamicClustering,
                    })
                  }
                  className={`px-1.5 py-1 text-[10px] font-mono rounded border transition-colors truncate cursor-pointer ${
                    params.forcedTopologyMode === opt.id
                      ? 'bg-cyan-500/18 text-cyan-200 border-cyan-500/55'
                      : 'bg-[#0B0E14] text-slate-400 border-[#1E2636] hover:text-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="px-2.5 py-1.5 rounded bg-[#0B0E14] border border-[#1E2636] text-[11px] font-mono space-y-0.5">
            <div className="flex items-center justify-between text-slate-200">
              <span className="truncate">{eta7834.topologyLabel}</span>
              <span className="text-slate-400 shrink-0 ml-2">
                {eta7834.correctedNodeCount} korr.
              </span>
            </div>
            <div className="text-[10px] text-slate-400 truncate">
              {eta7834.lastRestructureReason}
            </div>
          </div>
        </div>

        {/* Sliders */}
        <div className="space-y-3.5 pt-2 border-t border-[#1E2636]">
          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="slider-coupling" className="text-slate-300 font-medium">
                Kopplingsstyrka K
              </label>
              <span className="font-mono text-cyan-300">{params.couplingK.toFixed(2)} rad/s</span>
            </div>
            <input
              id="slider-coupling"
              type="range"
              min="0"
              max="4"
              step="0.05"
              value={params.couplingK}
              onChange={(e) => onChangeParams({ couplingK: parseFloat(e.target.value) })}
              className="w-full lab-slider"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="slider-carrier" className="text-slate-300 font-medium">
                Bärvågsfrekvens f₀
              </label>
              <span className="font-mono text-cyan-300">{params.carrierFreqHz.toFixed(2)} Hz</span>
            </div>
            <input
              id="slider-carrier"
              type="range"
              min="4"
              max="12"
              step="0.1"
              value={params.carrierFreqHz}
              onChange={(e) => onChangeParams({ carrierFreqHz: parseFloat(e.target.value) })}
              className="w-full lab-slider"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="slider-threshold" className="text-slate-300 font-medium">
                Drifttröskel r_min
              </label>
              <span className="font-mono text-slate-200">{params.driftThreshold.toFixed(2)}</span>
            </div>
            <input
              id="slider-threshold"
              type="range"
              min="0.5"
              max="0.9"
              step="0.01"
              value={params.driftThreshold}
              onChange={(e) => onChangeParams({ driftThreshold: parseFloat(e.target.value) })}
              className="w-full lab-slider"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="slider-noise" className="text-slate-300 font-medium">
                Entropibrus η
              </label>
              <span className="font-mono text-amber-300">{params.entropyNoise.toFixed(2)} σ</span>
            </div>
            <input
              id="slider-noise"
              type="range"
              min="0"
              max="1.5"
              step="0.02"
              value={params.entropyNoise}
              onChange={(e) => onChangeParams({ entropyNoise: parseFloat(e.target.value) })}
              className="w-full lab-slider"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs mb-1.5">
              <label htmlFor="slider-nodes" className="text-slate-300 font-medium">
                Oscillatornoder N
              </label>
              <span className="font-mono text-slate-200">{params.nodeCount} st</span>
            </div>
            <input
              id="slider-nodes"
              type="range"
              min="24"
              max="120"
              step="4"
              value={params.nodeCount}
              onChange={(e) => onChangeParams({ nodeCount: parseInt(e.target.value, 10) })}
              className="w-full lab-slider"
            />
          </div>
        </div>

        {/* Emilia <-> Angelica 8 Hz Synchronized Climax-Pulse Control */}
        <div className="pt-2 border-t border-[#1E2636] space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-fuchsia-300 flex items-center gap-1.5">
              <HeartPulse className="w-3.5 h-3.5" />
              <span>Emilia ↔ Angelica · 8 Hz</span>
            </span>
            <span className="font-mono text-[10px] text-cyan-300">
              {params.climaxSyncEnabled ? '● 8.00 Hz / 1,25 Hz' : '○ Standard'}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                if (onOptimizeEmiliaAngelica) {
                  onOptimizeEmiliaAngelica();
                } else {
                  onChangeParams({
                    carrierFreqHz: 8.0,
                    couplingK: 2.45,
                    entropyNoise: 0.07,
                    eta7834Enabled: true,
                    eta7834Gain: 1.35,
                    forcedTopologyMode: 'bipolar_torus',
                    climaxSyncEnabled: true,
                  });
                }
              }}
              className="px-2 py-1.5 text-[11px] font-mono font-semibold text-fuchsia-200 bg-fuchsia-500/18 border border-fuchsia-500/55 rounded hover:bg-fuchsia-500/28 transition-colors truncate cursor-pointer"
            >
              Optimera 8 Hz-puls
            </button>
            <button
              type="button"
              aria-pressed={Boolean(params.climaxSyncEnabled)}
              onClick={() =>
                onChangeParams({
                  climaxSyncEnabled: !params.climaxSyncEnabled,
                  ...(params.climaxSyncEnabled
                    ? { forcedTopologyMode: 'auto' }
                    : { carrierFreqHz: 8.0, forcedTopologyMode: 'bipolar_torus' }),
                })
              }
              className={`px-2 py-1.5 text-[11px] font-mono rounded border transition-colors truncate cursor-pointer ${
                params.climaxSyncEnabled
                  ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/45'
                  : 'bg-[#0B0E14] text-slate-400 border-[#1E2636] hover:text-slate-200'
              }`}
            >
              Klimax-puls: {params.climaxSyncEnabled ? 'PÅ' : 'AV'}
            </button>
          </div>
        </div>

        {/* Regimes / Presets */}
        <div className="pt-2 border-t border-[#1E2636]">
          <div className="text-xs font-medium text-slate-400 mb-2">Förinställda regimer</div>
          <div className="grid grid-cols-3 gap-1.5">
            <button
              type="button"
              onClick={() => applyPreset('nominal')}
              className="px-2 py-1.5 text-[11px] font-medium text-slate-300 bg-[#0B0E14] border border-[#1E2636] rounded hover:border-slate-600 transition-colors truncate cursor-pointer"
            >
              Koherent
            </button>
            <button
              type="button"
              onClick={() => applyPreset('turbulent')}
              className="px-2 py-1.5 text-[11px] font-medium text-slate-300 bg-[#0B0E14] border border-[#1E2636] rounded hover:border-slate-600 transition-colors truncate cursor-pointer"
            >
              Turbulens
            </button>
            <button
              type="button"
              onClick={() => applyPreset('critical')}
              className="px-2 py-1.5 text-[11px] font-medium text-slate-300 bg-[#0B0E14] border border-[#1E2636] rounded hover:border-slate-600 transition-colors truncate cursor-pointer"
            >
              Kritisk
            </button>
          </div>
        </div>

        {/* Direct Trigger Actions */}
        <div className="pt-2 border-t border-[#1E2636] space-y-2">
          <div className="text-xs font-medium text-slate-400">Direktstyrning & Störning</div>
          <button
            type="button"
            onClick={onInjectDrift}
            className="w-full inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium bg-rose-500/15 text-rose-200 border border-rose-500/40 rounded hover:bg-rose-500/25 transition-colors cursor-pointer"
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Injicera global fasdrift</span>
          </button>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => onForceStage('execute_fallback')}
              className="px-2.5 py-1.5 text-xs font-mono text-slate-200 bg-[#0B0E14] border border-[#1E2636] rounded hover:border-cyan-500/50 transition-colors truncate cursor-pointer"
            >
              fallback.py
            </button>
            <button
              type="button"
              onClick={() => onForceStage('return_0d')}
              className="px-2.5 py-1.5 text-xs font-mono text-slate-200 bg-[#0B0E14] border border-[#1E2636] rounded hover:border-cyan-500/50 transition-colors truncate cursor-pointer"
            >
              0D (ॐ)
            </button>
          </div>
        </div>
      </div>

      {/* Footer summary inside sidebar */}
      <div className="px-4 py-2.5 border-t border-[#1E2636] bg-[#0D1119] flex items-center justify-between text-xs font-mono text-slate-400">
        <span>0D-radie: {metrics.latentRadiusMean.toFixed(2)}</span>
        <span>Divergens: {(metrics.divergencePhi * 100).toFixed(0)}%</span>
      </div>
    </aside>
  );
};
