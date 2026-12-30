import React, { useState } from 'react';
import { InvariantMetrics, PipelineStageId } from '../types/omega7834';
import { DerivedPhysicsState, SI_CONSTANTS } from '../engine/physicsDerivations';

export interface OptimizationPoint {
  timeSec: number;
  organizationIndex: number; // [0, 1]
  causalEntropyNorm: number; // [0, 1]
  enstrophyNorm: number; // [0, 1]
  stage: PipelineStageId;
}

interface OptimizationStatusModuleProps {
  physics: DerivedPhysicsState;
  metrics: InvariantMetrics;
  stage: PipelineStageId;
  carrierFreqHz: number;
  optimizationHistory: OptimizationPoint[];
  completedCycles: number;
}

export const OptimizationStatusModule: React.FC<OptimizationStatusModuleProps> = ({
  physics,
  metrics,
  stage,
  carrierFreqHz,
  optimizationHistory,
  completedCycles,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const w = 620;
  const h = 180;
  const padL = 38;
  const padR = 14;
  const padT = 14;
  const padB = 24;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;

  const makePath = (getter: (p: OptimizationPoint) => number) => {
    if (optimizationHistory.length < 2) return '';
    return optimizationHistory
      .map((pt, i) => {
        const x = padL + (i / Math.max(1, optimizationHistory.length - 1)) * innerW;
        const y = padT + (1 - Math.max(0, Math.min(1, getter(pt)))) * innerH;
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const orgPath = makePath((p) => p.organizationIndex);
  const entPath = makePath((p) => p.causalEntropyNorm);
  const enstPath = makePath((p) => p.enstrophyNorm);

  const orgAreaPath =
    optimizationHistory.length >= 2
      ? `${orgPath} L ${(padL + innerW).toFixed(1)} ${(padT + innerH).toFixed(1)} L ${padL.toFixed(1)} ${(padT + innerH).toFixed(1)} Z`
      : '';

  const firstOrg = optimizationHistory[0]?.organizationIndex ?? physics.organizationIndex;
  const latestOrg =
    optimizationHistory[optimizationHistory.length - 1]?.organizationIndex ??
    physics.organizationIndex;
  const orgDeltaPct = (latestOrg - firstOrg) * 100;

  const inspected =
    hoverIdx !== null && optimizationHistory[hoverIdx]
      ? optimizationHistory[hoverIdx]
      : optimizationHistory[optimizationHistory.length - 1];

  return (
    <section
      id="fysik-optimering"
      className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
    >
      {/* Left 6 cols: Omega7834 Optimization Trajectory Over Time */}
      <div className="lg:col-span-6 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
                Ω7834 Optimeringsstatus över tid
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Aktiv negentropi-konvergens · {completedCycles} slutförda läkningscykler
              </p>
            </div>
            <div className="text-right font-mono">
              <div className="text-xs text-slate-400">ORGANISATIONSINDEX 𝒪(t)</div>
              <div className="text-lg font-semibold text-emerald-400">
                {(physics.organizationIndex * 100).toFixed(1)}%
                <span className="text-xs text-slate-400 ml-1.5">
                  ({orgDeltaPct >= 0 ? '+' : ''}
                  {orgDeltaPct.toFixed(1)}% Δ)
                </span>
              </div>
            </div>
          </div>

          {/* 3-stat crisp calibration strip */}
          <div className="grid grid-cols-3 gap-3 mb-3 p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded text-xs font-mono">
            <div>
              <div className="text-slate-500">KAUSAL ENTROPI</div>
              <div className="text-slate-100 font-semibold mt-0.5">
                {physics.causalEntropyNats.toFixed(3)}{' '}
                <span className="text-[10px] text-slate-400">k_B</span>
              </div>
            </div>
            <div>
              <div className="text-slate-500">NEGENTROPI</div>
              <div className="text-cyan-300 font-semibold mt-0.5">
                {(physics.negentropyRatio * 100).toFixed(1)}%
              </div>
            </div>
            <div>
              <div className="text-slate-500">BÄRVÅGSLÅS</div>
              <div className="text-slate-100 font-semibold mt-0.5">
                {stage === 'coherent' ? '● Låst' : '◆ Optimerar'}
              </div>
            </div>
          </div>
        </div>

        {/* Optimization Trajectory SVG */}
        <div className="relative flex-1 min-h-[180px]">
          <svg
            viewBox={`0 0 ${w} ${h}`}
            className="w-full h-full overflow-visible select-none"
            onMouseMove={(e) => {
              if (optimizationHistory.length < 2) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const relX = ((e.clientX - rect.left) / rect.width) * w;
              const norm = Math.max(0, Math.min(1, (relX - padL) / innerW));
              setHoverIdx(Math.round(norm * (optimizationHistory.length - 1)));
            }}
            onMouseLeave={() => setHoverIdx(null)}
          >
            <defs>
              <linearGradient id="orgGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
              </linearGradient>
            </defs>

            {[0, 0.25, 0.5, 0.75, 1].map((v) => {
              const y = padT + (1 - v) * innerH;
              return (
                <g key={v}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={padL + innerW}
                    y2={y}
                    stroke="#1E2636"
                    strokeDasharray={v === 0.5 ? '3 3' : undefined}
                  />
                  <text
                    x={padL - 6}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-500 text-[10px] font-mono"
                  >
                    {Math.round(v * 100)}%
                  </text>
                </g>
              );
            })}

            {orgAreaPath && <path d={orgAreaPath} fill="url(#orgGrad)" />}
            {enstPath && (
              <path
                d={enstPath}
                fill="none"
                stroke="#F59E0B"
                strokeWidth="1.25"
                strokeDasharray="3 3"
              />
            )}
            {entPath && <path d={entPath} fill="none" stroke="#F43F5E" strokeWidth="1.5" />}
            {orgPath && <path d={orgPath} fill="none" stroke="#10B981" strokeWidth="2" />}

            {hoverIdx !== null && optimizationHistory[hoverIdx] && (
              <line
                x1={padL + (hoverIdx / Math.max(1, optimizationHistory.length - 1)) * innerW}
                y1={padT}
                x2={padL + (hoverIdx / Math.max(1, optimizationHistory.length - 1)) * innerW}
                y2={padTopOr(padT, innerH)}
                stroke="#94A3B8"
                strokeWidth="1"
                strokeDasharray="2 2"
              />
            )}
          </svg>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1E2636] text-[11px] font-mono text-slate-400">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-emerald-400 inline-block" /> Organisation 𝒪(t)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-rose-400 inline-block" /> Entropi S/S_max
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-amber-400 inline-block" /> Enstrofi ℰ(t)
            </span>
          </div>
          {inspected && (
            <span>
              t={inspected.timeSec.toFixed(1)}s · 𝒪={(inspected.organizationIndex * 100).toFixed(1)}%
            </span>
          )}
        </div>
      </div>

      {/* Right 6 cols: Derived Physics & Conformal Field Calculations */}
      <div className="lg:col-span-6 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
              Härledd Fysik & Konform Metrik
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Beräknad direkt från fältets {carrierFreqHz.toFixed(2)} Hz-dynamik i realtid
            </p>
          </div>
          <span className="text-xs font-mono text-cyan-300">
            h/c² = {SI_CONSTANTS.hOverC2.toExponential(3)} kg·s
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 flex-1">
          {/* Card 1: Planck-Einstein Scaling Bridge */}
          <div className="p-3 bg-[#0B0E14] border border-[#1E2636] rounded flex flex-col justify-between">
            <div>
              <div className="text-[11px] font-mono text-slate-400 uppercase">
                1. Planck–Einstein-brygga
              </div>
              <div className="text-xs font-mono text-cyan-300 mt-1">
                m_eq = h·f̄ / c² · χ = εα(f̄/f₀ − 1)
              </div>
            </div>
            <div className="mt-2.5 space-y-1 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">Medelfrekvens f̄:</span>
                <span className="text-slate-100">{physics.meanFreqHz.toFixed(3)} Hz</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">m_eq(x):</span>
                <span className="text-slate-100">{physics.meanMassEqKg.toExponential(3)} kg</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Skalavvikelse χ:</span>
                <span
                  className={
                    Math.abs(physics.scaleDeviationChi) > 0.05 ? 'text-amber-300' : 'text-emerald-300'
                  }
                >
                  {physics.scaleDeviationChi >= 0 ? '+' : ''}
                  {physics.scaleDeviationChi.toFixed(4)}
                </span>
              </div>
            </div>
          </div>

          {/* Card 2: Conformal Metric & Einstein Tensor */}
          <div className="p-3 bg-[#0B0E14] border border-[#1E2636] rounded flex flex-col justify-between">
            <div>
              <div className="text-[11px] font-mono text-slate-400 uppercase">
                2. Konform metrik g_μν
              </div>
              <div className="text-xs font-mono text-cyan-300 mt-1">
                g_μν = (1+χ)η_μν · √(-g) = (1+χ)²
              </div>
            </div>
            <div className="mt-2.5 space-y-1 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">Konform faktor (1+χ):</span>
                <span className="text-slate-100">{physics.conformalFactor.toFixed(4)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Volymelement √(-g):</span>
                <span className="text-slate-100">{physics.metricDeterminantSqrtNegG.toFixed(4)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Tr(G^(1)_μν) ≈ 3□χ:</span>
                <span className="text-slate-100">{physics.linearizedEinsteinTrace.toFixed(4)}</span>
              </div>
            </div>
          </div>

          {/* Card 3: Topological Invariants Ω & Ω[χ] */}
          <div className="p-3 bg-[#0B0E14] border border-[#1E2636] rounded flex flex-col justify-between">
            <div>
              <div className="text-[11px] font-mono text-slate-400 uppercase">
                3. Topologisk invariant Ω[χ]
              </div>
              <div className="text-xs font-mono text-cyan-300 mt-1">
                Ω = ∮(hf/c²)dt · Ω[χ](t) = exp(…)
              </div>
            </div>
            <div className="mt-2.5 space-y-1 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">Holon Ω / (h/c²):</span>
                <span className="text-slate-100">{physics.holonIntegralOmega.toFixed(4)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Flödesinvariant Ω[χ]:</span>
                <span className="text-slate-100">
                  {physics.flowCurvatureInvariantOmegaChi.toFixed(5)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Täthet |Ψ|²:</span>
                <span className="text-emerald-300">{physics.probabilityDensityPsiSq.toFixed(3)}</span>
              </div>
            </div>
          </div>

          {/* Card 4: 3D Navier-Stokes Enstrophy & BKM Regularity */}
          <div className="p-3 bg-[#0B0E14] border border-[#1E2636] rounded flex flex-col justify-between">
            <div>
              <div className="text-[11px] font-mono text-slate-400 uppercase">
                4. Enstrofi & BKM-regularitet
              </div>
              <div className="text-xs font-mono text-cyan-300 mt-1">
                ℰ = ∫|ω|²dV · ∮‖ω‖_L∞ dt &lt; ∞
              </div>
            </div>
            <div className="mt-2.5 space-y-1 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">Enstrofi ℰ(t):</span>
                <span className={physics.enstrophyE > 0.6 ? 'text-amber-300' : 'text-slate-100'}>
                  {physics.enstrophyE.toFixed(4)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Toppvirvel ‖ω‖_L∞:</span>
                <span className="text-slate-100">{physics.vorticityLInf.toFixed(3)} rad/s</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">BKM-integral:</span>
                <span className="text-emerald-300">{physics.bkmIntegral.toFixed(2)} &lt; ∞</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-3 pt-2 border-t border-[#1E2636] flex items-center justify-between text-[11px] font-mono text-slate-400">
          <span>Baslinjemassa m₀ = {physics.baselineMassKg.toExponential(3)} kg</span>
          <span>
            {metrics.invariantsVerified ? '● Bevarandelagar verifierade' : '▲ Residual aktiv'}
          </span>
        </div>
      </div>
    </section>
  );
};

function padTopOr(padT: number, innerH: number): number {
  return padT + innerH;
}
