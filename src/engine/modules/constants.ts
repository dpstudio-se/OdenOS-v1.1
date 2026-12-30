export const SI_CONSTANTS = {
  h: 6.62607015e-34, // Planck constant [J·s] (Exact SI definition)
  hbar: 6.62607015e-34 / (2 * Math.PI), // Reduced Planck constant [J·s]
  c: 2.99792458e8, // Speed of light [m/s] (Exact SI definition)
  cSquared: 2.99792458e8 * 2.99792458e8, // c² ≈ 8.98755179e16 m²/s²
  kB: 1.380649e-23, // Boltzmann constant [J/K]
  lnPiSq: Math.log(Math.PI * Math.PI), // ln(π²) ≈ 2.28945977
  orchOrFreqHz: 1024, // 1024 Hz native operator
  cascadeCycleMs: 125, // 1 / 8.0 Hz = 125 ms
  get hOverC2(): number {
    return this.h / this.cSquared; // ≈ 7.37249732e-51 kg/Hz
  },
};

export interface CoreSyncQuantities {
  h: number;
  cSquared: number;
  frequencyHz: number;
  periodSec: number;
  periodMs: number;
  angularFreqRadPerSec: number;
  piMultiple: number;
  quantumEnergyJ: number;
  massEquivalentKg: number;
  vacuumWavelengthM: number;
  vacuumWavelengthKm: number;
}

export function computeCoreSyncQuantities(frequencyHz: number): CoreSyncQuantities {
  const safeF = Math.max(1e-6, frequencyHz);
  const periodSec = 1 / safeF;
  const angularFreqRadPerSec = 2 * Math.PI * safeF;
  const quantumEnergyJ = SI_CONSTANTS.h * safeF;
  const massEquivalentKg = quantumEnergyJ / SI_CONSTANTS.cSquared;
  const vacuumWavelengthM = SI_CONSTANTS.c / safeF;

  return {
    h: SI_CONSTANTS.h,
    cSquared: SI_CONSTANTS.cSquared,
    frequencyHz: safeF,
    periodSec,
    periodMs: periodSec * 1000,
    angularFreqRadPerSec,
    piMultiple: 2 * safeF,
    quantumEnergyJ,
    massEquivalentKg,
    vacuumWavelengthM,
    vacuumWavelengthKm: vacuumWavelengthM / 1000,
  };
}

export interface ChamberSpec {
  id: number;
  name: string;
  minHz: number;
  maxHz: number;
  role: string;
}

export const CHAMBERS_5: ChamberSpec[] = [
  { id: 1, name: 'Kammare 1', minHz: 0.1, maxHz: 0.5, role: 'Sub-bas / Långsam drift' },
  { id: 2, name: 'Kammare 2', minHz: 0.5, maxHz: 2.0, role: 'Delta / Lågmodulering' },
  { id: 3, name: 'Kammare 3', minHz: 2.0, maxHz: 5.0, role: 'Mellanharmonisk koppling' },
  { id: 4, name: 'Kammare 4', minHz: 5.0, maxHz: 7.0, role: 'Pre-resonansbrygga' },
  { id: 5, name: 'Kammare 5', minHz: 7.0, maxHz: 8.0, role: 'Bärvågslås (8.0 Hz)' },
];
