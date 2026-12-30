import React, { useState } from 'react';
import { Atom, Lock } from 'lucide-react';
import { computeCoreSyncQuantities } from '../../engine/modules/constants';

interface CoreSyncConstantsPanelProps {
  carrierFreqHz: number;
  meanFreqHz: number;
  onSetCarrierFreq: (freqHz: number) => void;
}

type InspectSource = 'live' | 'nominal8' | 'omega7834' | 'orchor1024';

function formatSci(value: number, digits = 4): string {
  if (!Number.isFinite(value) || value === 0) return '0';
  const exp = Math.floor(Math.log10(Math.abs(value)));
  const mantissa = value / Math.pow(10, exp);
  const supMap: Record<string, string> = {
    '-': '⁻',
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹',
  };
  const supExp = String(exp)
    .split('')
    .map((ch) => supMap[ch] ?? ch)
    .join('');
  return `${mantissa.toFixed(digits)} × 10${supExp}`;
}

export const CoreSyncConstantsPanel: React.FC<CoreSyncConstantsPanelProps> = ({
  carrierFreqHz,
  meanFreqHz,
  onSetCarrierFreq,
}) => {
  const [source, setSource] = useState<InspectSource>('live');

  const activeFreq =
    source === 'nominal8'
      ? 8.0
      : source === 'omega7834'
        ? 7.834
        : source === 'orchor1024'
          ? 1024.0
          : carrierFreqHz;

  const nominal = computeCoreSyncQuantities(8.0);
  const current = computeCoreSyncQuantities(activeFreq);
  const isAtNominal8 = Math.abs(carrierFreqHz - 8.0) < 0.005;

  const rows: Array<{
    quantity: string;
    symbol: string;
    relation: string;
    nominalSi: string;
    liveSi: string;
    highlight?: boolean;
  }> = [
    {
      quantity: 'Planck constant',
      symbol: 'h',
      relation: 'Exact SI definition',
      nominalSi: '6.62607015 × 10⁻³⁴ J·s',
      liveSi: '6.62607015 × 10⁻³⁴ J·s',
    },
    {
      quantity: 'Speed of light squared',
      symbol: 'c²',
      relation: 'c = 299 792 458 m/s',
      nominalSi: `${formatSci(nominal.cSquared, 8)} m²/s²`,
      liveSi: `${formatSci(current.cSquared, 8)} m²/s²`,
    },
    {
      quantity: 'Frequency',
      symbol: 'f',
      relation: 'Sync carrier',
      nominalSi: '8 Hz',
      liveSi: `${current.frequencyHz.toFixed(3)} Hz`,
      highlight: true,
    },
    {
      quantity: 'Period',
      symbol: 'T',
      relation: '1 / f',
      nominalSi: '0.125 s (125 ms)',
      liveSi: `${current.periodSec.toFixed(current.periodSec < 0.01 ? 6 : 4)} s (${current.periodMs.toFixed(current.periodMs < 10 ? 3 : 1)} ms)`,
    },
    {
      quantity: 'Angular frequency',
      symbol: 'ω',
      relation: '2πf',
      nominalSi: `16π ≈ ${nominal.angularFreqRadPerSec.toFixed(4)} rad/s`,
      liveSi: `${current.piMultiple.toFixed(current.piMultiple % 1 === 0 ? 0 : 2)}π ≈ ${current.angularFreqRadPerSec.toFixed(4)} rad/s`,
    },
    {
      quantity: 'Quantum energy',
      symbol: 'E',
      relation: 'hf',
      nominalSi: `≈ ${formatSci(nominal.quantumEnergyJ, 4)} J`,
      liveSi: `≈ ${formatSci(current.quantumEnergyJ, 4)} J`,
    },
    {
      quantity: 'Mass-equivalent ratio',
      symbol: 'm_eq',
      relation: 'hf / c²',
      nominalSi: `≈ ${formatSci(nominal.massEquivalentKg, 4)} kg`,
      liveSi: `≈ ${formatSci(current.massEquivalentKg, 4)} kg`,
      highlight: true,
    },
    {
      quantity: 'Vacuum wavelength',
      symbol: 'λ',
      relation: 'c / f',
      nominalSi: `≈ ${formatSci(nominal.vacuumWavelengthM, 4)} m (≈ ${Math.round(nominal.vacuumWavelengthKm).toLocaleString('en-US')} km)`,
      liveSi: `≈ ${formatSci(current.vacuumWavelengthM, 4)} m (≈ ${Math.round(current.vacuumWavelengthKm).toLocaleString('en-US')} km)`,
    },
  ];

  return (
    <section
      id="core-sync-constants"
      className="bg-[#111620] border border-[#1E2636] rounded-md p-4 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1E2636]">
        <div className="flex items-center gap-2.5">
          <Atom className="w-4 h-4 text-cyan-400 shrink-0" />
          <div>
            <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
              Core Constants &amp; Sync Quantities (SI)
            </h2>
            <p className="text-xs font-mono text-slate-400 mt-0.5 tabular-nums">
              Exakta SI-definitioner kopplade till bärvåg f₀ = {carrierFreqHz.toFixed(2)} Hz ·
              Medelfrekvens f̄ = {meanFreqHz.toFixed(2)} Hz
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center gap-1 p-0.5 bg-[#0B0E14] border border-[#1E2636] rounded text-[11px] font-mono"
            role="group"
            aria-label="Referensfrekvens"
          >
            <button
              type="button"
              onClick={() => setSource('live')}
              className={`px-2 py-1 rounded transition-colors whitespace-nowrap cursor-pointer ${
                source === 'live'
                  ? 'bg-[#1B2434] text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Live f₀ ({carrierFreqHz.toFixed(1)} Hz)
            </button>
            <button
              type="button"
              onClick={() => setSource('nominal8')}
              className={`px-2 py-1 rounded transition-colors whitespace-nowrap cursor-pointer ${
                source === 'nominal8'
                  ? 'bg-[#1B2434] text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              8 Hz Sync
            </button>
            <button
              type="button"
              onClick={() => setSource('omega7834')}
              className={`px-2 py-1 rounded transition-colors whitespace-nowrap cursor-pointer ${
                source === 'omega7834'
                  ? 'bg-[#1B2434] text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              7.834 Hz Ω
            </button>
            <button
              type="button"
              onClick={() => setSource('orchor1024')}
              className={`px-2 py-1 rounded transition-colors whitespace-nowrap cursor-pointer ${
                source === 'orchor1024'
                  ? 'bg-[#1B2434] text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              1024 Hz
            </button>
          </div>

          {!isAtNominal8 && (
            <button
              type="button"
              onClick={() => {
                onSetCarrierFreq(8.0);
                setSource('live');
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono text-emerald-300 bg-emerald-500/12 border border-emerald-500/40 rounded hover:bg-emerald-500/20 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Lock className="w-3 h-3" />
              <span>Lås f₀ = 8 Hz</span>
            </button>
          )}
        </div>
      </div>

      {/* Exact SI Reference & Live Comparison Table */}
      <div className="border border-[#1E2636] rounded bg-[#0B0E14] overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
          <thead className="bg-[#0F141D] text-slate-400 border-b border-[#1E2636] text-[11px]">
            <tr>
              <th className="py-2 px-3 font-medium">Quantity</th>
              <th className="py-2 px-3 font-medium">Relation</th>
              <th className="py-2 px-3 font-medium">Nominal SI (8 Hz)</th>
              <th className="py-2 px-3 font-medium text-right">
                Active Value ({activeFreq.toFixed(activeFreq % 1 === 0 ? 0 : 3)} Hz)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1E2636]">
            {rows.map((row) => (
              <tr key={row.symbol} className="hover:bg-[#111620]/70 transition-colors">
                <td className="py-2 px-3 whitespace-nowrap">
                  <span className="font-sans text-slate-100 font-medium">{row.quantity}</span>{' '}
                  <span className="text-cyan-300">({row.symbol})</span>
                </td>
                <td className="py-2 px-3 text-slate-300 whitespace-nowrap">{row.relation}</td>
                <td className="py-2 px-3 text-slate-400 whitespace-nowrap">{row.nominalSi}</td>
                <td
                  className={`py-2 px-3 text-right whitespace-nowrap font-semibold ${
                    row.highlight ? 'text-cyan-300' : 'text-slate-100'
                  }`}
                >
                  {row.liveSi}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};
