import React from 'react';
import { DerivedPhysicsState, SI_CONSTANTS } from '../../engine/physicsDerivations';
import { evaluateSocCurve } from '../../engine/modules/orchOrEvolutionModule';

interface ChambersAndOrchOrPanelProps {
  physics: DerivedPhysicsState;
}

export const ChambersAndOrchOrPanel: React.FC<ChambersAndOrchOrPanelProps> = ({ physics }) => {
  const { chambers, totalEnergyDensityJPerM3, dominantChamberId, orchOrEvolution } = physics;

  // Build S_soc(Φ) curve path
  const socW = 360;
  const socH = 132;
  const padL = 32;
  const padR = 14;
  const padT = 12;
  const padB = 22;
  const innerW = socW - padL - padR;
  const innerH = socH - padT - padB;

  const curvePts: string[] = [];
  const steps = 40;
  for (let i = 0; i <= steps; i++) {
    const phi = i / steps;
    const s = evaluateSocCurve(phi);
    const x = padL + phi * innerW;
    const y = padT + (1 - s) * innerH;
    curvePts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  const curvePath = curvePts.join(' ');

  const dotX = padL + orchOrEvolution.localEntropyDensityPhi * innerW;
  const dotY = padT + (1 - orchOrEvolution.criticalitySsoc) * innerH;

  return (
    <section
      id="kamrar-orchor"
      className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
    >
      {/* Left 4 cols: De 5 Kamrarna */}
      <div className="lg:col-span-4 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
                De 5 Kamrarna (0.1–8.0 Hz)
              </h2>
              <p className="text-xs font-mono text-slate-400 mt-0.5">
                u(x) = N·h·f(x) / V · Dominans: Kammare {dominantChamberId}
              </p>
            </div>
          </div>

          <div className="space-y-2.5">
            {chambers.map((c) => {
              const isDominant = c.id === dominantChamberId;
              return (
                <div
                  key={c.id}
                  className="p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded space-y-1.5"
                >
                  <div className="flex items-center justify-between text-xs font-mono">
                    <span className={isDominant ? 'text-cyan-300 font-semibold' : 'text-slate-200'}>
                      {c.name} ({c.rangeLabel})
                    </span>
                    <span className="text-slate-300">
                      {c.nodeCount} st · {(c.normalizedFill * 100).toFixed(0)}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#1E2636] rounded overflow-hidden">
                    <div
                      className={`h-full transition-all duration-150 ${
                        c.id === 5 ? 'bg-emerald-400' : isDominant ? 'bg-cyan-400' : 'bg-amber-400'
                      }`}
                      style={{ width: `${Math.max(2, c.normalizedFill * 100)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span className="truncate">{c.role}</span>
                    <span className="shrink-0 ml-2">
                      u={c.energyDensityJPerM3.toExponential(2)} J/m³
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-3 pt-2 border-t border-[#1E2636] flex items-center justify-between text-[11px] font-mono text-slate-400">
          <span>Total energitäthet Σu(x)</span>
          <span className="text-slate-200">{totalEnergyDensityJPerM3.toExponential(3)} J/m³</span>
        </div>
      </div>

      {/* Middle 4 cols: 1024 Hz Orch-OR & Universal Evolution Equation + Steg A-E */}
      <div className="lg:col-span-4 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
            1024 Hz Orch-OR & Universell Evolution
          </h2>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            Klockpuls 8.0 Hz (125 ms kaskadcykel) · Steg A–E
          </p>
        </div>

        {/* Exact Derived Equations Grid */}
        <div className="grid grid-cols-2 gap-2.5 text-xs font-mono">
          <div className="p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded">
            <div className="text-[11px] text-slate-400">E_G = h·1024 / 2π</div>
            <div className="text-slate-100 font-semibold mt-1">
              {orchOrEvolution.orchOrEnergyEG.toExponential(3)} J
            </div>
          </div>
          <div className="p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded">
            <div className="text-[11px] text-slate-400">τ = ħ / E_G = 1/1024 s</div>
            <div className="text-cyan-300 font-semibold mt-1">
              {(orchOrEvolution.orchOrTauSec * 1000).toFixed(4)} ms
            </div>
          </div>
          <div className="p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded">
            <div className="text-[11px] text-slate-400">Verkan S = ∫ ℒ dt</div>
            <div className="text-slate-100 font-semibold mt-1">
              {orchOrEvolution.actionIntegralS.toFixed(3)} J·s
            </div>
          </div>
          <div className="p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded">
            <div className="text-[11px] text-slate-400">dℒ/dt = ln(π²)·ℒ·(1/2π)·Σ</div>
            <div className="text-emerald-300 font-semibold mt-1">
              +{orchOrEvolution.evolutionRateDLdt.toFixed(4)} /s
            </div>
          </div>
        </div>

        {/* Steg A-E Operational Cascade */}
        <div className="space-y-1.5">
          <div className="text-[11px] font-mono text-slate-400 uppercase">
            Kaskadcykel ({SI_CONSTANTS.cascadeCycleMs} ms)
          </div>
          {orchOrEvolution.cascadeSteps.map((step) => (
            <div
              key={step.code}
              className={`flex items-center justify-between px-2.5 py-1.5 rounded border text-xs font-mono ${
                step.active
                  ? 'bg-cyan-500/12 border-cyan-500/50 text-cyan-200'
                  : 'bg-[#0B0E14] border-[#1E2636] text-slate-400'
              }`}
            >
              <span className="truncate">
                {step.active ? '◆ ' : '○ '}
                {step.title}
              </span>
              <span className="shrink-0 ml-2 text-slate-200">{step.valueLabel}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Right 4 cols: S_soc(Φ) Self-Organized Criticality & Zero-Impedance Curve */}
      <div className="lg:col-span-4 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
                Kriticiteskurva S_soc(Φ)
              </h2>
              <p className="text-xs font-mono text-slate-400 mt-0.5">
                Lokal entropidensitet Φ vs. systemkoherens
              </p>
            </div>
            <span
              className={`text-xs font-mono font-semibold ${
                orchOrEvolution.zeroImpedanceActive ? 'text-emerald-400' : 'text-amber-300'
              }`}
            >
              {orchOrEvolution.zeroImpedanceActive ? '● T → 0 (Zero-Impedance)' : '▲ Aktiv Φ-drift'}
            </span>
          </div>
        </div>

        <div className="my-3 bg-[#0B0E14] border border-[#1E2636] rounded p-2">
          <svg viewBox={`0 0 ${socW} ${socH}`} className="w-full h-auto select-none">
            {[0, 0.5, 1].map((v) => {
              const y = padT + (1 - v) * innerH;
              return (
                <g key={v}>
                  <line x1={padL} y1={y} x2={padL + innerW} y2={y} stroke="#1E2636" />
                  <text
                    x={padL - 5}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-500 text-[9px] font-mono"
                  >
                    {v.toFixed(1)}
                  </text>
                </g>
              );
            })}

            {/* Zero-Impedance Transparency Zone */}
            <rect
              x={padL}
              y={padT}
              width={innerW * 0.16}
              height={innerH}
              fill="rgba(16, 185, 129, 0.08)"
            />

            {/* Phase Transition Threshold Marker Φ = 0.85 */}
            <line
              x1={padL + 0.85 * innerW}
              y1={padT}
              x2={padL + 0.85 * innerW}
              y2={padT + innerH}
              stroke="#F59E0B"
              strokeDasharray="3 3"
              strokeWidth="1"
            />

            {/* S_soc Curve */}
            <path d={curvePath} fill="none" stroke="#F43F5E" strokeWidth="2" />

            {/* Live Operating Point */}
            <circle cx={dotX} cy={dotY} r="4.5" fill="#06B6D4" stroke="#E2E8F0" strokeWidth="1.5" />

            <text
              x={padL + innerW / 2}
              y={socH - 4}
              textAnchor="middle"
              className="fill-slate-400 text-[9px] font-mono"
            >
              Lokal Entropidensitet (Φ)
            </text>
          </svg>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs font-mono p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded">
          <div>
            <div className="text-slate-500">ENTROPIDENSITET Φ</div>
            <div className="text-slate-100 font-semibold mt-0.5">
              {orchOrEvolution.localEntropyDensityPhi.toFixed(3)}
            </div>
          </div>
          <div>
            <div className="text-slate-500">KRITICITET S_soc</div>
            <div className="text-cyan-300 font-semibold mt-0.5">
              {orchOrEvolution.criticalitySsoc.toFixed(3)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
