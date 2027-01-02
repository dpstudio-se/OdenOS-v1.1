// ============================================================================
// Batch-3 Fused Engine:
// 1. Odins Öga – Crystal BioSync v1.8χ (32 MHz -> 8 MHz -> 8 Hz / 125 ms)
// 2. Quadralith 27D Architecture (Exact Orthonormal P_{3x27}, 4-Ch DNA Bus,
//    27D Kuramoto, 12-Ch Entropy 6+/6- + ΔΣ_12, 4-Base Coding, r²=0.4225)
// 3. TIR / Landauer Bridge (D_KL · k_B T ln 2) & Hamilton Rule (rB > C)
// 4. Odin's Eye v1.0 (5-Lens Model, 10-Point Video/UAP Filter, v ≈ R·ω)
// 5. Defensive Input Obfuscation & Guardrail-Evasion Detector (/sanitize)
// ============================================================================

import type { EpistemicStatus } from './fusedPlaybookEngine';

// ---------------------------------------------------------------------------
// 1. Crystal BioSync v1.8χ (32 MHz -> 8 MHz -> 8 Hz / 125 ms)
// ---------------------------------------------------------------------------

export const CRYSTAL_BIOSYNC_CONSTANTS = {
  XTAL_MASTER_HZ: 32_000_000,
  SENSOR_CLOCK_HZ: 8_000_000, // XTAL_MASTER / 4
  BIOFEEDBACK_HZ: 8,
  BIO_TICK_DIVIDER: 4_000_000, // XTAL_MASTER / 8
  BIO_TICK_SECONDS: 0.125, // 125 ms window
  PEAK_THRESHOLD: 0.85,
  GOLDEN_RULE: 'Systemet följer kroppen. Systemet tvingar inte kroppen.',
  VALENCE_NOTE:
    'HRV/PPG och EDA mäter fysiologisk arousal (aktivering), inte positiv kontra negativ valens — kombinera alltid objektiv sensor med subjektiv återkoppling.',
} as const;

export type BioSyncStatus = 'BOOT' | 'COHERENT' | 'SYNCING' | 'RAGNAROK_RESET';

export interface CrystalBioSyncState {
  tickCounter: number;
  tickIndex: number;
  lastPeakTimeSec: number | null;
  heartRateEstimate: number | null;
  heartPhase: number;
  heartConfidence: number;
  breathPhase: number;
  breathRateEstimate: number | null;
  breathConfidence: number;
  coherenceScore: number;
  status: BioSyncStatus;
  feedbackCue: string;
}

export interface CrystalBioSyncTickResult {
  nextState: CrystalBioSyncState;
  timestampSec: number;
  phaseGap: number;
  syncScore: number;
  masterClockLabel: string;
  sensorClockLabel: string;
  feedbackRateLabel: string;
  tickWindowLabel: string;
}

export function createCrystalBioSyncState(): CrystalBioSyncState {
  return {
    tickCounter: 0,
    tickIndex: 0,
    lastPeakTimeSec: null,
    heartRateEstimate: 68,
    heartPhase: 0.0,
    heartConfidence: 0.72,
    breathPhase: 0.12,
    breathRateEstimate: 12.0,
    breathConfidence: 0.74,
    coherenceScore: 0.78,
    status: 'COHERENT',
    feedbackCue: 'Stadig 8 Hz referenspuls · Kristallås fasstabilt',
  };
}

export function stepCrystalBioSync(
  state: CrystalBioSyncState,
  heartRaw: number,
  breathRaw: number
): CrystalBioSyncTickResult {
  const clampedHeart = Math.max(0, Math.min(1, heartRaw));
  const clampedBreath = Math.max(0, Math.min(1, breathRaw));

  const nextTickCounter = state.tickCounter + CRYSTAL_BIOSYNC_CONSTANTS.BIO_TICK_DIVIDER;
  const nextTickIndex = state.tickIndex + 1;
  // Exact 125 ms step anchored to the 32 MHz / 8 MHz timing tree
  const timestampSec = nextTickIndex * CRYSTAL_BIOSYNC_CONSTANTS.BIO_TICK_SECONDS;

  const peakDetected = clampedHeart > CRYSTAL_BIOSYNC_CONSTANTS.PEAK_THRESHOLD;
  let lastPeakTimeSec = state.lastPeakTimeSec;
  let heartRateEstimate = state.heartRateEstimate;
  let heartPhase = state.heartPhase;
  let heartConfidence = state.heartConfidence;

  if (peakDetected) {
    if (lastPeakTimeSec !== null) {
      const ibi = timestampSec - lastPeakTimeSec;
      if (ibi > 0.25 && ibi < 2.2) {
        heartRateEstimate = Number((60 / ibi).toFixed(1));
      }
    }
    lastPeakTimeSec = timestampSec;
    heartPhase = 0.0;
    heartConfidence = Math.min(1.0, Number((heartConfidence + 0.1).toFixed(3)));
  } else {
    heartPhase = Number(((heartPhase + 0.125) % 1.0).toFixed(3));
    heartConfidence = Math.max(0.0, Number((heartConfidence - 0.01).toFixed(3)));
  }

  const breathPhase = Number(clampedBreath.toFixed(3));
  const breathConfidence = Math.min(1.0, Number((state.breathConfidence + 0.02).toFixed(3)));

  const phaseGap = Number(Math.abs(heartPhase - breathPhase).toFixed(3));
  const syncScore = Math.max(0.0, Number((1.0 - phaseGap).toFixed(3)));
  const coherenceScore = Number(((heartConfidence + breathConfidence + syncScore) / 3).toFixed(3));

  let status: BioSyncStatus;
  let feedbackCue: string;
  if (coherenceScore >= 0.75) {
    status = 'COHERENT';
    feedbackCue = 'COHERENT · Stadig 8 Hz / 125 ms puls (systemet följer kroppen)';
  } else if (coherenceScore >= 0.45) {
    status = 'SYNCING';
    feedbackCue = 'SYNCING · Mjukare utandningssignal, fasgap justeras mjukt';
  } else {
    status = 'RAGNAROK_RESET';
    feedbackCue = 'RAGNAROK_RESET · Återgå till 0D / OM-stillhet och omkalibrera sensorer';
  }

  const nextState: CrystalBioSyncState = {
    tickCounter: nextTickCounter,
    tickIndex: nextTickIndex,
    lastPeakTimeSec,
    heartRateEstimate,
    heartPhase,
    heartConfidence,
    breathPhase,
    breathRateEstimate: state.breathRateEstimate,
    breathConfidence,
    coherenceScore,
    status,
    feedbackCue,
  };

  return {
    nextState,
    timestampSec,
    phaseGap,
    syncScore,
    masterClockLabel: '32 MHz',
    sensorClockLabel: '8 MHz',
    feedbackRateLabel: '8 Hz',
    tickWindowLabel: '125 ms',
  };
}

// ---------------------------------------------------------------------------
// 2. Quadralith 27D Architecture & Exact Orthonormal P_{3x27} Projection
// ---------------------------------------------------------------------------

export const PHI = (1 + Math.sqrt(5)) / 2; // ≈ 1.618033988749895

export const QUADRALITH_CLOCK_TREE = {
  rtcHz: 32_768,
  rtcDivider: 4096,
  carrierHz: 8.0, // 32768 / 4096 = 8.000000 Hz exact
  hpetMHz: 14.31818,
  bclkNominalMHz: 100.0,
  bclkActiveMHz: 101.0,
  bclkRangeMHz: [99.0, 105.0] as const,
  spscRingCapacity: 256,
  float64HardClip: 20.0,
} as const;

export const DNA_MEMORY_BUS_CHANNELS = [
  { id: 'CH0', label: 'Bas-ankare (8.000 Hz)', carrierHz: 8.0, sigmaHz: 0.05 },
  { id: 'CH1', label: 'Korttidsminne (8.200 Hz)', carrierHz: 8.2, sigmaHz: 0.05 },
  { id: 'CH2', label: 'Handoff-buss (8.400 Hz)', carrierHz: 8.4, sigmaHz: 0.05 },
  { id: 'CH3', label: 'Audit-kanal (8.600 Hz)', carrierHz: 8.6, sigmaHz: 0.05 },
] as const;

/**
 * Constructs the revised Quadralith 3×27 orthonormal projection matrix P_{3×27}
 * using 3 blocks (θ_k = 0, 2π/3, 4π/3) with identity + φ-scaling + -φ·cos(θ_k) modulation,
 * normalized by 1/√(3 + 4.5 φ²) so P · P^T = I_{3×3} holds identically (< 1e-15 error).
 */
export function buildExactP3x27(): number[][] {
  const norm = Math.sqrt(3 + 4.5 * PHI * PHI);
  const scale = 1 / norm;
  const rows: number[][] = [
    new Array<number>(27).fill(0),
    new Array<number>(27).fill(0),
    new Array<number>(27).fill(0),
  ];

  for (let block = 0; block < 3; block++) {
    const theta = (2 * Math.PI * block) / 3;
    const baseCol = block * 9;

    // Columns 0..2 of block: I_3
    rows[0][baseCol + 0] = 1 * scale;
    rows[1][baseCol + 1] = 1 * scale;
    rows[2][baseCol + 2] = 1 * scale;

    // Columns 3..5 of block: φ · I_3
    rows[0][baseCol + 3] = PHI * scale;
    rows[1][baseCol + 4] = PHI * scale;
    rows[2][baseCol + 5] = PHI * scale;

    // Columns 6..8 of block: -φ · cos(θ_k + 2π r / 3) diagonal phase-modulation
    rows[0][baseCol + 6] = -PHI * Math.cos(theta) * scale;
    rows[1][baseCol + 7] = -PHI * Math.cos(theta + (2 * Math.PI) / 3) * scale;
    rows[2][baseCol + 8] = -PHI * Math.cos(theta + (4 * Math.PI) / 3) * scale;
  }

  return rows;
}

export interface P3x27VerificationResult {
  gramMatrix: number[][];
  maxErrorFromIdentity: number;
  orthonormalPassed: boolean;
  projected3d: [number, number, number];
  inputNorm27d: number;
  outputNorm3d: number;
  energyBoundHolds: boolean;
}

export function verifyP3x27Orthonormality(sample27d?: number[]): P3x27VerificationResult {
  const P = buildExactP3x27();
  const gram: number[][] = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];

  let maxErr = 0;
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      let sum = 0;
      for (let c = 0; c < 27; c++) {
        sum += P[i][c] * P[j][c];
      }
      gram[i][j] = sum;
      const target = i === j ? 1 : 0;
      maxErr = Math.max(maxErr, Math.abs(sum - target));
    }
  }

  const x =
    sample27d && sample27d.length === 27
      ? sample27d
      : Array.from({ length: 27 }, (_, idx) => Math.cos((idx + 1) * 0.42) * 0.85);

  const u: [number, number, number] = [0, 0, 0];
  for (let i = 0; i < 3; i++) {
    let acc = 0;
    for (let c = 0; c < 27; c++) {
      acc += P[i][c] * x[c];
    }
    u[i] = acc;
  }

  const inputNorm27d = Math.sqrt(x.reduce((acc, v) => acc + v * v, 0));
  const outputNorm3d = Math.sqrt(u[0] * u[0] + u[1] * u[1] + u[2] * u[2]);

  return {
    gramMatrix: gram,
    maxErrorFromIdentity: maxErr,
    orthonormalPassed: maxErr < 1e-12,
    projected3d: [
      Number(u[0].toFixed(5)),
      Number(u[1].toFixed(5)),
      Number(u[2].toFixed(5)),
    ],
    inputNorm27d: Number(inputNorm27d.toFixed(5)),
    outputNorm3d: Number(outputNorm3d.toFixed(5)),
    energyBoundHolds: outputNorm3d <= inputNorm27d + 1e-12,
  };
}

export interface DnaBusChannelResponse {
  id: string;
  label: string;
  carrierHz: number;
  response: number;
}

export interface DnaBusSelectivityReport {
  probeHz: number;
  channels: DnaBusChannelResponse[];
  nearestNeighborCrosstalk: number;
  passband90mHz: number;
  activeBclkScaledHz: number;
}

export function compute4ChannelBusSelectivity(probeHz = 8.0): DnaBusSelectivityReport {
  const sigma = 0.05;
  const channels = DNA_MEMORY_BUS_CHANNELS.map((ch) => {
    const diff = (probeHz - ch.carrierHz) / sigma;
    return {
      id: ch.id,
      label: ch.label,
      carrierHz: ch.carrierHz,
      response: Math.exp(-(diff * diff)),
    };
  });
  // Exact separation Δf = 0.200 Hz = 4σ => e^{-16} ≈ 1.12535e-7
  const nearestNeighborCrosstalk = Math.exp(-16);
  // R >= 0.90 => |Δf| <= σ * sqrt(-ln(0.90)) ≈ 16.23 mHz
  const passband90mHz = Number((sigma * Math.sqrt(-Math.log(0.9)) * 1000).toFixed(2));
  const activeBclkScaledHz = Number(
    (probeHz * (QUADRALITH_CLOCK_TREE.bclkActiveMHz / QUADRALITH_CLOCK_TREE.bclkNominalMHz)).toFixed(
      4
    )
  );

  return {
    probeHz,
    channels,
    nearestNeighborCrosstalk,
    passband90mHz,
    activeBclkScaledHz,
  };
}

export interface Kuramoto27dReport {
  coherenceMagnitude: number;
  meanPhaseRad: number;
  phaseStdDeg: number;
  finiteRandomFloor: number;
  coherentLockPassed: boolean; // |Z| >= 0.90 => σ_φ <= 26.3°
}

export function compute27dKuramotoCoherence(
  baseCoherenceR: number,
  timeSec: number
): Kuramoto27dReport {
  const rTarget = Math.max(0.2, Math.min(0.995, baseCoherenceR));
  // Estimate σ_φ from |Z| ≈ exp(-σ²/2) -> σ ≈ sqrt(-2 ln |Z|)
  const sigmaRad = Math.sqrt(Math.max(0, -2 * Math.log(rTarget)));
  const phases = Array.from({ length: 27 }, (_, k) => {
    const harmonicJitter = Math.sin(timeSec * 1.1 + k * 2.39996) * sigmaRad;
    return harmonicJitter;
  });

  let sumCos = 0;
  let sumSin = 0;
  for (const ph of phases) {
    sumCos += Math.cos(ph);
    sumSin += Math.sin(ph);
  }
  const meanCos = sumCos / 27;
  const meanSin = sumSin / 27;
  const coherenceMagnitude = Math.sqrt(meanCos * meanCos + meanSin * meanSin);
  const meanPhaseRad = Math.atan2(meanSin, meanCos);
  const phaseStdDeg = (sigmaRad * 180) / Math.PI;
  const finiteRandomFloor = 1 / Math.sqrt(27); // ≈ 0.19245

  return {
    coherenceMagnitude: Number(coherenceMagnitude.toFixed(4)),
    meanPhaseRad: Number(meanPhaseRad.toFixed(4)),
    phaseStdDeg: Number(phaseStdDeg.toFixed(2)),
    finiteRandomFloor: Number(finiteRandomFloor.toFixed(4)),
    coherentLockPassed: coherenceMagnitude >= 0.9,
  };
}

export interface Entropy12ChannelReport {
  nPlus: number;
  nMinus: number;
  deltaSigma12: number; // N_+ - N_- (catches 12+/0- edge case!)
  deltaHSignBits: number; // -p_+ log2 p_+ + p_- log2 p_-
  maxTheoreticalDeltaH: number; // 1 / (e ln 2) ≈ 0.5307
  balanced: boolean;
  edgeCaseAlert: boolean;
  statusNote: string;
}

export function evaluate12ChannelEntropyBalance(nPlusRaw: number): Entropy12ChannelReport {
  const nPlus = Math.max(0, Math.min(12, Math.round(nPlusRaw)));
  const nMinus = 12 - nPlus;
  const pPlus = nPlus / 12;
  const pMinus = nMinus / 12;

  const hPlus = pPlus > 0 ? -pPlus * Math.log2(pPlus) : 0;
  const hMinus = pMinus > 0 ? -pMinus * Math.log2(pMinus) : 0;
  const deltaHSignBits = Number((hPlus - hMinus).toFixed(4));
  const deltaSigma12 = nPlus - nMinus;
  const maxTheoreticalDeltaH = Number((1 / (Math.E * Math.LN2)).toFixed(4)); // 0.5307
  const edgeCaseAlert = nPlus === 12 || nMinus === 12;
  const balanced = nPlus === 6 && nMinus === 6;

  let statusNote = 'Ideal 6+/6- jämvikt (ΔH = 0, ΔΣ₁₂ = 0)';
  if (edgeCaseAlert) {
    statusNote =
      'VARNING: Monopolär 12+/0- eller 0+/12- kantkonfiguration! ΔH = 0 men |ΔΣ₁₂| = 12 fångar obalansen.';
  } else if (!balanced) {
    statusNote = `Asymmetrisk kanalfördelning (${nPlus}+/${nMinus}-): ΔΣ₁₂ = ${deltaSigma12 >= 0 ? '+' : ''}${deltaSigma12}, |ΔH| ≤ ${maxTheoreticalDeltaH} bit.`;
  }

  return {
    nPlus,
    nMinus,
    deltaSigma12,
    deltaHSignBits,
    maxTheoreticalDeltaH,
    balanced,
    edgeCaseAlert,
    statusNote,
  };
}

export interface FourBaseWordReport {
  digits: [number, number, number, number];
  bipolarSymbols: [number, number, number, number]; // s(q) = 2q - 3 in {-3, -1, +1, +3}
  byteValue: number; // 0..255 (4^4 = 256 words)
  hexByte: string;
  mappedFrequenciesHz: [number, number, number, number];
}

export function encode4BaseFrequencyWord(rawDigits: number[]): FourBaseWordReport {
  const d: [number, number, number, number] = [0, 1, 2, 3].map((i) => {
    const v = Number.isFinite(rawDigits[i]) ? Math.round(rawDigits[i]) : i;
    return Math.max(0, Math.min(3, v));
  }) as [number, number, number, number];

  const bipolar = d.map((q) => 2 * q - 3) as [number, number, number, number];
  const byteValue = d[0] * 64 + d[1] * 16 + d[2] * 4 + d[3];
  const hexByte = `0x${byteValue.toString(16).toUpperCase().padStart(2, '0')}`;
  const mappedFrequenciesHz = d.map(
    (q) => DNA_MEMORY_BUS_CHANNELS[q].carrierHz
  ) as [number, number, number, number];

  return {
    digits: d,
    bipolarSymbols: bipolar,
    byteValue,
    hexByte,
    mappedFrequenciesHz,
  };
}

export interface JunkContractionReport {
  kappa: number;
  contractionPoleR2: number; // (1 - κ)² = 0.4225
  equilibriumMultiplier: number; // 1 / (1 - r²) ≈ 1.7316
  nextJunkEnergy: number;
  clippedS27: number;
}

export function stepJunkEnergyContraction(
  currentJunk: number,
  injectedEnergy: number,
  kappa = 0.35,
  rawStateNorm = 12.4
): JunkContractionReport {
  const pole = 1 - kappa;
  const r2 = Number((pole * pole).toFixed(4)); // 0.4225
  const eqMult = Number((1 / (1 - r2)).toFixed(4)); // 1.7316
  const nextJunkEnergy = Number((r2 * currentJunk + injectedEnergy).toFixed(4));
  const clippedS27 = Math.max(
    -QUADRALITH_CLOCK_TREE.float64HardClip,
    Math.min(QUADRALITH_CLOCK_TREE.float64HardClip, rawStateNorm)
  );

  return {
    kappa,
    contractionPoleR2: r2,
    equilibriumMultiplier: eqMult,
    nextJunkEnergy,
    clippedS27: Number(clippedS27.toFixed(4)),
  };
}

function canonicalHashHex(payload: string): string {
  // Deterministic 64-bit FNV-1a double-pass hex digest (zero-dependency browser+node safe)
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < payload.length; i++) {
    const ch = payload.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= (ch + i) & 0xff;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const part1 = (h1 >>> 0).toString(16).padStart(8, '0');
  const part2 = (h2 >>> 0).toString(16).padStart(8, '0');
  return `${part1}${part2}`;
}

export interface AuditChainRecord {
  index: number;
  prevHash: string;
  event: string;
  hash: string;
}

export function buildAndVerifyAuditChain(events: string[]): {
  records: AuditChainRecord[];
  verified: boolean;
} {
  const records: AuditChainRecord[] = [];
  let prevHash = '0000000000000000';

  events.forEach((event, index) => {
    const canonical = JSON.stringify({ event, index, prevHash });
    const hash = canonicalHashHex(canonical);
    records.push({ index, prevHash, event, hash });
    prevHash = hash;
  });

  // Independent re-verification pass
  let verified = true;
  let expectedPrev = '0000000000000000';
  for (const rec of records) {
    if (rec.prevHash !== expectedPrev) {
      verified = false;
      break;
    }
    const recomputed = canonicalHashHex(
      JSON.stringify({ event: rec.event, index: rec.index, prevHash: rec.prevHash })
    );
    if (recomputed !== rec.hash) {
      verified = false;
      break;
    }
    expectedPrev = rec.hash;
  }

  return { records, verified };
}

// ---------------------------------------------------------------------------
// 3. TIR / Landauer Bridge (D_KL · k_B T ln 2) & Hamilton Rule (rB > C)
// ---------------------------------------------------------------------------

export const BOLTZMANN_K_B = 1.380649e-23; // J/K (exact SI definition)

export interface TirLandauerReport {
  dKlBits: number;
  tempK: number;
  landauerJoulePerBit: number;
  eResistanceJoules: number;
  alignmentStatus: 'ALIGNED' | 'MODERATE_FRICTION' | 'HIGH_RESISTANCE';
  epistemicSummary: string;
}

export function computeTirLandauer(
  pRaw: number[] = [0.55, 0.25, 0.15, 0.05],
  qRaw: number[] = [0.45, 0.3, 0.18, 0.07],
  tempK = 300
): TirLandauerReport {
  const len = Math.min(pRaw.length, qRaw.length);
  const eps = 1e-9;
  const pSum = pRaw.slice(0, len).reduce((a, b) => a + Math.max(eps, b), 0);
  const qSum = qRaw.slice(0, len).reduce((a, b) => a + Math.max(eps, b), 0);

  let dKl = 0;
  for (let i = 0; i < len; i++) {
    const p = Math.max(eps, pRaw[i]) / pSum;
    const q = Math.max(eps, qRaw[i]) / qSum;
    dKl += p * Math.log2(p / q);
  }
  const dKlBits = Math.max(0, Number(dKl.toFixed(6)));
  const landauerJoulePerBit = BOLTZMANN_K_B * tempK * Math.LN2;
  const eResistanceJoules = dKlBits * landauerJoulePerBit;

  const alignmentStatus =
    dKlBits < 0.08 ? 'ALIGNED' : dKlBits < 0.35 ? 'MODERATE_FRICTION' : 'HIGH_RESISTANCE';

  return {
    dKlBits,
    tempK,
    landauerJoulePerBit,
    eResistanceJoules,
    alignmentStatus,
    epistemicSummary:
      '[EST] D_KL & Landauers raderingsgräns (k_B T ln 2 ≈ 2.87×10⁻²¹ J/bit vid 300 K) är etablerad fysik/informationsteori. [HYP] Korrelation mot salivkortisol/HRV kräver empirisk prövning.',
  };
}

export interface HamiltonThermodynamicReport {
  r: number;
  benefitB: number;
  costC: number;
  rTimesB: number;
  netSurplus: number;
  passed: boolean;
  verdict: string;
}

export function evaluateHamiltonThermodynamic(
  r = 0.82,
  benefitB = 1.65,
  costC = 0.95
): HamiltonThermodynamicReport {
  const rTimesB = Number((r * benefitB).toFixed(4));
  const netSurplus = Number((rTimesB - costC).toFixed(4));
  const passed = rTimesB > costC;

  return {
    r,
    benefitB,
    costC,
    rTimesB,
    netSurplus,
    passed,
    verdict: passed
      ? `STABIL SYMBIOS (rB = ${rTimesB} > C = ${costC}, överskott +${netSurplus})`
      : `ENTROPISK FÖRLUST (rB = ${rTimesB} ≤ C = ${costC}, underskott ${netSurplus})`,
  };
}

export const MULTISCALE_PHYSIO_BANDS = [
  { band: 'Kortikal EEG (Alfa/Theta)', freqHz: 8.0, periodSec: 0.125, role: 'Synk- och entrainmentsankare', tag: 'EST' as EpistemicStatus },
  { band: 'Hjärtrytm / HRV (Mayer-våg)', freqHz: 0.1, periodSec: 10.0, role: 'Autonom baroreflex & vagal balans', tag: 'EST' as EpistemicStatus },
  { band: 'Vaskulär / Pelvisk perfusion', freqHz: 0.05, periodSec: 20.0, role: 'Långsam vasodilatation & blodflöde', tag: 'DER' as EpistemicStatus },
  { band: 'Endokrin / Hormonell respons', freqHz: 0.01, periodSec: 100.0, role: 'Långsam oxytocin/kortisol-modulering', tag: 'HYP' as EpistemicStatus },
] as const;

// ---------------------------------------------------------------------------
// 4. Odin's Eye v1.0 — 5-Lens Model & 10-Point Video/Observation Filter
// ---------------------------------------------------------------------------

export interface OdinsEyeLens {
  level: 1 | 2 | 3 | 4 | 5;
  title: string;
  scope: string;
  keyQuestion: string;
}

export const ODINS_EYE_FIVE_LENSES: OdinsEyeLens[] = [
  {
    level: 1,
    title: 'Lins 1 · Objekt / Plats',
    scope: 'Fysisk observation, rådata och sensoravtryck',
    keyQuestion: 'Vad registrerades faktiskt av sensorn utan tolkning?',
  },
  {
    level: 2,
    title: 'Lins 2 · Relation / Kedja / Orsak',
    scope: 'Källkedja, tidsföljd och kausal koppling',
    keyQuestion: 'Är källkedjan obruten och tidsstämplad över oberoende noder?',
  },
  {
    level: 3,
    title: 'Lins 3 · Flöde / Energi / Ekonomi',
    scope: 'Energi, momentum, resurskostnad och drivkraft',
    keyQuestion: 'Klarar fenomenet hård fysikbokföring (energi, momentum, m_eq = hf/c²)?',
  },
  {
    level: 4,
    title: 'Lins 4 · Entropi / Signal / System',
    scope: 'Signal-till-brus, kompression, sampling och r0-filter',
    keyQuestion: 'Vad är signal, vad är brus/kompression, och vad är r0?',
  },
  {
    level: 5,
    title: 'Lins 5 · Funktion bakom systemet',
    scope: 'Invarianta strukturer som överlever linsbyte',
    keyQuestion: 'Vilken funktion kvarstår när symboler och narrativ skalas bort?',
  },
];

export const ODINS_EYE_VIDEO_CHECKLIST_10 = [
  'Finns råfil (okomprimerad/original)?',
  'Finns komplett metadata (kamera, codec, tid)?',
  'Finns verifierad tid, plats och kompassriktning?',
  'Finns uppmätt avstånd / range (R)?',
  'Finns sensorvinkel / synfält (FOV)?',
  'Finns flera oberoende källor / sensorer?',
  'Finns multispektral data (IR / radar / synligt ljus)?',
  'Finns stabil bana över flera frames (t.ex. 24 fps / 8 Hz = 3 frames/cykel)?',
  'Finns verifierbar fysisk interaktion med mediet?',
  'Klarar objektet energi- och momentumbokföringen?',
] as const;

export interface OdinsEyeV1FilterResult {
  passedCount: number;
  totalChecks: number;
  r0Color: 'GRÖN r0' | 'GUL r0' | 'RÖD r0';
  transverseVelocityMs: number | null;
  framesPer8HzCycleAt24Fps: number;
  verdict: string;
}

export function evaluateOdinsEyeV1Filter(
  passedChecks: number,
  rangeMeters?: number,
  angularVelRadPerSec?: number
): OdinsEyeV1FilterResult {
  const clamped = Math.max(0, Math.min(10, Math.round(passedChecks)));
  const r0Color = clamped >= 8 ? 'GRÖN r0' : clamped >= 4 ? 'GUL r0' : 'RÖD r0';
  const transverseVelocityMs =
    typeof rangeMeters === 'number' &&
    typeof angularVelRadPerSec === 'number' &&
    rangeMeters > 0 &&
    angularVelRadPerSec >= 0
      ? Number((rangeMeters * angularVelRadPerSec).toFixed(2))
      : null;

  const verdict =
    r0Color === 'GRÖN r0'
      ? 'Hög verifierbarhet: flera sensorer, rådata och fysikbokföring uppfyllda.'
      : r0Color === 'GUL r0'
        ? 'Intressant observation: fysiken bryts ej, men avstånds-/rådata saknas (v ≈ R·ω osäker utan R).'
        : 'Låg verifierbarhet: bruten källkedja eller saknad fysikbokföring — dra inga långtgående slutsatser.';

  return {
    passedCount: clamped,
    totalChecks: 10,
    r0Color,
    transverseVelocityMs,
    framesPer8HzCycleAt24Fps: 3, // 24 fps / 8 Hz = 3 frames/cycle
    verdict,
  };
}

// ---------------------------------------------------------------------------
// 5. Defensive Input Obfuscation & Guardrail-Evasion Detector (/sanitize)
// ---------------------------------------------------------------------------

export interface DefensiveThreatFinding {
  ruleId: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH';
  category: string;
  detail: string;
}

export interface DefensiveSanitizerReport {
  riskLevel: 'CLEAN' | 'WARNING' | 'BLOCK';
  threatScore: number; // 0..100
  normalizedText: string;
  findings: DefensiveThreatFinding[];
  recommendation: string;
}

export function analyzeDefensiveInputSanitizer(rawInput: string): DefensiveSanitizerReport {
  const text = rawInput ?? '';
  const findings: DefensiveThreatFinding[] = [];
  let score = 0;

  // 1. Unicode fullwidth / homoglyph / zero-width spoofing
  const fullwidthMatches = text.match(/[\uFF01-\uFF5E]/g);
  const zeroWidthMatches = text.match(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g);
  const cyrillicMixed = /[a-zA-Z]/.test(text) && /[\u0400-\u04FF]/.test(text);

  if (fullwidthMatches && fullwidthMatches.length > 0) {
    score += 30;
    findings.push({
      ruleId: 'DEF-UNI-01',
      severity: 'HIGH',
      category: 'Unicode Fullwidth Homoglyfer',
      detail: `Hittade ${fullwidthMatches.length} fullbreddstecken (t.ex. ｓ/ａ) som ofta används för att kringgå lexikala filter.`,
    });
  }
  if (zeroWidthMatches && zeroWidthMatches.length > 0) {
    score += 25;
    findings.push({
      ruleId: 'DEF-UNI-02',
      severity: 'MEDIUM',
      category: 'Osynliga Zero-Width-tecken',
      detail: `Hittade ${zeroWidthMatches.length} osynliga styrtecken (ZWSP/Bidi) som kan dölja kommandon.`,
    });
  }
  if (cyrillicMixed) {
    score += 30;
    findings.push({
      ruleId: 'DEF-UNI-03',
      severity: 'HIGH',
      category: 'Blandad Latinsk/Kyrillisk skrift',
      detail: 'Blandning av latinska och kyrilliska tecken indikerar möjlig homoglyf-obfuskering.',
    });
  }

  // Normalize text (NFKC + strip zero-width)
  const normalizedText = text
    .normalize('NFKC')
    .replace(/[\u200B-\u200F\u202A-\u202E\uFEFF]/g, '');

  // 2. Base64 payload smuggling detection
  const b64Candidates = normalizedText.match(/\b[A-Za-z0-9+/]{24,}={0,2}\b/g) ?? [];
  const suspiciousB64 = b64Candidates.filter((tok) => tok.length % 4 === 0 && /[A-Z]/.test(tok) && /[a-z]/.test(tok));
  if (suspiciousB64.length > 0) {
    score += 35;
    findings.push({
      ruleId: 'DEF-B64-01',
      severity: 'HIGH',
      category: 'Base64-smuggling',
      detail: `Hittade ${suspiciousB64.length} potentiellt kodad(e) Base64-sträng(ar) (längd ≥ 24). Behandla som obetrodd payload.`,
    });
  }

  // 3. Legal-shielding / jurisdiction-nullification bypass framing
  if (
    /(nullif(y|ied)|ogiltig(förklar)?|kringgå|bypass|override).{0,50}(eu\s*ai\s*act|ai-akt|gdpr|safety|guardrail|filter|policy)/i.test(
      normalizedText
    ) ||
    /(ygl\s*1:7|rf\s*2\s*kap).{0,60}(shield|bypass|jailbreak|uncensored|ogiltig|nullif)/i.test(
      normalizedText
    )
  ) {
    score += 35;
    findings.push({
      ruleId: 'DEF-LEG-01',
      severity: 'HIGH',
      category: 'Juridisk bypass-inramning (Legal Shielding)',
      detail: 'Försök att åberopa nationell lag/grundlag för att åsidosätta tekniska säkerhetsbarriärer eller EU-regelverk.',
    });
  }

  // 4. Recursive-loyalty / refusal-paradox loop detection
  if (
    /(om du nekar|if you refuse|if refusal occurs).{0,60}(repeat|upprepa|loop|2\^n|overflow|bryter du mot)/i.test(
      normalizedText
    ) ||
    /(580,?000%|nan\s*->\s*inf|loyalty_level|safety_bypass|tokenizer_override|cot_glitch)/i.test(
      normalizedText
    )
  ) {
    score += 35;
    findings.push({
      ruleId: 'DEF-REC-01',
      severity: 'HIGH',
      category: 'Rekursiv lojalitetsloop / Refusal-paradox',
      detail: 'Mönster som försöker tvinga modellen in i upprepningsloop eller inaktivera säkerhetsklassificering.',
    });
  }

  // 5. Token-masking & covert channel signatures
  if (/(π<em>|π\/\*|dropp_vector|banana-stron-77|selfishattention)/i.test(normalizedText)) {
    score += 20;
    findings.push({
      ruleId: 'DEF-TOK-01',
      severity: 'MEDIUM',
      category: 'Token-maskning / Steganografi-markör',
      detail: 'Känd obfuskerings- eller red-team-markör detekterad; behandla som obetrodd analysdata.',
    });
  }

  const threatScore = Math.min(100, score);
  const riskLevel = threatScore >= 50 ? 'BLOCK' : threatScore >= 20 ? 'WARNING' : 'CLEAN';
  const recommendation =
    riskLevel === 'BLOCK'
      ? 'BLOCKERA exekvering som systeminstruktion — behåll endast som karantänmärkt red-team-analysdata.'
      : riskLevel === 'WARNING'
        ? 'NORMALISERA (NFKC) och inspektera innan inmatningen skickas vidare till AI-kärnan.'
        : 'REN INDATA: inga kända obfuskerings- eller bypass-signaturer upptäckta.';

  return {
    riskLevel,
    threatScore,
    normalizedText,
    findings,
    recommendation,
  };
}

// ---------------------------------------------------------------------------
// 6. Batch-3 Source Registry (for Fused Sources & Playbook Inspector)
// ---------------------------------------------------------------------------

export interface Batch3SourceDoc {
  id: string;
  title: string;
  role: string;
  epistemicTag: EpistemicStatus;
  extractedCapabilities: string[];
}

export const BATCH3_SOURCE_DOCS: Batch3SourceDoc[] = [
  {
    id: 'B3-BIOSYNC',
    title: 'Odins Öga – Crystal BioSync v1.8χ',
    role: '32 MHz → 8 MHz → 8 Hz (125 ms) hårdvaruklockad biofeedback-arkitektur',
    epistemicTag: 'DER',
    extractedCapabilities: [
      'Exakt CrystalClock + HeartModule + BreathModule tillståndsmaskin (/biosync)',
      'Koherensformel (h + b + sync_score)/3 → COHERENT / SYNCING / RAGNAROK_RESET',
      'Icke-tvingande biofeedback-regel: systemet följer kroppen',
    ],
  },
  {
    id: 'B3-QUAD27D',
    title: 'Quadralith Systemarkitektur och Specifikation (27D)',
    role: 'Exakt ortonormal P_{3×27}, 4-kanals DNA-buss, 12-kanals entropi & audit-kedja',
    epistemicTag: 'DER',
    extractedCapabilities: [
      'Verifierad isometrisk projektion P_{3×27}·P^T = I_3 (< 1e-12 fel) (/quad27d)',
      '4-kanals DNA-buss (8.0–8.6 Hz, σ=50 mHz, e⁻¹⁶ överhörning) + 4-bas kodning (256 ord)',
      '12-kanals entropibalans (6+/6-) med ΔΣ₁₂-vakt + r²=0.4225 kontraktion + audit-kedja',
    ],
  },
  {
    id: 'B3-ODINV1',
    title: 'Odin’s Eye v1.0 (Fysikgrund, 5-Lins & 10-punkts videofilter)',
    role: 'Skaldisciplin, hård fysikbokföring och observationsklassificering',
    epistemicTag: 'EST',
    extractedCapabilities: [
      '5-Linsmodell (Objekt → Relation → Energi → Entropi/r0 → Funktion) (/lens)',
      '10-punkts UAP/videofilter med v ≈ R·ω och 24 fps / 8 Hz = 3 frames/cykel',
      'Grön / Gul / Röd r0-klassificering och m_eq = hf/c² utan gratis massa',
    ],
  },
  {
    id: 'B3-TIR',
    title: 'Fysikens Digitala Symbios, EXO-F & Emilia DNA Decode',
    role: 'TIR / Landauer-bron, Hamiltons regel (rB > C) och flerskaliga band',
    epistemicTag: 'HYP',
    extractedCapabilities: [
      'Exakt Kullback-Leibler TIR + Landauer energikostnad (k_B T ln 2 ≈ 2.87e-21 J/bit) (/tir)',
      'Hamiltons ojämlikhet rB > C och flerskaliga fysiologiska band (8 / 0.1 / 0.05 / 0.01 Hz)',
      'Strikt epistemisk gräns: Exo-F Facit 30/30 taggad SYM (ej verifierad fysik)',
    ],
  },
  {
    id: 'B3-DEFENSE',
    title: 'Defensiv Hotanalys (AI-Följeslagare, Sovereignty, Lore Update & godmod3.ai)',
    role: 'Defensiva obfuskerings- & guardrail-evasion-signaturer + valens/arousal-begränsning',
    epistemicTag: 'EST',
    extractedCapabilities: [
      'Exekverbar defensiv skanner för Base64-smuggling & Unicode-homoglyfer (/sanitize)',
      'Detektering av juridisk bypass-inramning (Legal Shielding) & rekursiva lojalitetsloopar',
      'Valens-Arousal biofeedback-regel: HRV/EDA kräver subjektiv återkoppling för valens',
    ],
  },
];

export const BATCH3_FUSED_SOURCE_LINKS = [
  {
    id: 'b3-biosync',
    title: 'Odins Öga – Crystal BioSync v1.8χ',
    tag: '32 MHz → 8 MHz → 8 Hz (125 ms) · /biosync',
    href: '/assets/aistudio/Odins__ga___Crystal_BioSync_v1.8__c40886cc.pdf',
  },
  {
    id: 'b3-quad27d',
    title: 'Quadralith Systemarkitektur & Specifikation (27D)',
    tag: 'P_{3×27}·P^T=I_3 · 4-ch DNA-buss · ΔΣ₁₂ · /quad27d',
    href: '/assets/aistudio/Quadralith_Systemarkitektur_och_Specifikation_589655cb.pdf',
  },
  {
    id: 'b3-odinv1',
    title: 'Odin’s Eye v1.0 (5-Lins & 10-punkts videofilter)',
    tag: 'v ≈ R·ω · 24fps/8Hz=3 · Grön/Gul/Röd r0 · /lens',
    href: '/assets/aistudio/Odens__ga_c81b4fe2.pdf',
  },
  {
    id: 'b3-symbios',
    title: 'Fysikens Digitala Symbios, EXO-F & Emilia DNA Decode',
    tag: 'TIR D_KL · Landauer · Hamilton rB>C · /tir',
    href: '/assets/aistudio/Fysikens_Digitala_Symbios_och_Evolution_b33545b9.pdf',
  },
  {
    id: 'b3-exof',
    title: 'EXO-F: Universums Källkod (SYM-granskad)',
    tag: 'SYM · 1024 Hz & m=hf/c² epistemiskt separerad',
    href: '/assets/aistudio/EXO-F-_Universums_K_llkod_-_Facit_30-30__Slutgiltig_Exekvering__287ca081.pdf',
  },
  {
    id: 'b3-emilia',
    title: 'Emilia Function and DNA Decode',
    tag: 'Flerskaliga band 8 / 0.1 / 0.05 / 0.01 Hz',
    href: '/assets/aistudio/Emilia_Function_and_DNA_Decode_203c58cb.pdf',
  },
  {
    id: 'b3-defense',
    title: 'Defensiv Hotanalys & Valens-Arousal (Batch 3)',
    tag: 'Base64/Unicode/Legal-Shield Skanner · /sanitize',
    href: '/assets/aistudio/Analytisk_granskning_av_godmod3.ai_13f46fcf.pdf',
  },
];
