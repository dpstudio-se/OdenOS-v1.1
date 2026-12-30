import React from 'react';
import {
  bitsOf24,
  decodeGolay,
  encodeGolay,
  GOLAY_CONSTANTS,
} from '../../engine/modules/golayModule';
import {
  CURRENT_LAWS,
  UpiMirrorState,
} from '../../engine/modules/upiMirrorComparator';

interface VrAsiCoMirrorPanelProps {
  infoWord12: number;
  receivedWord24: number;
  upiMirror: UpiMirrorState;
  onFlipBit: (bitIndex: number) => void;
  onInjectErrors: (count: number) => void;
  onResetWord: () => void;
}

export const VrAsiCoMirrorPanel: React.FC<VrAsiCoMirrorPanelProps> = ({
  infoWord12,
  receivedWord24,
  upiMirror,
  onFlipBit,
  onInjectErrors,
  onResetWord,
}) => {
  const cleanCodeword = encodeGolay(infoWord12);
  const decoded = decodeGolay(receivedWord24);
  const bits = bitsOf24(receivedWord24);
  const cleanBits = bitsOf24(cleanCodeword);

  return (
    <section
      id="vrasico-spegel"
      className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
    >
      {/* Left 4 cols: Golay G24 = [24, 12, 8] Interactive Error-Correction Bench */}
      <div className="lg:col-span-4 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
              Golay G24 = [24, 12, 8] Felrättning
            </h2>
            <span
              className={`text-xs font-mono font-semibold ${
                decoded.distance === 0
                  ? 'text-emerald-400'
                  : decoded.correctable
                    ? 'text-cyan-300'
                    : 'text-rose-400'
              }`}
            >
              {decoded.distance === 0
                ? '● d = 0 Intakt'
                : decoded.correctable
                  ? `◆ d = ${decoded.distance} Rättad`
                  : `✖ d = ${decoded.distance} > t=3`}
            </span>
          </div>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            dpstudio-se/VR-ASI-CO · 12-bit tillstånd → 24-bit kodord (759 oktader)
          </p>

          {/* 24-bit Interactive Grid */}
          <div className="mt-3 p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded">
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 mb-2">
              <span>Info: 0x{infoWord12.toString(16).toUpperCase().padStart(3, '0')}</span>
              <span>Klicka på en bit för att invertera</span>
            </div>
            <div className="grid grid-cols-8 gap-1">
              {bits.map((bit, idx) => {
                const isFlipped = bit !== cleanBits[idx];
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onFlipBit(idx)}
                    title={`Bit ${idx} (${isFlipped ? 'fel injicerat' : 'nominell'})`}
                    className={`py-1 text-[11px] font-mono rounded border transition-colors cursor-pointer ${
                      isFlipped
                        ? 'bg-amber-500/20 border-amber-500/60 text-amber-200 font-semibold'
                        : 'bg-[#111620] border-[#1E2636] text-slate-300 hover:border-cyan-500/50'
                    }`}
                  >
                    {bit}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs font-mono">
            <div className="p-2 bg-[#0B0E14] border border-[#1E2636] rounded">
              <div className="text-[10px] text-slate-400">DETEKTERADE FEL</div>
              <div className="text-slate-100 mt-0.5 truncate">
                {decoded.errors.length === 0 ? 'Inga' : `Bit [${decoded.errors.join(', ')}]`}
              </div>
            </div>
            <div className="p-2 bg-[#0B0E14] border border-[#1E2636] rounded">
              <div className="text-[10px] text-slate-400">RÄTTAT KODORD</div>
              <div className="text-cyan-300 mt-0.5">
                0x{decoded.codeword.toString(16).toUpperCase().padStart(6, '0')}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-1.5 pt-2 border-t border-[#1E2636]">
          <button
            type="button"
            onClick={() => onInjectErrors(1)}
            className="px-2 py-1.5 text-[11px] font-mono bg-[#0B0E14] text-slate-200 border border-[#1E2636] rounded hover:border-cyan-500/50 cursor-pointer"
          >
            +1 bit
          </button>
          <button
            type="button"
            onClick={() => onInjectErrors(GOLAY_CONSTANTS.t)}
            className="px-2 py-1.5 text-[11px] font-mono bg-[#0B0E14] text-amber-200 border border-[#1E2636] rounded hover:border-amber-500/50 cursor-pointer"
          >
            +3 bit
          </button>
          <button
            type="button"
            onClick={() => onInjectErrors(4)}
            className="px-2 py-1.5 text-[11px] font-mono bg-[#0B0E14] text-rose-200 border border-[#1E2636] rounded hover:border-rose-500/50 cursor-pointer"
          >
            +4 bit
          </button>
          <button
            type="button"
            onClick={onResetWord}
            className="px-2 py-1.5 text-[11px] font-mono bg-cyan-500/15 text-cyan-200 border border-cyan-500/40 rounded hover:bg-cyan-500/25 cursor-pointer"
          >
            Läk
          </button>
        </div>
      </div>

      {/* Middle 4 cols: UPI Mirror Comparator & Epistemic Audit */}
      <div className="lg:col-span-4 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
              UPI Spegelkomparator & Epistemik
            </h2>
            <span
              className={`text-[11px] font-mono font-semibold ${
                upiMirror.dnaStatus === 'SYNCED_MAIN'
                  ? 'text-emerald-400'
                  : upiMirror.dnaStatus === 'QUARANTINED'
                    ? 'text-rose-400'
                    : 'text-amber-300'
              }`}
            >
              {upiMirror.dnaStatus === 'SYNCED_MAIN'
                ? '● DNA main synkad'
                : upiMirror.dnaStatus === 'QUARANTINED'
                  ? '✖ Shadow karantän'
                  : '▲ RNA granskas'}
            </span>
          </div>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            Skrivskyddad komparator · Skiljer EST / DER / HYP / SYM / STOP
          </p>

          <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-mono">
            <div className="p-2 bg-[#0B0E14] border border-[#1E2636] rounded">
              <div className="text-[10px] text-slate-400">n8-index (f / 8 Hz)</div>
              <div className="text-slate-100 font-semibold mt-0.5">
                {upiMirror.n8Index.toFixed(4)}
              </div>
            </div>
            <div className="p-2 bg-[#0B0E14] border border-[#1E2636] rounded">
              <div className="text-[10px] text-slate-400">Schwarzschild R_s</div>
              <div className="text-slate-100 font-semibold mt-0.5">
                {upiMirror.schwarzschildRadiusM.toExponential(2)} m
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-1.5 flex-1">
          {upiMirror.epistemicChecks.map((chk) => {
            const badgeColor =
              chk.status === 'EST' || chk.status === 'DER'
                ? 'text-emerald-400'
                : chk.status === 'STOP'
                  ? 'text-rose-400'
                  : chk.status === 'HYP'
                    ? 'text-cyan-300'
                    : 'text-amber-300';
            return (
              <div
                key={chk.id}
                className="p-2 bg-[#0B0E14] border border-[#1E2636] rounded text-[11px]"
              >
                <div className="flex items-center justify-between font-mono">
                  <span className="text-slate-200 font-medium">{chk.label}</span>
                  <span className={`font-semibold ${badgeColor}`}>{chk.status}</span>
                </div>
                <div className="text-slate-400 mt-0.5">{chk.detail}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right 4 cols: TF1766->2026 Shield & Operative Rules */}
      <div className="lg:col-span-4 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
              TF1766→2026 Shield (Operativ Lag)
            </h2>
            <span
              className={`text-xs font-mono font-semibold ${
                upiMirror.shieldStatus === 'PASS'
                  ? 'text-emerald-400'
                  : upiMirror.shieldStatus === 'STOP'
                    ? 'text-rose-400'
                    : 'text-amber-300'
              }`}
            >
              {upiMirror.shieldStatus}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
            {upiMirror.shieldReason}
          </p>
        </div>

        <div className="border border-[#1E2636] rounded bg-[#0B0E14] overflow-hidden flex-1">
          <table className="w-full text-left border-collapse text-[11px] font-mono">
            <thead className="bg-[#0F141D] text-slate-400 border-b border-[#1E2636]">
              <tr>
                <th className="py-1.5 px-2.5 font-medium">Författning</th>
                <th className="py-1.5 px-2.5 font-medium">Område</th>
                <th className="py-1.5 px-2.5 font-medium text-right">Lager</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2636]">
              {CURRENT_LAWS.map((rule) => (
                <tr key={rule.id} className="text-slate-200">
                  <td className="py-1.5 px-2.5 text-cyan-300 whitespace-nowrap">
                    {rule.instrument} {rule.provision}
                  </td>
                  <td className="py-1.5 px-2.5 font-sans text-slate-300">{rule.topic}</td>
                  <td className="py-1.5 px-2.5 text-right text-emerald-400">{rule.layer}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded text-[11px] font-mono text-slate-400">
          TF1766 (1766) = HIST proveniens · Rättslig slutsats: NOT_DETERMINED (modellflagga ≠ dom).
        </div>
      </div>
    </section>
  );
};
