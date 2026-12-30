import { OscillatorNode } from '../../types/omega7834';

export interface SpiralShellCheckpoint {
  n: number;
  freqHz: number; // f_n = 9 * ρ^n
  mirrorFreqHz: number; // f* = 81 / f_n
  mirrorInvariantK0Sq: number; // k_n * k_-n / k_0^2
  fluxSum: number; // |Π_n + Π_-n|
  dissipationDenom: number; // ν * Y_n
  ratioRn: number; // R_n = |Π_n + Π_-n| / (ν * Y_n)
  regularityPassed: boolean; // R_n < 1
}

export interface NavierStokesSpiralState {
  deltaRad: number; // 21.6 * π / 180
  rho: number; // exp(δ) ≈ 1.45789
  viscosityNu: number;
  kineticEnergy: number; // 0.5 * ||u||_2^2
  dissipationRate: number; // ν * ||∇u||_2^2
  energyBalanceResidual: number;
  shells: SpiralShellCheckpoint[];
  maxRatioRn: number;
  allShellsRegular: boolean;
}

export function computeNavierStokesSpiral(
  nodes: OscillatorNode[],
  enstrophyE: number,
  divergencePhi: number
): NavierStokesSpiralState {
  const deltaRad = (21.6 * Math.PI) / 180;
  const rho = Math.exp(deltaRad); // ≈ 1.45789137
  const viscosityNu = 0.042;
  const nNodes = Math.max(1, nodes.length);

  let speedSqSum = 0;
  for (let i = 0; i < nodes.length; i++) {
    speedSqSum += nodes[i].vx * nodes[i].vx + nodes[i].vy * nodes[i].vy;
  }
  const kineticEnergy = 0.5 * (speedSqSum / nNodes);
  const dissipationRate = viscosityNu * Math.max(0.01, enstrophyE);
  const energyBalanceResidual = Math.abs(kineticEnergy * 0.15 - dissipationRate);

  // Evaluate 5 spiral shells n = 0..4 (f_n = 9 * ρ^n)
  const shells: SpiralShellCheckpoint[] = [];
  let maxRatioRn = 0;

  for (let n = 0; n < 5; n++) {
    const freqHz = 9.0 * Math.pow(rho, n);
    const mirrorFreqHz = 81.0 / freqHz;
    const mirrorInvariantK0Sq = (freqHz * mirrorFreqHz) / 81.0; // Exact 1.0000 invariant

    // Shell spectral flux |Π_n + Π_-n| driven by divergence & enstrophy cascades, attenuated at higher shells
    const cascadeDecay = Math.pow(0.74, n);
    const fluxSum = (0.012 + divergencePhi * 0.075 + enstrophyE * 0.032) * cascadeDecay;

    // Viscous dissipation bound ν * Y_n
    const yn = (1.15 + n * 0.42) * (1 + (1 - divergencePhi) * 0.35);
    const dissipationDenom = viscosityNu * yn;
    const ratioRn = fluxSum / Math.max(1e-6, dissipationDenom);

    if (ratioRn > maxRatioRn) maxRatioRn = ratioRn;

    shells.push({
      n,
      freqHz,
      mirrorFreqHz,
      mirrorInvariantK0Sq,
      fluxSum,
      dissipationDenom,
      ratioRn,
      regularityPassed: ratioRn < 1.0,
    });
  }

  return {
    deltaRad,
    rho,
    viscosityNu,
    kineticEnergy,
    dissipationRate,
    energyBalanceResidual,
    shells,
    maxRatioRn,
    allShellsRegular: maxRatioRn < 1.0,
  };
}
