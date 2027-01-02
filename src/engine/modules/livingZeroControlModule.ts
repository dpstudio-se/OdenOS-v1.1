// Deterministic Control-Theory, First-Order Dynamics, Discrete Schur Stability
// & TF 1766 / RF 1772 Historical Feedback Model
// Grounded in standard SI constants, Laplace/Bode control theory, and historical dates.

export const LIVING_ZERO_POSTER_URL = '/assets/aistudio/Designer__13__8ecfd530.png';
export const TF1766_RF1772_POSTER_URL = '/assets/aistudio/Designer__14__ffe9eaef.png';

export const CORE_PHYSICAL_CONSTANTS = {
  phi: (1 + Math.sqrt(5)) / 2, // 1.618033988749895
  defaultFreqHz: 8.0,
  hPlanck: 6.62607015e-34, // J·s (exact SI 2019)
  cLight: 299_792_458, // m/s (exact SI)
} as const;

export interface WaveQuantities {
  freqHz: number;
  periodSec: number;
  periodMs: number;
  omegaRadSec: number;
  wavelengthM: number; // Corrected: lambda = c / f (not c * f)
  waveNumberRadM: number; // k = 2*pi / lambda
  photonEnergyJ: number; // E = h * f [J]
  equivMassKg: number; // m = E / c^2 [kg]
}

export function computeWaveQuantities(freqHz = 8.0): WaveQuantities {
  const f = Math.max(0.1, freqHz);
  const periodSec = 1 / f;
  const omegaRadSec = 2 * Math.PI * f;
  const wavelengthM = CORE_PHYSICAL_CONSTANTS.cLight / f;
  const waveNumberRadM = (2 * Math.PI) / wavelengthM;
  const photonEnergyJ = CORE_PHYSICAL_CONSTANTS.hPlanck * f;
  const cSq = CORE_PHYSICAL_CONSTANTS.cLight * CORE_PHYSICAL_CONSTANTS.cLight;
  const equivMassKg = photonEnergyJ / cSq;
  return {
    freqHz: f,
    periodSec,
    periodMs: periodSec * 1000,
    omegaRadSec,
    wavelengthM,
    waveNumberRadM,
    photonEnergyJ,
    equivMassKg,
  };
}

export interface ContinuousLoopParams {
  tauSec: number; // Plant time constant tau > 0
  gainK: number; // Proportional feedback gain K
  integralKi: number; // Optional integral gain Ki (0 = pure P-loop as in T(s) = K/(tau*s + 1 + K))
  disturbanceAmp: number; // Step disturbance Delta(t) injected at t = 8s (e.g. 0.20 = +20%)
  disturbanceTimeSec: number;
  referenceType: 'step' | 'sine_8hz';
}

export interface ContinuousLoopSample {
  t: number;
  reference: number;
  openLoopY: number; // Without feedback (or suppressed RF 1772 loop)
  closedLoopY: number; // With feedback K (+ optional Ki)
  residualR: number; // r(t) - y_closed(t)
  openResidualR: number; // r(t) - y_open(t)
}

export interface ContinuousLoopAnalysis {
  poleReal: number; // -(1 + K) / tau for pure P-loop
  isStable: boolean; // tau > 0 && K > -1 (and Ki >= 0)
  bandwidthRadSec: number; // omega_c = (1 + K) / tau
  dcGain: number; // K / (1 + K) for Ki=0; 1.0 when Ki > 0
  steadyStateResidual: number; // 1 / (1 + K) for Ki=0; 0 when Ki > 0
  phaseMarginDeg: number; // > 90 deg for pure 1st-order; computed from loop phase
  gainMarginDb: string; // > 6 dB (infinite for pure 1st-order)
  rmsResidualClosed: number;
  rmsResidualOpen: number;
  settlingTimeSec: number | null; // Time after disturbance to enter +-5% band
  overshootPct: number;
  samples: ContinuousLoopSample[];
}

export function simulateContinuousControlLoop(
  params: ContinuousLoopParams
): ContinuousLoopAnalysis {
  const tau = Math.max(0.05, params.tauSec);
  const K = params.gainK;
  const Ki = Math.max(0, params.integralKi);

  const poleReal = -(1 + K) / tau;
  const isStable = tau > 0 && K > -1 && Ki >= 0;
  const bandwidthRadSec = Math.max(0, (1 + K) / tau);
  const dcGain = Ki > 0 ? 1 : K / (1 + K);
  const steadyStateResidual = Ki > 0 ? 0 : 1 / (1 + K);

  // For L(s) = K / (tau*s + 1), gain crossover exists if K > 1 at omega_gc = sqrt(K^2 - 1)/tau
  let phaseMarginDeg = 90;
  if (K > 1 && Ki === 0) {
    const wGc = Math.sqrt(K * K - 1) / tau;
    const phaseLagDeg = (Math.atan(wGc * tau) * 180) / Math.PI;
    phaseMarginDeg = Math.max(0, 180 - phaseLagDeg);
  } else if (Ki > 0) {
    // Approximate phase margin for PI loop (K + Ki/s)/(tau*s + 1)
    phaseMarginDeg = Math.max(45, Math.min(89, 90 - (Ki / Math.max(0.5, K + 1)) * 18));
  }

  const totalSec = 30;
  const dt = 0.05;
  const steps = Math.floor(totalSec / dt);
  const samples: ContinuousLoopSample[] = [];

  let yOpen = 1.0;
  let yClosed = 1.0;
  let intErr = Ki > 0 ? 1.0 / Ki : 0; // Pre-balanced integral state at y=1

  let sumSqClosed = 0;
  let sumSqOpen = 0;
  let peakClosedAfterDist = 1.0;

  for (let i = 0; i <= steps; i++) {
    const t = i * dt;
    // Note: visually sample envelope smoothly; for sine_8hz use 0.25 Hz display modulation or 8 Hz beat
    const ref =
      params.referenceType === 'sine_8hz'
        ? 0.92 + 0.08 * Math.sin(2 * Math.PI * 0.25 * t)
        : 1.0;

    // Disturbance pulse from disturbanceTimeSec onward (sustained step disturbance)
    const dist = t >= params.disturbanceTimeSec ? params.disturbanceAmp : 0;

    // Open-loop (no feedback): tau * dy/dt + y = ref + dist
    const dyOpen = (ref + dist - yOpen) / tau;
    yOpen += dyOpen * dt;

    // Closed-loop: tau * dy/dt + y = u + dist, where u = K*(ref - y) + Ki*integral(ref - y)
    // Add feedforward ref when pure P-loop tracks around 1.0 or keep exact unity feedback u = K*(r-y)
    const err = ref - yClosed;
    intErr += err * dt;
    const u = K * err + Ki * intErr + (Ki === 0 ? ref : 0);
    const dyClosed = (u + dist - yClosed) / tau;
    yClosed += dyClosed * dt;

    const residualR = ref - yClosed;
    const openResidualR = ref - yOpen;

    if (t >= params.disturbanceTimeSec) {
      peakClosedAfterDist = Math.max(peakClosedAfterDist, yClosed);
    }

    sumSqClosed += residualR * residualR;
    sumSqOpen += openResidualR * openResidualR;

    if (i % 3 === 0) {
      samples.push({
        t: Number(t.toFixed(2)),
        reference: Number(ref.toFixed(4)),
        openLoopY: Number(yOpen.toFixed(4)),
        closedLoopY: Number(yClosed.toFixed(4)),
        residualR: Number(residualR.toFixed(4)),
        openResidualR: Number(openResidualR.toFixed(4)),
      });
    }
  }

  // Settling time after disturbance (within +-5% of reference)
  let settlingTimeSec: number | null = null;
  const postDist = samples.filter((s) => s.t >= params.disturbanceTimeSec + 0.15);
  for (let i = 0; i < postDist.length; i++) {
    const restAllSettled = postDist
      .slice(i)
      .every((s) => Math.abs(s.residualR) <= 0.05 * Math.max(0.5, Math.abs(s.reference)));
    if (restAllSettled) {
      settlingTimeSec = Number((postDist[i].t - params.disturbanceTimeSec).toFixed(2));
      break;
    }
  }

  const rmsResidualClosed = Math.sqrt(sumSqClosed / (steps + 1));
  const rmsResidualOpen = Math.sqrt(sumSqOpen / (steps + 1));
  const overshootPct = Math.max(0, (peakClosedAfterDist - 1.0) * 100);

  return {
    poleReal,
    isStable,
    bandwidthRadSec,
    dcGain,
    steadyStateResidual,
    phaseMarginDeg,
    gainMarginDb: '∞ (> 6 dB)',
    rmsResidualClosed,
    rmsResidualOpen,
    settlingTimeSec,
    overshootPct,
    samples,
  };
}

export interface FirstOrderSystemSpec {
  id: string;
  label: string;
  tauSec: number;
  tauDisplay: string;
  t95Display: string;
  color: string;
}

export const FIRST_ORDER_SYSTEMS: FirstOrderSystemSpec[] = [
  {
    id: 'digital',
    label: 'Digitalt / AI',
    tauSec: 10,
    tauDisplay: '10 s',
    t95Display: '≈ 30 s',
    color: '#22D3EE',
  },
  {
    id: 'thermal',
    label: 'Termiskt',
    tauSec: 240,
    tauDisplay: '4 min (240 s)',
    t95Display: '≈ 12 min',
    color: '#FACC15',
  },
  {
    id: 'biological',
    label: 'Biologiskt',
    tauSec: 900,
    tauDisplay: '15 min (900 s)',
    t95Display: '≈ 45 min',
    color: '#E879F9',
  },
];

export interface DiscreteChainResult {
  a: number;
  b: number;
  k: number;
  closedLoopPole: number; // a - b*K
  schurStable: boolean; // |a - b*K| < 1
  trajectory: Array<{ n: number; x: number; r: number; residual: number }>;
}

export function simulateDiscreteChain(
  a: number,
  b: number,
  k: number,
  steps = 20
): DiscreteChainResult {
  const closedLoopPole = a - b * k;
  const schurStable = Math.abs(closedLoopPole) < 1;
  const trajectory: Array<{ n: number; x: number; r: number; residual: number }> = [];

  let x = 0.2;
  const r = 1.0;
  for (let n = 0; n <= steps; n++) {
    trajectory.push({
      n,
      x: Number(x.toFixed(4)),
      r,
      residual: Number((r - x).toFixed(4)),
    });
    const u = k * (r - x);
    x = a * x + b * u;
    if (!Number.isFinite(x) || Math.abs(x) > 1e4) {
      x = Math.sign(x || 1) * 1e4;
    }
  }

  return { a, b, k, closedLoopPole, schurStable, trajectory };
}

export interface FormulaAuditItem {
  id: string;
  label: string;
  graphicText: string;
  verifiedFormula: string;
  status: 'VERIFIERAD' | 'KORRIGERAD';
  note: string;
}

export const GRAPHIC_FORMULA_AUDIT: FormulaAuditItem[] = [
  {
    id: 'lambda',
    label: 'Våglängd vid 8 Hz',
    graphicText: 'λ = c·f = 3.7474 × 10⁷ m',
    verifiedFormula: 'λ = c / f = 3.7474057 × 10⁷ m',
    status: 'KORRIGERAD',
    note: 'Siffervärdet 3.7474×10⁷ m stämmer exakt för c/f (2.9979×10⁸ / 8), men symbolen i bilden saknade divisionstecken.',
  },
  {
    id: 'energy',
    label: 'Fotonenergi & ekvivalent massa',
    graphicText: 'E = h·f = 5.301×10⁻³³ , m = E/c² = 5.898×10⁻⁵⁰ kg',
    verifiedFormula: 'E = h·f = 5.3009×10⁻³³ J , m = E/c² = 5.8980×10⁻⁵⁰ kg',
    status: 'KORRIGERAD',
    note: 'Enheten Joule (J) lades till på E = hf. Siffrorna stämmer mot SI 2019 (h och c exakta).',
  },
  {
    id: 'laplace',
    label: 'Sluten loop & stabilitet',
    graphicText: 'T(s) = K / (τs + 1 + K), stabil om τ > 0, K > -1',
    verifiedFormula: 'Pol s = -(1 + K)/τ < 0, bandbredd ω_c = (1 + K)/τ',
    status: 'VERIFIERAD',
    note: 'Exakt för 1:a ordningens process G(s)=1/(τs+1). Notera att ren P-reglering ger stationärt fel 1/(1+K); integrerande del Ki ger R→0.',
  },
  {
    id: 'discrete',
    label: 'Diskret stabilitet (Schur)',
    graphicText: 'x_{n+1} = a·x_n + b·u_n, stabilitet: |a - bK| < 1',
    verifiedFormula: '|a - bK| < 1 (polen ligger innanför enhetscirkeln)',
    status: 'VERIFIERAD',
    note: 'Exakt stabilitetskriterium för linjär tidsdiskret återkoppling med y_n = x_n.',
  },
  {
    id: 'tf1766_typo',
    label: 'Historisk cykeletikett (TF 1766-planschen)',
    graphicText: '(3–6–9–172) – Historisk tillämpning',
    verifiedFormula: '3–6–9–12 (Observera → Mäta → Pröva → Återkoppla)',
    status: 'KORRIGERAD',
    note: 'Tryckfel i planschens rubrik ("172" i stället för "12"); de fyra stegen 3–6–9–12 i figuren är konsekventa.',
  },
];

export interface HistoricalTimelineEvent1766 {
  year: string;
  dateLabel: string;
  title: string;
  summary: string;
  regime: 'open_tf1766' | 'tension' | 'closed_rf1772';
}

export const HISTORICAL_TIMELINE_1766_1772: HistoricalTimelineEvent1766[] = [
  {
    year: '1766',
    dateLabel: '2 december 1766',
    title: 'Tryckfrihetsförordningen (TF 1766) införs',
    summary:
      'Världens första grundlagsskyddade tryckfrihets- och offentlighetsprincip antas vid riksdagen 1765–1766 med Anders Chydenius som drivande kraft. Förhandscensur avskaffas (utom i teologiska frågor) och allmänna handlingar öppnas för insyn.',
    regime: 'open_tf1766',
  },
  {
    year: '1767–1768',
    dateLabel: '1767–1768',
    title: 'Intensiv offentlig debatt och granskning',
    summary:
      'Tryckfriheten används brett. Politiska skrifter, riksdagsprotokoll och myndighetsbeslut sprids och granskas offentligt — en öppen återkopplingsloop med hög transparens.',
    regime: 'open_tf1766',
  },
  {
    year: '1769',
    dateLabel: '1769',
    title: 'Motstånd mot öppenheten växer',
    summary:
      'Konflikten mellan hattar, mössor, hovet och adeln hårdnar. Kritik växer mot den fria pressens granskning av ämbetsverk och krona.',
    regime: 'tension',
  },
  {
    year: '1770',
    dateLabel: '1770',
    title: 'Politisk kris och maktkamp',
    summary:
      'Låsningar i ståndsriksdagen och ekonomisk oro skapar grogrund för planer på en starkare kungamakt.',
    regime: 'tension',
  },
  {
    year: '1771',
    dateLabel: '1771',
    title: 'Gustav III tillträder — kuppförberedelser',
    summary:
      'Efter Adolf Fredriks död blir Gustav III kung. Stöd byggs upp inom officerskåren och nyckelkretsar inför ett maktövertagande.',
    regime: 'tension',
  },
  {
    year: '1772',
    dateLabel: '19 & 21 augusti 1772',
    title: 'Statskuppen & Regeringsformen 1772 (RF 1772)',
    summary:
      'Den 19 augusti genomför Gustav III statskuppen och den 21 augusti antas RF 1772. Kungamakten stärks kraftigt, riksdagens makt beskärs och TF 1766 sätts ur spel (följt av mer restriktiv reglering 1774 och skärpt censur under 1780-talet).',
    regime: 'closed_rf1772',
  },
];
