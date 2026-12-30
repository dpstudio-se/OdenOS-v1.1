/**
 * Extended binary Golay code G24 = [24, 12, 8].
 * Aligned with dpstudio-se/VR-ASI-CO (src/lib/upi/golay.ts).
 */

const GEN_POLY = 0xae3; // 1 + x + x^5 + x^6 + x^7 + x^9 + x^11

function polyMul(info: number, g: number): number {
  let a = info;
  let factor = g;
  let out = 0;
  while (a) {
    if (a & 1) out ^= factor;
    a >>>= 1;
    factor <<= 1;
  }
  return out;
}

function parityBit(n: number): number {
  let p = 0;
  let x = n >>> 0;
  while (x) {
    p ^= x & 1;
    x >>>= 1;
  }
  return p;
}

export function popcnt(n: number): number {
  n = n - ((n >>> 1) & 0x55555555);
  n = (n & 0x33333333) + ((n >>> 2) & 0x33333333);
  return (((n + (n >>> 4)) & 0x0f0f0f0f) * 0x01010101) >>> 24;
}

export function encodeGolay(info: number): number {
  const c23 = polyMul(info & 0xfff, GEN_POLY) & 0x7fffff;
  return c23 | (parityBit(c23) << 23);
}

const CODEWORDS = new Uint32Array(4096);
for (let m = 0; m < 4096; m++) {
  CODEWORDS[m] = encodeGolay(m);
}

export function decodeGolay(received: number): {
  codeword: number;
  errors: number[];
  distance: number;
  correctable: boolean;
} {
  const r = received >>> 0;
  let best = 0;
  let bestD = 25;
  for (let i = 0; i < CODEWORDS.length; i++) {
    const c = CODEWORDS[i]!;
    const d = popcnt(c ^ r);
    if (d < bestD) {
      bestD = d;
      best = c;
      if (d === 0) break;
    }
  }
  const diff = best ^ r;
  const errors: number[] = [];
  for (let i = 0; i < 24; i++) {
    if (diff & (1 << i)) errors.push(i);
  }
  return {
    codeword: best,
    errors,
    distance: bestD,
    correctable: bestD <= 3,
  };
}

export function bitsOf24(word: number): number[] {
  const bits: number[] = [];
  for (let i = 0; i < 24; i++) {
    bits.push((word >>> i) & 1);
  }
  return bits;
}

export function flipBit24(word: number, i: number): number {
  return (word ^ (1 << i)) >>> 0;
}

export function injectRandomErrors24(word: number, count: number): number {
  const idx = Array.from({ length: 24 }, (_, k) => k);
  for (let i = idx.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = idx[i]!;
    idx[i] = idx[j]!;
    idx[j] = tmp;
  }
  let out = word >>> 0;
  for (let k = 0; k < Math.min(count, 24); k++) {
    out = (out ^ (1 << idx[k]!)) >>> 0;
  }
  return out;
}

export const GOLAY_CONSTANTS = {
  n: 24,
  k: 12,
  d: 8,
  t: 3,
  octads: 759,
} as const;
