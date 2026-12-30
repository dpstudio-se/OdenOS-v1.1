import { OscillatorNode } from '../../types/omega7834';
import { CHAMBERS_5, SI_CONSTANTS } from './constants';

export interface ChamberTelemetry {
  id: number;
  name: string;
  rangeLabel: string;
  role: string;
  nodeCount: number;
  meanFreqHz: number;
  energyDensityJPerM3: number; // u(x) = N·h·f / V
  normalizedFill: number; // [0, 1]
}

/**
 * Decomposes the live oscillator swarm into the 5 spectral chambers (0.1–8.0 Hz)
 * and computes per-chamber energy density u(x) = N·h·f(x) / V.
 */
export function computeFiveChambers(
  nodes: OscillatorNode[],
  carrierFreqHz: number
): {
  chambers: ChamberTelemetry[];
  totalEnergyDensity: number;
  dominantChamberId: number;
} {
  const nTotal = Math.max(1, nodes.length);
  const effectiveVolume = Math.PI * 0.96 * 0.96; // Normalized unit-disk 2D/3D cross-section V

  const buckets = CHAMBERS_5.map((spec) => ({
    spec,
    count: 0,
    freqSum: 0,
  }));

  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    // Map node instantaneous harmonic activity into [0.1, 8.0] Hz spectrum:
    // High coherence & low drift concentrate energy into Chamber 5 (7.0-8.0 Hz carrier lock);
    // Higher drift & phase dispersion spread spectral energy down into Chambers 1-4.
    const lockFactor = Math.max(0, Math.min(1, node.coherence * (1 - node.driftEnergy * 0.65)));
    const spectralPos = lockFactor * (carrierFreqHz * 0.98) + (1 - lockFactor) * (0.25 + (Math.abs(node.omega) * 3.8));
    const clampedHz = Math.max(0.1, Math.min(8.0, spectralPos));

    let bucketIdx = 4;
    if (clampedHz < 0.5) bucketIdx = 0;
    else if (clampedHz < 2.0) bucketIdx = 1;
    else if (clampedHz < 5.0) bucketIdx = 2;
    else if (clampedHz < 7.0) bucketIdx = 3;

    buckets[bucketIdx].count += 1;
    buckets[bucketIdx].freqSum += clampedHz;
  }

  let totalEnergyDensity = 0;
  let dominantChamberId = 5;
  let maxCount = -1;

  const chambers: ChamberTelemetry[] = buckets.map((b) => {
    const meanFreqHz = b.count > 0 ? b.freqSum / b.count : (b.spec.minHz + b.spec.maxHz) / 2;
    const energyDensityJPerM3 = (b.count * SI_CONSTANTS.h * meanFreqHz) / effectiveVolume;
    totalEnergyDensity += energyDensityJPerM3;

    if (b.count > maxCount) {
      maxCount = b.count;
      dominantChamberId = b.spec.id;
    }

    return {
      id: b.spec.id,
      name: b.spec.name,
      rangeLabel: `${b.spec.minHz}–${b.spec.maxHz} Hz`,
      role: b.spec.role,
      nodeCount: b.count,
      meanFreqHz,
      energyDensityJPerM3,
      normalizedFill: b.count / nTotal,
    };
  });

  return {
    chambers,
    totalEnergyDensity,
    dominantChamberId,
  };
}
