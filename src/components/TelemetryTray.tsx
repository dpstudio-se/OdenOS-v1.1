import React, { useState } from 'react';
import { DerivedPhysicsState } from '../engine/physicsDerivations';
import {
  InvariantMetrics,
  OscillatorNode,
  SimulationEvent,
  TelemetrySample,
  TransparencyRecord,
} from '../types/omega7834';
import { EntropyStreamChart } from './modules/EntropyStreamChart';
import { SimulationEventLog } from './modules/SimulationEventLog';

interface TelemetryTrayProps {
  history: TelemetrySample[];
  nodes: OscillatorNode[];
  metrics: InvariantMetrics;
  physics: DerivedPhysicsState;
  carrierFreqHz: number;
  records: TransparencyRecord[];
  simEvents: SimulationEvent[];
  onClearSimEvents: () => void;
}

export const TelemetryTray: React.FC<TelemetryTrayProps> = ({
  history,
  nodes,
  metrics,
  physics,
  carrierFreqHz,
  records,
  simEvents,
  onClearSimEvents,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const chartWidth = 640;
  const chartHeight = 156;
  const padLeft = 36;
  const padRight = 14;
  const padTop = 14;
  const padBottom = 24;
  const innerW = chartWidth - padLeft - padRight;
  const innerH = chartHeight - padTop - padBottom;

  const buildPath = (accessor: (s: TelemetrySample) => number) => {
    if (history.length < 2) return '';
    return history
      .map((s, idx) => {
        const x = padLeft + (idx / Math.max(1, history.length - 1)) * innerW;
        const y = padTop + (1 - Math.max(0, Math.min(1, accessor(s)))) * innerH;
        return `${idx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  };

  const rPath = buildPath((s) => s.r);
  const divPath = buildPath((s) => s.divergence);
  const carrierPath = buildPath((s) => s.carrierWave);

  const inspectedSample =
    hoverIdx !== null && history[hoverIdx] ? history[hoverIdx] : history[history.length - 1];

  // Polar Kuramoto Ring coordinates
  const ringCx = 76;
  const ringCy = 76;
  const ringR = 54;
  const orderVecX = ringCx + Math.cos(metrics.meanPhasePsi) * metrics.orderParameterR * ringR;
  const orderVecY = ringCy + Math.sin(metrics.meanPhasePsi) * metrics.orderParameterR * ringR;

  return (
    <section id="telemetri" className="space-y-4">
      {/* Row 1: Dual-Trace Oscilloscope + D3 Entropy Stream */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-6 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">
                Tidsserie & Bärvågsoscilloskop
              </h3>
              <p className="text-xs font-mono text-slate-400">
                Koherens r(t) · Divergens ΔΦ(t) · Bärvåg {carrierFreqHz.toFixed(2)} Hz
              </p>
            </div>
            {inspectedSample && (
              <div className="flex items-center gap-3 text-xs font-mono text-slate-300">
                <span className="text-cyan-300">r={inspectedSample.r.toFixed(3)}</span>
                <span className="text-amber-300">ΔΦ={inspectedSample.divergence.toFixed(3)}</span>
                <span className="text-slate-400">t={inspectedSample.timeSec.toFixed(1)}s</span>
              </div>
            )}
          </div>

          <div className="relative flex-1 min-h-[156px]">
            <svg
              viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              className="w-full h-full overflow-visible select-none"
              onMouseMove={(e) => {
                if (history.length < 2) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const relX = ((e.clientX - rect.left) / rect.width) * chartWidth;
                const norm = Math.max(0, Math.min(1, (relX - padLeft) / innerW));
                setHoverIdx(Math.round(norm * (history.length - 1)));
              }}
              onMouseLeave={() => setHoverIdx(null)}
            >
              {[0, 0.5, 1].map((v) => {
                const y = padTop + (1 - v) * innerH;
                return (
                  <g key={v}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={padLeft + innerW}
                      y2={y}
                      stroke="#1E2636"
                      strokeDasharray={v === 0.5 ? '3 3' : undefined}
                    />
                    <text
                      x={padLeft - 6}
                      y={y + 3}
                      textAnchor="end"
                      className="fill-slate-500 text-[10px] font-mono"
                    >
                      {v.toFixed(1)}
                    </text>
                  </g>
                );
              })}

              {carrierPath && (
                <path
                  d={carrierPath}
                  fill="none"
                  stroke="#334155"
                  strokeWidth="1.25"
                  strokeDasharray="4 3"
                />
              )}

              {divPath && (
                <path d={divPath} fill="none" stroke="#F59E0B" strokeWidth="1.5" />
              )}

              {rPath && <path d={rPath} fill="none" stroke="#06B6D4" strokeWidth="2" />}

              {hoverIdx !== null && history[hoverIdx] && (
                <line
                  x1={padLeft + (hoverIdx / Math.max(1, history.length - 1)) * innerW}
                  y1={padTop}
                  x2={padLeft + (hoverIdx / Math.max(1, history.length - 1)) * innerW}
                  y2={padTop + innerH}
                  stroke="#94A3B8"
                  strokeWidth="1"
                  strokeDasharray="2 2"
                />
              )}
            </svg>
          </div>

          <div className="flex items-center gap-4 pt-2 border-t border-[#1E2636] text-[11px] font-mono text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-cyan-400 inline-block" /> Koherens r(t)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-amber-400 inline-block" /> Divergens ΔΦ(t)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-slate-500 inline-block" /> Bärvåg f₀
            </span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <EntropyStreamChart
            history={history}
            currentEntropyNats={physics.causalEntropyNats}
            maxEntropyNats={physics.maxEntropyNats}
            carrierFreqHz={carrierFreqHz}
            meanFreqHz={physics.meanFreqHz}
          />
        </div>
      </div>

      {/* Row 2: Polar Kuramoto Ring, Simulation Event Log & TF1766 Transparency Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        <div className="lg:col-span-3 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Fasvektor & Invarianter</h3>
            <p className="text-xs font-mono text-slate-400">
              Kuramoto r·e^(iψ) · k = h/c²
            </p>
          </div>

          <div className="flex items-center justify-center my-2">
            <svg width="152" height="152" viewBox="0 0 152 152" aria-label="Kuramoto fasring">
              <circle cx={ringCx} cy={ringCy} r={ringR} fill="none" stroke="#1E2636" strokeWidth="1.5" />
              <circle
                cx={ringCx}
                cy={ringCy}
                r={ringR * 0.5}
                fill="none"
                stroke="#1E2636"
                strokeDasharray="3 3"
              />
              <line x1={ringCx - ringR} y1={ringCy} x2={ringCx + ringR} y2={ringCy} stroke="#1E2636" />
              <line x1={ringCx} y1={ringCy - ringR} x2={ringCx} y2={ringCy + ringR} stroke="#1E2636" />

              {nodes.map((node) => {
                const nx = ringCx + Math.cos(node.theta) * ringR;
                const ny = ringCy + Math.sin(node.theta) * ringR;
                return (
                  <circle
                    key={node.id}
                    cx={nx}
                    cy={ny}
                    r={2.2}
                    fill={node.driftEnergy > 0.28 ? '#F59E0B' : '#06B6D4'}
                    opacity={0.85}
                  />
                );
              })}

              <line
                x1={ringCx}
                y1={ringCy}
                x2={orderVecX}
                y2={orderVecY}
                stroke="#10B981"
                strokeWidth="2"
              />
              <circle cx={orderVecX} cy={orderVecY} r="3.5" fill="#10B981" />
            </svg>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#1E2636] text-xs font-mono">
            <div>
              <div className="text-slate-500">INVARIANT |Δk|</div>
              <div className="text-slate-100 font-semibold">
                {metrics.invariantResidualK.toFixed(4)}
              </div>
            </div>
            <div>
              <div className="text-slate-500">FASFEL f₀</div>
              <div className="text-slate-100 font-semibold">
                {(metrics.carrierLockError * 100).toFixed(1)}%
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5">
          <SimulationEventLog events={simEvents} onClearEvents={onClearSimEvents} />
        </div>

        <div
          id="tf1766-register"
          className="lg:col-span-4 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col"
        >
          <div className="flex items-center justify-between mb-2">
            <div>
              <h3 className="text-sm font-semibold text-slate-100">TF1766-register</h3>
              <p className="text-xs font-mono text-slate-400">
                Verifierad transparenslogg
              </p>
            </div>
            <span className="text-xs font-mono text-slate-400">
              {records.length} cykler
            </span>
          </div>

          <div className="flex-1 overflow-y-auto max-h-[180px] border border-[#1E2636] rounded bg-[#0B0E14]">
            {records.length === 0 ? (
              <div className="p-4 text-xs text-slate-500 text-center">
                Inga återställningscykler loggade ännu. Injicera drift för att observera TF1766-verifiering.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-[11px] font-mono">
                <thead className="sticky top-0 bg-[#0F141D] text-slate-400 border-b border-[#1E2636]">
                  <tr>
                    <th className="py-1.5 px-2.5 font-medium">#</th>
                    <th className="py-1.5 px-2.5 font-medium">Tid</th>
                    <th className="py-1.5 px-2.5 font-medium">r_min → r</th>
                    <th className="py-1.5 px-2.5 font-medium">|Δk|</th>
                    <th className="py-1.5 px-2.5 font-medium">Bärvåg</th>
                    <th className="py-1.5 px-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2636]">
                  {records.map((rec) => (
                    <tr key={rec.cycleId} className="text-slate-300">
                      <td className="py-1.5 px-2.5 text-slate-400">{rec.cycleId}</td>
                      <td className="py-1.5 px-2.5 text-slate-400">{rec.timestamp}</td>
                      <td className="py-1.5 px-2.5">
                        {rec.minCoherenceR.toFixed(2)} → {rec.restoredCoherenceR.toFixed(2)}
                      </td>
                      <td className="py-1.5 px-2.5">{rec.invariantResidualK.toFixed(3)}</td>
                      <td className="py-1.5 px-2.5">{rec.carrierFreqHz.toFixed(2)} Hz</td>
                      <td className="py-1.5 px-2.5 text-emerald-400">{rec.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
