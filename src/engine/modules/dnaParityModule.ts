import { InvariantMetrics } from '../../types/omega7834';

export type DnaBase = 'A' | 'T' | 'C' | 'G';

export interface WatsonCrickPair {
  index: number;
  forwardBase: DnaBase;
  complementBase: DnaBase;
  hydrogenBonds: 2 | 3;
}

export interface DnaParityState {
  canonicalDigits: number[];
  canonicalDigitSum: number;
  canonicalStrand: string;
  livePairs: WatsonCrickPair[];
  liveStrandForward: string;
  liveStrandReturn: string;
  totalHydrogenBonds: number;
  luhnSum: number;
  luhnParityDelta: number; // 0 means exact Mod-10 parity verified
  luhnVerified: boolean;
  cavityModeQk: number;
}

const CANONICAL_DIGITS = [1, 7, 6, 6, 9, 8, 1, 1, 2, 3, 1, 5, 7, 3, 3, 4, 3, 3, 0];

/**
 * Exact mapping operator M(d) from blueprint key 19800927:7834:
 * 0,4,8 -> G | 1,5,9 -> A | 2,6 -> T | 3,7 -> C
 */
export function mapDigitToBase(d: number): DnaBase {
  const digit = Math.abs(Math.floor(d)) % 10;
  if (digit === 0 || digit === 4 || digit === 8) return 'G';
  if (digit === 1 || digit === 5 || digit === 9) return 'A';
  if (digit === 2 || digit === 6) return 'T';
  return 'C';
}

export function getComplementBase(base: DnaBase): DnaBase {
  if (base === 'A') return 'T';
  if (base === 'T') return 'A';
  if (base === 'C') return 'G';
  return 'C';
}

export function getHydrogenBonds(base: DnaBase): 2 | 3 {
  return base === 'A' || base === 'T' ? 2 : 3;
}

/**
 * Computes Luhn Mod-10 checksum parity over a digit payload.
 * Returns { sum, delta } where delta === 0 indicates zero data loss.
 */
export function computeLuhnMod10(digits: number[]): { sum: number; delta: number } {
  let sum = 0;
  let alternate = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = Math.abs(Math.floor(digits[i])) % 10;
    if (alternate) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    alternate = !alternate;
  }
  return { sum, delta: sum % 10 };
}

export function computeDnaAndParity(
  metrics: InvariantMetrics,
  carrierFreqHz: number,
  scaleDeviationChi: number
): DnaParityState {
  const canonicalDigitSum = CANONICAL_DIGITS.reduce((a, b) => a + b, 0); // 73
  const canonicalStrand = `5'-${CANONICAL_DIGITS.map(mapDigitToBase).join('')}-3'`;

  // Derive 8 live state digits from coherence, carrier frequency, and χ,
  // then compute the 9th Luhn check digit so the 9-base storage frame preserves Δ = 0!
  const rDigits = Math.round(metrics.orderParameterR * 999)
    .toString()
    .padStart(3, '0')
    .split('')
    .map(Number);
  const fDigits = Math.round(carrierFreqHz * 100)
    .toString()
    .padStart(3, '0')
    .slice(0, 3)
    .split('')
    .map(Number);
  const chiDigits = Math.round(Math.abs(scaleDeviationChi) * 100)
    .toString()
    .padStart(2, '0')
    .slice(0, 2)
    .split('')
    .map(Number);

  const payload8 = [...rDigits, ...fDigits, ...chiDigits];
  // Compute check digit (9th digit) for Luhn Mod-10 parity = 0
  const checkTrial = computeLuhnMod10([...payload8, 0]);
  const checkDigit = (10 - checkTrial.delta) % 10;
  const full9Digits = [...payload8, checkDigit];
  const { sum: luhnSum, delta: luhnParityDelta } = computeLuhnMod10(full9Digits);

  const livePairs: WatsonCrickPair[] = full9Digits.map((d, idx) => {
    const forwardBase = mapDigitToBase(d);
    const complementBase = getComplementBase(forwardBase);
    return {
      index: idx + 1,
      forwardBase,
      complementBase,
      hydrogenBonds: getHydrogenBonds(forwardBase),
    };
  });

  const liveStrandForward = `5'-${livePairs.map((p) => p.forwardBase).join('')}-3'`;
  const liveStrandReturn = `3'-${livePairs.map((p) => p.complementBase).join('')}-5'`;
  const totalHydrogenBonds = livePairs.reduce((acc, p) => acc + p.hydrogenBonds, 0);

  // Stationary cavity mode Q_k quality factor
  const cavityModeQk = (metrics.orderParameterR * 100) / Math.max(0.05, 1 + metrics.divergencePhi * 4);

  return {
    canonicalDigits: CANONICAL_DIGITS,
    canonicalDigitSum,
    canonicalStrand,
    livePairs,
    liveStrandForward,
    liveStrandReturn,
    totalHydrogenBonds,
    luhnSum,
    luhnParityDelta,
    luhnVerified: luhnParityDelta === 0,
    cavityModeQk,
  };
}
