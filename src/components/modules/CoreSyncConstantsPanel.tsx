import React, { useMemo, useState } from 'react';
import { Atom, Lock } from 'lucide-react';
import { computeCoreSyncQuantities } from '../../engine/modules/constants';

interface CoreSyncConstantsPanelProps {
  carrierFreqHz: number;
  meanFreqHz: number;
  timeSec: number;
  orderParameterR: number;
  carrierLockError: number;
  meanPhasePsi: number;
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
  timeSec,
  orderParameterR,
  carrierLockError,
  meanPhasePsi,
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

  // Real-time phase lock computation for smooth visual pulse (harmonic sub-envelope of carrier)
  const clampedLockErr = Math.max(0, Math.min(1, carrierLockError));
  const lockQuality = Math.max(
    0,
    Math.min(1, orderParameterR * (1 - clampedLockErr * 0.65))
  );
  const isLocked = lockQuality >= 0.8 && Math.abs(carrierFreqHz - 8.0) <= 0.35;
  const isTracking = !isLocked && lockQuality >= 0.55;

  const accentHex = isLocked ? '#10B981' : isTracking ? '#06B6D4' : '#F59E0B';
  const pulseBoxClass = isLocked
    ? 'carrier-pulse-locked'
    : isTracking
      ? 'carrier-pulse-tracking'
      : 'carrier-pulse-drift';

  // Smooth carrier phase progression (scaled gracefully so 8 Hz breathes fluidly without harsh strobing)
  const visualFreq = activeFreq === 1024 ? 8.0 : activeFreq;
  const carrierPhaseRad = timeSec * visualFreq * 0.65;
  // Sub-harmonic breathing wave + gentle carrier ripple in [0, 1]
  const breathWave = 0.5 + 0.5 * Math.sin(timeSec * Math.PI * (visualFreq / 6.0));
  const microWave = 0.5 + 0.5 * Math.sin(carrierPhaseRad * 2.0);
  const smoothPulse = 0.72 * breathWave + 0.28 * microWave;

  // Concentric phase-lock resonator geometry
  const outerHaloRadius = 19 + smoothPulse * (4 + lockQuality * 5);
  const innerRippleRadius = 11 + ((timeSec * (visualFreq / 8.0) * 0.85) % 1) * 16;
  const innerRippleOpacity =
    (1 - ((timeSec * (visualFreq / 8.0) * 0.85) % 1)) * (0.28 + lockQuality * 0.35);

  const refVecX = 32 + Math.cos(carrierPhaseRad) * 20;
  const refVecY = 32 + Math.sin(carrierPhaseRad) * 20;
  const fieldVecX = 32 + Math.cos(meanPhasePsi) * (12 + orderParameterR * 8);
  const fieldVecY = 32 + Math.sin(meanPhasePsi) * (12 + orderParameterR * 8);

  // Dual-wave real-time phase-lock oscilloscope paths (reference 8 Hz carrier vs live field wave)
  const { refWavePath, fieldWavePath, crestX, crestY } = useMemo(() => {
    const width = 320;
    const midY = 26;
    const ampRef = 15;
    const ampField = 7 + orderParameterR * 8.5;
    const phaseLag = clampedLockErr * Math.PI * 0.85;
    const freqRatio = Math.max(0.65, Math.min(1.4, meanFreqHz / Math.max(0.1, carrierFreqHz)));
    const steps = 64;
    const refPts: string[] = [];
    const fldPts: string[] = [];

    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const x = u * width;
      const thetaRef = u * Math.PI * 4 - carrierPhaseRad * 1.4;
      const yRef = midY + Math.sin(thetaRef) * ampRef;
      const thetaField = u * Math.PI * 4 * freqRatio - carrierPhaseRad * 1.4 + phaseLag;
      const yField = midY + Math.sin(thetaField) * ampField;
      refPts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${yRef.toFixed(1)}`);
      fldPts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${yField.toFixed(1)}`);
    }

    const scanU = ((timeSec * (visualFreq / 8.0) * 0.45) % 1);
    const cx = scanU * width;
    const cy =
      midY +
      Math.sin(scanU * Math.PI * 4 * freqRatio - carrierPhaseRad * 1.4 + phaseLag) *
        ampField;

    return {
      refWavePath: refPts.join(' '),
      fieldWavePath: fldPts.join(' '),
      crestX: cx,
      crestY: cy,
    };
  }, [carrierFreqHz, carrierPhaseRad, clampedLockErr, meanFreqHz, orderParameterR, timeSec, visualFreq]);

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

      {/* Smooth Real-Time 8 Hz Carrier Phase-Lock Pulse Visualizer */}
      <div
        aria-label="Realtids 8 Hz bärvågssynkronisering och faslåsning"
        className={`rounded border bg-[#0B0E14] px-3.5 py-2.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center transition-colors ${pulseBoxClass}`}
      >
        {/* Left: Concentric Phase-Lock Resonator */}
        <div className="md:col-span-4 flex items-center gap-3">
          <svg
            width="64"
            height="64"
            viewBox="0 0 64 64"
            className="shrink-0 overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="carrierLockGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor={accentHex} stopOpacity={0.28 + smoothPulse * 0.24} />
                <stop offset="70%" stopColor={accentHex} stopOpacity={0.07 + smoothPulse * 0.08} />
                <stop offset="100%" stopColor={accentHex} stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Soft breathing radial glow */}
            <circle cx="32" cy="32" r={outerHaloRadius} fill="url(#carrierLockGlow)" />

            {/* Smoothly expanding phase resonance wave */}
            <circle
              cx="32"
              cy="32"
              r={innerRippleRadius}
              fill="none"
              stroke={accentHex}
              strokeWidth="1.2"
              strokeOpacity={innerRippleOpacity}
            />

            {/* Unit circle reference ring */}
            <circle
              cx="32"
              cy="32"
              r="20"
              fill="none"
              stroke="#1E2636"
              strokeWidth="1.25"
            />
            <circle
              cx="32"
              cy="32"
              r="20"
              fill="none"
              stroke={accentHex}
              strokeWidth="1.5"
              strokeOpacity={0.35 + smoothPulse * 0.45}
              strokeDasharray={`${Math.round(lockQuality * 125.6)} 126`}
              transform="rotate(-90 32 32)"
            />

            {/* 8 Hz Reference Carrier Vector (dashed cyan) */}
            <line
              x1="32"
              y1="32"
              x2={refVecX}
              y2={refVecY}
              stroke="#94A3B8"
              strokeWidth="1.25"
              strokeDasharray="2 2"
              strokeOpacity="0.85"
            />
            <circle cx={refVecX} cy={refVecY} r="2.2" fill="#94A3B8" />

            {/* Live Mean Field Phase Vector Ψ̄ */}
            <line
              x1="32"
              y1="32"
              x2={fieldVecX}
              y2={fieldVecY}
              stroke={accentHex}
              strokeWidth="2"
            />
            <circle cx={fieldVecX} cy={fieldVecY} r="3" fill={accentHex} />
            <circle cx="32" cy="32" r="2.5" fill="#E2E8F0" />
          </svg>

          <div className="min-w-0 font-mono">
            <div className="text-[10px] text-slate-400 uppercase tracking-wider">
              8 Hz Faslåsningspuls
            </div>
            <div
              className={`text-xs font-semibold mt-0.5 ${
                isLocked
                  ? 'text-emerald-400'
                  : isTracking
                    ? 'text-cyan-300'
                    : 'text-amber-400'
              }`}
            >
              {isLocked
                ? '● FASLÅST I REALTID'
                : isTracking
                  ? '◆ SYNKRONISERAR FAS'
                  : '▲ FASDRIFT DETEKTERAD'}
            </div>
            <div className="text-[11px] text-slate-400 mt-0.5 tabular-nums truncate">
              T₀ = {current.periodMs.toFixed(1)} ms · ω = {current.angularFreqRadPerSec.toFixed(2)} rad/s
            </div>
          </div>
        </div>

        {/* Center: Live Dual-Wave Carrier vs Field Oscilloscope */}
        <div className="md:col-span-5 bg-[#080B10] border border-[#1E2636] rounded px-2.5 py-1.5">
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-400 mb-0.5">
            <span>Referens {carrierFreqHz.toFixed(2)} Hz (streckad) vs Fält Ψ̄(t)</span>
            <span className="tabular-nums text-slate-300">
              Δφ = {(clampedLockErr * 180).toFixed(1)}°
            </span>
          </div>
          <svg
            viewBox="0 0 320 52"
            className="w-full h-[52px] block overflow-visible"
            aria-hidden="true"
          >
            <line
              x1="0"
              y1="26"
              x2="320"
              y2="26"
              stroke="#1E2636"
              strokeWidth="1"
            />
            {/* Reference carrier sine wave */}
            <path
              d={refWavePath}
              fill="none"
              stroke="#64748B"
              strokeWidth="1.25"
              strokeDasharray="4 3"
              strokeOpacity="0.85"
            />
            {/* Soft outer glow behind live locked field wave */}
            <path
              d={fieldWavePath}
              fill="none"
              stroke={accentHex}
              strokeWidth={3.5 + smoothPulse * 2.5}
              strokeOpacity={0.14 + smoothPulse * 0.16}
              strokeLinecap="round"
            />
            {/* Crisp live phase-locked wave */}
            <path
              d={fieldWavePath}
              fill="none"
              stroke={accentHex}
              strokeWidth="1.75"
              strokeLinecap="round"
            />
            {/* Travelling phase-sync crest pulse */}
            <circle
              cx={crestX}
              cy={crestY}
              r={5 + smoothPulse * 3.5}
              fill={accentHex}
              fillOpacity={0.22 + smoothPulse * 0.18}
            />
            <circle cx={crestX} cy={crestY} r="2.6" fill="#E2E8F0" />
          </svg>
        </div>

        {/* Right: Real-time Lock Precision Readouts */}
        <div className="md:col-span-3 grid grid-cols-2 gap-2 font-mono tabular-nums text-[11px]">
          <div className="bg-[#080B10] border border-[#1E2636] rounded px-2.5 py-1.5">
            <div className="text-[10px] text-slate-500">FASLÅSNING</div>
            <div
              className={`text-sm font-semibold ${
                isLocked
                  ? 'text-emerald-400'
                  : isTracking
                    ? 'text-cyan-300'
                    : 'text-amber-400'
              }`}
            >
              {(lockQuality * 100).toFixed(1)}%
            </div>
          </div>
          <div className="bg-[#080B10] border border-[#1E2636] rounded px-2.5 py-1.5">
            <div className="text-[10px] text-slate-500">KOHERENS r</div>
            <div className="text-sm font-semibold text-slate-100">
              {(orderParameterR * 100).toFixed(1)}%
            </div>
          </div>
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
