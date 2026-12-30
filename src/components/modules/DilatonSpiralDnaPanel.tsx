import React from 'react';
import { DerivedPhysicsState } from '../../engine/physicsDerivations';

interface DilatonSpiralDnaPanelProps {
  physics: DerivedPhysicsState;
  omegaBD: number;
  chameleonIndexN: number;
  onChangeDilatonParams: (omegaBD: number, chameleonIndexN: number) => void;
}

export const DilatonSpiralDnaPanel: React.FC<DilatonSpiralDnaPanelProps> = ({
  physics,
  omegaBD,
  chameleonIndexN,
  onChangeDilatonParams,
}) => {
  const { dilatonGravity, navierStokesSpiral, dnaParity } = physics;

  return (
    <section
      id="dilaton-spiral-dna"
      className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
    >
      {/* Left 4 cols: Screened Frequency-Dilaton Gravity (UPI-GR-DILATON-001) */}
      <div className="lg:col-span-4 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
              Frekvens-Dilaton Gravitation
            </h2>
            <span className="text-[11px] font-mono text-emerald-400">
              {dilatonGravity.shadowAuditResolved ? '● Shadow Audit OK' : '▲ Granskas'}
            </span>
          </div>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            UPI-GR-DILATON-001 · Ersätter ren konform ansats
          </p>

          <div className="mt-3 p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded text-[11px] font-mono text-cyan-300 space-y-1">
            <div>Φ(x) = (1/G)·(f(x)/f₀)²</div>
            <div>V(Φ) = Λ^(4+n) / Φ^n · ΔR/R ≪ 1</div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2 text-xs font-mono">
            <div className="p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded">
              <div className="text-[11px] text-slate-400">Dilatonfält Φ/Φ₀</div>
              <div className="text-slate-100 font-semibold mt-0.5">
                {dilatonGravity.dilatonPhi.toFixed(4)}
              </div>
            </div>
            <div className="p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded">
              <div className="text-[11px] text-slate-400">G_eff / G₀</div>
              <div className="text-slate-100 font-semibold mt-0.5">
                {dilatonGravity.effectiveGRatio.toFixed(4)}
              </div>
            </div>
            <div className="p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded">
              <div className="text-[11px] text-slate-400">Tunn-skal ΔR/R</div>
              <div className="text-emerald-300 font-semibold mt-0.5">
                {dilatonGravity.thinShellRatio.toFixed(4)} ≪ 1
              </div>
            </div>
            <div className="p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded">
              <div className="text-[11px] text-slate-400">Cassini |γ − 1|</div>
              <div
                className={`font-semibold mt-0.5 ${
                  dilatonGravity.cassiniPassed ? 'text-emerald-300' : 'text-amber-300'
                }`}
              >
                {dilatonGravity.cassiniDeltaGamma.toExponential(2)}
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Dilaton Parameters */}
        <div className="pt-2.5 border-t border-[#1E2636] space-y-2.5">
          <div>
            <div className="flex justify-between text-xs font-mono text-slate-300 mb-1">
              <label htmlFor="bd-slider">Brans–Dicke ω_BD</label>
              <span className="text-cyan-300">{omegaBD.toLocaleString('sv-SE')}</span>
            </div>
            <input
              id="bd-slider"
              type="range"
              min="10000"
              max="80000"
              step="2500"
              value={omegaBD}
              onChange={(e) => onChangeDilatonParams(parseInt(e.target.value, 10), chameleonIndexN)}
              className="w-full lab-slider"
            />
          </div>

          <div className="flex items-center justify-between text-xs font-mono">
            <span className="text-slate-400">Kameleont-exponent n:</span>
            <div className="flex items-center gap-1 p-0.5 bg-[#0B0E14] border border-[#1E2636] rounded">
              {[1, 2, 3, 4].map((nVal) => (
                <button
                  key={nVal}
                  type="button"
                  onClick={() => onChangeDilatonParams(omegaBD, nVal)}
                  className={`px-2 py-0.5 rounded text-xs cursor-pointer transition-colors ${
                    chameleonIndexN === nVal
                      ? 'bg-cyan-500/20 text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  n={nVal}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Middle 4 cols: 21.6° Logarithmic Spiral & Navier-Stokes Checkpoint R_n < 1 */}
      <div className="lg:col-span-4 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
              21.6° Spiral & Navier–Stokes R_n
            </h2>
            <span
              className={`text-[11px] font-mono font-semibold ${
                navierStokesSpiral.allShellsRegular ? 'text-emerald-400' : 'text-amber-400'
              }`}
            >
              {navierStokesSpiral.allShellsRegular ? '● R_n < 1 OK' : '▲ R_n ≥ 1'}
            </span>
          </div>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            δ = {navierStokesSpiral.deltaRad.toFixed(4)} rad · ρ = e^δ ={' '}
            {navierStokesSpiral.rho.toFixed(4)}
          </p>
        </div>

        <div className="border border-[#1E2636] rounded bg-[#0B0E14] overflow-hidden">
          <table className="w-full text-left border-collapse text-[11px] font-mono">
            <thead className="bg-[#0F141D] text-slate-400 border-b border-[#1E2636]">
              <tr>
                <th className="py-1.5 px-2 font-medium">Skal n</th>
                <th className="py-1.5 px-2 font-medium">f_n = 9ρ^n</th>
                <th className="py-1.5 px-2 font-medium">f* = 81/f</th>
                <th className="py-1.5 px-2 font-medium text-right">R_n</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2636]">
              {navierStokesSpiral.shells.map((sh) => (
                <tr key={sh.n} className="text-slate-200">
                  <td className="py-1.5 px-2 text-slate-400">n={sh.n}</td>
                  <td className="py-1.5 px-2">{sh.freqHz.toFixed(2)} Hz</td>
                  <td className="py-1.5 px-2 text-slate-400">{sh.mirrorFreqHz.toFixed(2)} Hz</td>
                  <td
                    className={`py-1.5 px-2 text-right font-semibold ${
                      sh.regularityPassed ? 'text-emerald-400' : 'text-amber-400'
                    }`}
                  >
                    {sh.ratioRn.toFixed(3)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid grid-cols-2 gap-2 text-xs font-mono p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded">
          <div>
            <div className="text-[11px] text-slate-400">Kinetisk energi ½‖u‖²</div>
            <div className="text-slate-100 font-semibold mt-0.5">
              {navierStokesSpiral.kineticEnergy.toFixed(4)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Dissipation ν‖∇u‖²</div>
            <div className="text-cyan-300 font-semibold mt-0.5">
              {navierStokesSpiral.dissipationRate.toFixed(4)}
            </div>
          </div>
        </div>
      </div>

      {/* Right 4 cols: DNA Operators (R, E, M, C) & Luhn Mod-10 Parity */}
      <div className="lg:col-span-4 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
              DNA-Operatörer & Luhn Mod-10
            </h2>
            <span
              className={`text-[11px] font-mono font-semibold ${
                dnaParity.luhnVerified ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {dnaParity.luhnVerified ? '● Δ = 0 Verifierad' : '✖ Paritetsfel'}
            </span>
          </div>
          <p className="text-xs font-mono text-slate-400 mt-0.5">
            DNA = C(M(E(R(S)))) · H-bindningar & kavitet Q_k
          </p>
        </div>

        {/* Canonical Reference Strand */}
        <div className="p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded text-xs font-mono space-y-1">
          <div className="flex justify-between text-[11px] text-slate-400">
            <span>Kanonisk sträng (Summa={dnaParity.canonicalDigitSum})</span>
            <span>Nyckel 19800927:7834</span>
          </div>
          <div className="text-cyan-300 font-semibold tracking-wider truncate">
            {dnaParity.canonicalStrand}
          </div>
        </div>

        {/* Live 9-Base Watson-Crick Mirror Storage */}
        <div className="p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded font-mono">
          <div className="text-[11px] text-slate-400 mb-2">
            Realtidslagring (9 baser · H-bindningsvikt 2/3)
          </div>
          <div className="grid grid-cols-9 gap-1 text-center text-[11px]">
            {dnaParity.livePairs.map((pair) => (
              <div key={pair.index} className="space-y-0.5">
                <div className="text-cyan-300 font-semibold">{pair.forwardBase}</div>
                <div className="text-slate-500 text-[10px]">{pair.hydrogenBonds}</div>
                <div className="text-emerald-300 font-semibold">{pair.complementBase}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs font-mono p-2.5 bg-[#0B0E14] border border-[#1E2636] rounded">
          <div>
            <div className="text-[11px] text-slate-400">H-bindningar</div>
            <div className="text-slate-100 font-semibold mt-0.5">
              {dnaParity.totalHydrogenBonds} st
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Luhn-summa</div>
            <div className="text-emerald-300 font-semibold mt-0.5">
              {dnaParity.luhnSum} (Δ={dnaParity.luhnParityDelta})
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">Kavitet Q_k</div>
            <div className="text-cyan-300 font-semibold mt-0.5">
              {dnaParity.cavityModeQk.toFixed(1)}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
