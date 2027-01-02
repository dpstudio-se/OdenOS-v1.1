export type CuvPresetId =
  | 'rest'
  | 'warmup'
  | 'clit'
  | 'gspot'
  | 'plateau'
  | 'peak'
  | 'resolution';

export type Phi1766NodeId = 'NS' | 'sigma' | 'M' | 'sigma_prime' | 'reset';

export interface CuvControlInput {
  presetId: CuvPresetId | 'custom';
  clitStimPct: number; // 0..100 (DNC & Krause 40-80 Hz)
  gspotPressurePct: number; // 0..100 (CUV deep pressure / pelvic)
  arousalPct: number; // 0..100 (autonomic tone)
  vibFreqHz: number; // 10..110 Hz (optimal 40-80 Hz)
  omegaFeedback: number; // 0.1..1.0
  thresholdM: number; // 0.4..0.95
  dampingBrake: number; // 0.05..0.45
}

export interface CuvPresetSpec {
  id: CuvPresetId;
  shortLabel: string;
  label: string;
  clitStimPct: number;
  gspotPressurePct: number;
  arousalPct: number;
  vibFreqHz: number;
  omegaFeedback: number;
  dampingBrake: number;
}

export interface Phi1766LoopNodeSpec {
  id: Phi1766NodeId;
  symbol: string;
  step: number;
  title: string;
  shortRole: string;
  anatomyRef: string;
  autonomicState: string;
  colorHex: string;
  position3D: [number, number, number];
  metrics: string[];
}

export interface CuvNeuroTelemetryState {
  bandpassResonance: number; // 0..1 (Krause 40-80 Hz)
  psi27dLevel: number; // 0..1.12
  psiPeak: number;
  peaksCount: number;
  activeLoopNode: Phi1766NodeId;
  isPeakOrgasm: boolean;
  isResolution: boolean;
  bpm: number;
  respPerMin: number;
  pupilMm: number;
  pelvicEmgHz: number;
  dopaminePct: number;
  oxytocinPct: number;
  noradrenalinePct: number;
  prolactinPct: number;
  dominantPathwayLabel: string;
  simOutcomeLabel: string;
}

export const CUV_PRESETS: CuvPresetSpec[] = [
  {
    id: 'rest',
    shortLabel: 'Vila NS',
    label: '1. Vila (NS · Z=0)',
    clitStimPct: 0,
    gspotPressurePct: 0,
    arousalPct: 6,
    vibFreqHz: 20,
    omegaFeedback: 0.25,
    dampingBrake: 0.22,
  },
  {
    id: 'warmup',
    shortLabel: 'Uppv.',
    label: '2. Uppvärmning',
    clitStimPct: 35,
    gspotPressurePct: 28,
    arousalPct: 32,
    vibFreqHz: 42,
    omegaFeedback: 0.48,
    dampingBrake: 0.18,
  },
  {
    id: 'clit',
    shortLabel: 'DNC 60Hz',
    label: '3. Klitoris 60 Hz (DNC)',
    clitStimPct: 90,
    gspotPressurePct: 18,
    arousalPct: 64,
    vibFreqHz: 60,
    omegaFeedback: 0.68,
    dampingBrake: 0.15,
  },
  {
    id: 'gspot',
    shortLabel: 'G-punkt',
    label: '4. G-punkt / CUV-tryck',
    clitStimPct: 22,
    gspotPressurePct: 92,
    arousalPct: 68,
    vibFreqHz: 35,
    omegaFeedback: 0.66,
    dampingBrake: 0.15,
  },
  {
    id: 'plateau',
    shortLabel: 'Platå',
    label: '5. Integrerad platå',
    clitStimPct: 76,
    gspotPressurePct: 74,
    arousalPct: 80,
    vibFreqHz: 58,
    omegaFeedback: 0.78,
    dampingBrake: 0.14,
  },
  {
    id: 'peak',
    shortLabel: 'Orgasm M',
    label: '6. Orgasm (Topp M · 1,25 Hz)',
    clitStimPct: 88,
    gspotPressurePct: 80,
    arousalPct: 96,
    vibFreqHz: 62,
    omegaFeedback: 0.88,
    dampingBrake: 0.11,
  },
  {
    id: 'resolution',
    shortLabel: 'Återh.',
    label: '7. Återhämtning',
    clitStimPct: 10,
    gspotPressurePct: 12,
    arousalPct: 28,
    vibFreqHz: 20,
    omegaFeedback: 0.32,
    dampingBrake: 0.34,
  },
];

export const DEFAULT_CUV_INPUT: CuvControlInput = {
  presetId: 'peak',
  clitStimPct: 88,
  gspotPressurePct: 80,
  arousalPct: 96,
  vibFreqHz: 62,
  omegaFeedback: 0.88,
  thresholdM: 0.75,
  dampingBrake: 0.11,
};

export const PHI1766_LOOP_NODES: Phi1766LoopNodeSpec[] = [
  {
    id: 'NS',
    symbol: 'NS',
    step: 1,
    title: 'NS — Grundtillstånd & Vilotonus (Z = 0)',
    shortRole: 'Parasympatisk baslinje',
    anatomyRef: 'Basal pudendus- & vagustonus (62 bpm · 12 /min · pupill 3,0 mm)',
    autonomicState: 'Parasympatisk baslinje',
    colorHex: '#64748b',
    position3D: [-2.25, -0.95, 1.15],
    metrics: [
      'Vilopuls ~60–68 bpm, andning ~12–14 /min',
      'Pupilldiameter ~3,0 mm (parasympatisk mios)',
      'Basal EMG-tonus i m. levator ani & m. bulbospongiosus',
    ],
  },
  {
    id: 'sigma',
    symbol: 'σ',
    step: 2,
    title: 'σ — Afferent Inflöde (DNC & CUV-komplex)',
    shortRole: 'Krause 40–80 Hz + CUV-tryck',
    anatomyRef: 'DNC (~10 281 axoner, 5 nervstammar 230–700 µm) + Skenes zon/crura/bulber',
    autonomicState: 'Stigande vasokongestion + DNC-kodning',
    colorHex: '#14b8a6',
    position3D: [0, -0.25, 2.35],
    metrics: [
      '~10 281 myeliniserade axoner bilateralt i DNC (~5 140/sida)',
      '5 icke-korsande nervstammar i ollonet (HiP-CT: 230–700 µm)',
      'Krauses ändkolvar (TrkB+/Ret+): optimalt bandpass 40–80 Hz',
    ],
  },
  {
    id: 'M',
    symbol: 'M',
    step: 3,
    title: 'M — Tröskelgrind DGC → VTA / NAcc',
    shortRole: 'Spinal summering & belöning',
    anatomyRef: 'Ryggmärg S2–S4 / T10–L2 (DGC) → VTA, NAcc, Insula, ACC & Hypothalamus',
    autonomicState: 'Sympatisk acceleration + dopaminerg hysteres',
    colorHex: '#f59e0b',
    position3D: [0, 2.65, -0.75],
    metrics: [
      'Spatiotemporal summering i Dorsal Gray Commissure (DGC)',
      '3T-fMRI: sekventiell aktivering i VTA/NAcc, insula, ACC & cerebellum',
      'Icke-linjär hysteresgrind vid passerad tröskel M',
    ],
  },
  {
    id: 'sigma_prime',
    symbol: 'σ′',
    step: 4,
    title: 'σ′ — Efferent Feedback & 1,25 Hz Urladdning',
    shortRole: 'Rytmisk återkoppling σ′ → σ',
    anatomyRef: 'Hypothalamus/oxytocin & DGC → m. levator ani / bulbospongiosus (~0,8 s)',
    autonomicState: 'Sympatisk + oxytocinerg topp (1,25 Hz)',
    colorHex: '#e879f9',
    position3D: [0, -1.18, 0.35],
    metrics: [
      'Rytmiska bäckenbottenkontraktioner ~0,8 s (≈ 1,25 Hz)',
      'Puls ~120–136 bpm, andning ~26–32 /min, pupill ~6–7 mm',
      'Varje sammandragning komprimerar CUV och matar tillbaka in i σ',
    ],
  },
  {
    id: 'reset',
    symbol: '→NS',
    step: 5,
    title: '→ NS — Prolaktin/Endorfinbroms eller Cyklisk Loop',
    shortRole: 'Återställning / multipel cykel',
    anatomyRef: 'Prolaktin + endorfiner + kvardröjande oxytocin → parasympatisk återgång',
    autonomicState: 'Parasympatisk återhämtning & värme',
    colorHex: '#38bdf8',
    position3D: [2.25, -0.95, 1.15],
    metrics: [
      'Prolaktin & endorfiner dämpar sympatisk tonus mot Z = 0',
      'Långvarigt oxytocin ger värme och återhämtning',
      'Låg refraktär broms tillåter upprepade Ψ₂₇ᴅ-toppar',
    ],
  },
];

export interface CuvBrainRegion3D {
  id: string;
  name: string;
  role: 'Belöning' | 'Sensorik' | 'Autonom' | 'Spinal';
  stage: string;
  desc: string;
  position3D: [number, number, number];
  color: string;
}

export const CUV_BRAIN_HUBS: CuvBrainRegion3D[] = [
  {
    id: 'vta',
    name: 'VTA & Substantia nigra',
    role: 'Belöning',
    stage: 'Platå → Orgasm',
    desc: 'Kärna i hjärnstammen som driver dopaminfrisättning till NAcc och förstärker belöningsspiralen.',
    position3D: [0, 2.72, -0.72],
    color: '#f59e0b',
  },
  {
    id: 'nacc',
    name: 'Nucleus accumbens (NAcc)',
    role: 'Belöning',
    stage: 'Uppv. → Orgasm',
    desc: 'Bearbetar njutningsintensitet, motivation och fortsatt värdering av feedbacken.',
    position3D: [0, 2.98, -0.18],
    color: '#fbbf24',
  },
  {
    id: 'ofc',
    name: 'Orbitofrontala cortex',
    role: 'Belöning',
    stage: 'Uppv. → Eftervåg',
    desc: 'Integrerar sensorisk njutning med förväntan, kontext och belöningsminne.',
    position3D: [-0.55, 3.05, 0.38],
    color: '#f59e0b',
  },
  {
    id: 'pfc',
    name: 'Prefrontala områden',
    role: 'Belöning',
    stage: 'Start → Återh.',
    desc: 'Visar förändrad koppling utan total nedstängning; integrerar medveten upplevelse och fokus.',
    position3D: [0.55, 3.05, 0.38],
    color: '#fb923c',
  },
  {
    id: 'paracentral',
    name: 'Paracentral lobule',
    role: 'Sensorik',
    stage: 'Start → Orgasm',
    desc: 'Primär somatosensorisk representation för signaler från DNC och bäckennerver.',
    position3D: [0, 3.38, -0.62],
    color: '#14b8a6',
  },
  {
    id: 'insula',
    name: 'Insula',
    role: 'Sensorik',
    stage: 'Uppv. → Orgasm',
    desc: 'Knyter ihop inre kroppssignalering (puls, värme, tryck) med subjektiv intensitet.',
    position3D: [-1.05, 2.55, -0.35],
    color: '#22d3ee',
  },
  {
    id: 'acc',
    name: 'Främre cingulum (ACC)',
    role: 'Sensorik',
    stage: 'Platå → Orgasm',
    desc: 'Koordinerar emotionell närvaro, uppmärksamhet och autonom aktivering.',
    position3D: [-0.45, 2.88, -0.25],
    color: '#38bdf8',
  },
  {
    id: 'hypothalamus',
    name: 'Hypothalamus',
    role: 'Autonom',
    stage: 'Platå → Återh.',
    desc: 'Reglerar oxytocinfrisättning, kärlvidgning/rodnad, temperatur och hormonell återställning.',
    position3D: [0.95, 2.48, -0.38],
    color: '#e879f9',
  },
  {
    id: 'cerebellum',
    name: 'Lillhjärnan (Cerebellum)',
    role: 'Autonom',
    stage: 'Platå → Orgasm',
    desc: 'Finjusterar timing i andning, bålspänning och de rytmiska ~0,8 s kontraktionerna.',
    position3D: [0, 2.15, -1.52],
    color: '#c084fc',
  },
  {
    id: 'hippocampus',
    name: 'Hippocampus',
    role: 'Autonom',
    stage: 'Uppv. → Eftervåg',
    desc: 'Kopplar sensorisk stimulering till emotionellt minne och trygghetskontext.',
    position3D: [-0.88, 2.25, -0.92],
    color: '#a78bfa',
  },
  {
    id: 'amygdala',
    name: 'Amygdala',
    role: 'Autonom',
    stage: 'Uppv. → Orgasm',
    desc: 'Deltar i emotionell laddning och aktiveras aktivt under orgasmskeden enligt 3T-fMRI.',
    position3D: [0.88, 2.25, -0.92],
    color: '#f472b6',
  },
  {
    id: 'dgc',
    name: 'Spinal DGC (S2–S4 / T10–L2)',
    role: 'Spinal',
    stage: 'Start → Orgasm',
    desc: 'Ryggmärgens Dorsal Gray Commissure där DNC- och CUV-bäckennerver summeras spatiotemporalt.',
    position3D: [0, 0.95, -1.78],
    color: '#2dd4bf',
  },
];

export function evaluateCuvNeuroState(input: CuvControlInput): CuvNeuroTelemetryState {
  const c = Math.max(0, Math.min(1, input.clitStimPct / 100));
  const g = Math.max(0, Math.min(1, input.gspotPressurePct / 100));
  const a = Math.max(0, Math.min(1, input.arousalPct / 100));
  const isPeakOrgasm = input.arousalPct >= 86;
  const isResolution = input.presetId === 'resolution';

  // Exact Krause end-bulb bandpass filter centered at 60 Hz (40-80 Hz optimal)
  const bandpassResonance = Math.exp(-Math.pow((input.vibFreqHz - 60) / 30, 2));

  // Exact 56-step recursive equation Ψ₂₇ᴅ^(n+1) = R̂(Ω^(n), Σ₁₇₆₆)·Ψ₂₇ᴅ^(n)
  let psi = 0.08;
  let dop = 0.12;
  let hyst = 0.06;
  let psiPeak = 0.08;
  let peaksCount = 0;
  let refractory = 0;
  const driveStrength = Math.max(c, 0.15) * bandpassResonance;

  for (let n = 0; n <= 56; n++) {
    const active = n < 42;
    const drive = active ? 0.17 * driveStrength + 0.11 * g : 0.02 * g;
    const feedback = input.omegaFeedback * Math.pow(psi, 1.45) * 0.42;

    if (refractory > 0) {
      psi = Math.max(0.04, psi * (1 - input.dampingBrake * 1.4));
      dop = Math.max(0.1, dop * 0.96);
      hyst = Math.max(0.08, hyst * 0.88);
      refractory--;
    } else {
      psi = psi * (1 - input.dampingBrake) + drive + feedback;
      dop = Math.min(1.04, dop * 0.89 + psi * 0.2 + input.omegaFeedback * 0.05);
      hyst = Math.min(1.0, hyst * 0.78 + Math.max(0, psi - 0.3) * 0.45);
      if (psi >= input.thresholdM) {
        psi = Math.min(1.09, psi + 0.14);
        dop = Math.min(1.06, dop + 0.18);
        hyst = 0.98;
        peaksCount++;
        refractory = 4;
      }
    }
    psi = Math.max(0.02, Math.min(1.12, psi));
    if (psi > psiPeak) psiPeak = psi;
  }

  const bpm = Math.round(62 + a * 72 + (isPeakOrgasm ? 4 : 0) - (isResolution ? 4 : 0));
  const respPerMin = Math.round(12 + a * 19);
  const pupilMm = Number((3.0 + a * 3.6).toFixed(1));
  const pelvicEmgHz = isPeakOrgasm ? 1.25 : hyst > 0.55 ? 0.65 : 0.15;

  const dopaminePct = isResolution
    ? 36
    : Math.round(Math.min(100, Math.max(dop * 88, 14 + a * 82 + (isPeakOrgasm ? 8 : 0))));
  const oxytocinPct = isResolution
    ? 74
    : Math.round(Math.min(100, 10 + a * 72 + g * 18 + (isPeakOrgasm ? 8 : 0)));
  const noradrenalinePct = isResolution
    ? 28
    : Math.round(Math.min(100, 18 + a * 76 + (isPeakOrgasm ? 4 : 0)));
  const prolactinPct = isResolution
    ? 92
    : Math.round(Math.min(100, 12 + (isPeakOrgasm ? 52 : a * 20)));

  let activeLoopNode: Phi1766NodeId = 'NS';
  if (isResolution) {
    activeLoopNode = 'reset';
  } else if (isPeakOrgasm) {
    activeLoopNode = 'sigma_prime';
  } else if (input.arousalPct >= 72) {
    activeLoopNode = 'M';
  } else if (input.clitStimPct >= 15 || input.gspotPressurePct >= 15 || input.arousalPct >= 20) {
    activeLoopNode = 'sigma';
  }

  let dominantPathwayLabel = 'Basal autonom tonus';
  if (input.clitStimPct > 60 && input.gspotPressurePct > 60) {
    dominantPathwayLabel = 'Integrerad CUV (DNC + Bäckennerver → VTA)';
  } else if (input.clitStimPct > input.gspotPressurePct + 15) {
    dominantPathwayLabel = `DNC & Krauses ändkolvar (${input.vibFreqHz} Hz)`;
  } else if (input.gspotPressurePct > input.clitStimPct + 15) {
    dominantPathwayLabel = 'G-punkt / CUV-tryck (Pelvin + Hypogastrisk)';
  }

  const simOutcomeLabel =
    peaksCount === 0
      ? 'Återgår till Z = 0'
      : peaksCount === 1
        ? 'Enkel orgasmisk topp'
        : `Cyklisk feedback (${peaksCount} toppar)`;

  return {
    bandpassResonance,
    psi27dLevel: Number(Math.min(1.12, Math.max(a * 0.95, psiPeak * 0.85)).toFixed(3)),
    psiPeak: Number(psiPeak.toFixed(2)),
    peaksCount,
    activeLoopNode,
    isPeakOrgasm,
    isResolution,
    bpm,
    respPerMin,
    pupilMm,
    pelvicEmgHz,
    dopaminePct,
    oxytocinPct,
    noradrenalinePct,
    prolactinPct,
    dominantPathwayLabel,
    simOutcomeLabel,
  };
}
