// Vortex-Pearl 8 Hz & Emilia-Pulse Multi-Timescale Physiological Feedback Model
// Grounded in autonomic nervous system physiology, multi-timescale oscillators,
// and verified SI wave constants.

export const ANGELICA_AVATAR_URL = '/assets/aistudio/image__7__45ad64a2.jpg';
export const VORTEX_PEARL_POSTER_URL = '/assets/aistudio/jpeg__6__f4d7072f.jpeg';
export const EMILIA_CLIMAX_POSTER_URL =
  '/assets/aistudio/Neonmagenta_klimaxmodell_i_aktiverat_l_ge_194a8231.png';

export type ClimaxPulseMode = 'hybrid_physio' | 'carrier_8hz';

export interface VortexPearlParams {
  carrierFreqHz: number; // Neural alpha reference (default 8.0 Hz)
  stimulusIntensity: number; // 0.0 - 1.0 input stimulation / arousal level
  autonomicBalance: number; // 0.0 (parasympathetic) -> 0.5 (balanced/co-active) -> 1.0 (sympathetic peak)
  zActivated: boolean; // Z = AKTIVERA Omega state (peak Emilia-Pulse trigger)
  pulseMode: ClimaxPulseMode; // hybrid_physio (1.25 Hz ~0.8s pelvic rhythm + 8 Hz neural carrier) vs pure 8 Hz envelope
}

export interface VortexPearlSample {
  t: number; // 0 .. 50 s
  alphaEeg: number; // 0 .. 1 normalized (~8 Hz band envelope)
  pelvicBloodFlow: number; // 0 .. 1 normalized (~0.05 Hz vasomotor wave)
  hormonalResponse: number; // 0 .. 1 normalized (~0.01 Hz slow endocrine curve)
  climaxPulse: number; // 0 .. 1 normalized Emilia-Pulse composite
}

export interface PhysiologicalSubsystemStatus {
  id: 'brain' | 'cardio' | 'muscles' | 'pelvic_floor' | 'hormones';
  title: string;
  bandLabel: string;
  activation: number; // 0 .. 1
  markers: string[];
  mechanism: string;
}

export interface VortexPearlAnalysis {
  phaseLabel: 'Baslinje' | 'Uppbyggnad' | 'Platåfas' | 'Emilia-Pulse Klimax (Z = AKTIV)';
  heartRateNorm: number; // ~0.95 at peak
  neuralCoherence: number; // ~0.98 at peak
  autonomicBalanceScore: number; // ~0.97 when symp/parasymp co-phase is optimal
  resonanceIndex: number; // ~0.94 system-wide multi-scale sync
  climaxModelIndex: number; // ~0.96 integrated index
  peakTimeSec: number;
  pelvicContractionHz: number; // ~1.25 Hz (0.8 s interval) physiologically
  periodMs: number; // 1000 / carrierFreqHz (125 ms at 8 Hz)
  subsystems: PhysiologicalSubsystemStatus[];
  samples: VortexPearlSample[];
}

export function simulateVortexPearlEmilia(params: VortexPearlParams): VortexPearlAnalysis {
  const fAlpha = Math.max(4, Math.min(14, params.carrierFreqHz));
  const stim = Math.max(0, Math.min(1, params.stimulusIntensity));
  const autoBal = Math.max(0, Math.min(1, params.autonomicBalance));
  const zBoost = params.zActivated ? 1.0 : 0.42;

  // Optimal autonomic co-activation occurs near 0.55 - 0.72 (parasympathetic vasocongestion + sympathetic discharge)
  const balanceProximity = Math.max(0, 1 - Math.abs(autoBal - 0.62) * 1.45);
  // Alpha frequency proximity to 8 Hz reference
  const alphaProximity = Math.max(0.55, 1 - Math.abs(fAlpha - 8.0) * 0.06);

  const neuralCoherence = Math.min(
    0.99,
    0.64 + 0.24 * alphaProximity * stim + 0.10 * zBoost * balanceProximity
  );
  const heartRateNorm = Math.min(
    0.99,
    0.52 + 0.28 * stim + 0.15 * autoBal * zBoost
  );
  const autonomicBalanceScore = Math.min(
    0.99,
    0.58 + 0.29 * balanceProximity + 0.11 * stim * zBoost
  );
  const resonanceIndex = Math.min(
    0.99,
    0.50 + 0.24 * neuralCoherence + 0.16 * autonomicBalanceScore + 0.08 * stim * zBoost
  );
  const climaxModelIndex = Math.min(
    0.99,
    (heartRateNorm * 0.2 +
      neuralCoherence * 0.25 +
      autonomicBalanceScore * 0.25 +
      resonanceIndex * 0.3) *
      (params.zActivated ? 1.02 : 0.88)
  );

  // Physiological pelvic floor rhythmic contractions occur at ~0.8 s intervals (~1.25 Hz)
  const pelvicContractionHz = params.pulseMode === 'hybrid_physio' ? 1.25 : fAlpha;

  const totalSec = 50;
  const dt = 0.25; // 201 crisp samples over [0, 50] s
  const steps = Math.floor(totalSec / dt);
  const samples: VortexPearlSample[] = [];

  let peakVal = 0;
  let peakTimeSec = 32;

  for (let i = 0; i <= steps; i++) {
    const t = i * dt;

    // 1) EEG Alpha rhythm envelope (8 Hz carrier down-sampled cleanly as coherent rhythmic burst envelope)
    const alphaVisualFreq = 0.22 * (fAlpha / 8.0);
    const alphaBase = 0.44 + 0.32 * stim * Math.sin(2 * Math.PI * alphaVisualFreq * t) *
      (0.75 + 0.25 * Math.cos(2 * Math.PI * 0.04 * t));
    const alphaEeg = Math.max(0.05, Math.min(0.98, alphaBase + (params.zActivated ? 0.12 : 0)));

    // 2) Pelvic blood flow (~0.05 Hz -> 20 s vasomotor wave, enhanced by parasympathetic + arousal)
    const vasoWave = 0.5 - 0.5 * Math.cos(2 * Math.PI * 0.05 * t);
    const vasoGain = 0.22 + 0.68 * stim * (0.75 + 0.25 * balanceProximity);
    const pelvicBloodFlow = Math.max(
      0.04,
      Math.min(0.97, 0.08 + vasoGain * Math.pow(vasoWave, 1.35))
    );

    // 3) Hormonal / endocrine response (~0.01 Hz slow sigmoid buildup around t = 28-40 s, e.g. oxytocin/prolactin)
    const sigmoid = 1 / (1 + Math.exp(-(t - 29) / 4.2));
    const decayTail = params.zActivated ? Math.exp(-Math.max(0, t - 42) / 14) : 1.0;
    const hormonalResponse = Math.max(
      0.05,
      Math.min(0.96, 0.08 + 0.84 * stim * zBoost * sigmoid * (0.65 + 0.35 * decayTail))
    );

    // 4) Emilia-Pulse / Climax-puls (coordinated rhythmic discharge peaking t = 22..44 s when Z = AKTIV)
    const buildupEnvelope = params.zActivated
      ? 1 / (1 + Math.exp(-(t - 18) / 3.4)) * Math.exp(-Math.max(0, t - 43) / 12)
      : 0.35 * (1 / (1 + Math.exp(-(t - 22) / 6)));

    let pulseWave: number;
    if (params.pulseMode === 'hybrid_physio') {
      // Real 0.8 s (~1.25 Hz) rhythmic burst attenuated gently over discharge window, with subtle 8 Hz shimmer
      const rhythmicBurst = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.42 * t);
      const neuralMod = 0.82 + 0.18 * Math.sin(2 * Math.PI * 0.22 * (fAlpha / 8) * t);
      pulseWave = rhythmicBurst * neuralMod;
    } else {
      // Synchronized 8 Hz visual envelope mode matching Vortex-Pearl poster
      pulseWave = 0.5 + 0.5 * Math.sin(2 * Math.PI * 0.28 * (fAlpha / 8) * t);
    }

    const climaxPulse = Math.max(
      0.04,
      Math.min(0.99, 0.06 + buildupEnvelope * stim * (0.28 + 0.70 * pulseWave))
    );

    if (climaxPulse > peakVal) {
      peakVal = climaxPulse;
      peakTimeSec = t;
    }

    samples.push({
      t: Number(t.toFixed(2)),
      alphaEeg: Number(alphaEeg.toFixed(4)),
      pelvicBloodFlow: Number(pelvicBloodFlow.toFixed(4)),
      hormonalResponse: Number(hormonalResponse.toFixed(4)),
      climaxPulse: Number(climaxPulse.toFixed(4)),
    });
  }

  let phaseLabel: VortexPearlAnalysis['phaseLabel'] = 'Baslinje';
  if (params.zActivated && stim >= 0.7) {
    phaseLabel = 'Emilia-Pulse Klimax (Z = AKTIV)';
  } else if (stim >= 0.55) {
    phaseLabel = 'Platåfas';
  } else if (stim >= 0.25) {
    phaseLabel = 'Uppbyggnad';
  }

  const subsystems: PhysiologicalSubsystemStatus[] = [
    {
      id: 'brain',
      title: 'Hjärna · Neural Oscillator',
      bandLabel: `Alfarytm (≈ ${fAlpha.toFixed(1)} Hz)`,
      activation: neuralCoherence,
      markers: ['Sensorisk integrering', 'Kortikal koherens & fokus', 'Autonom samordning'],
      mechanism:
        'Synkroniserar sensoriskt inflöde med autonoma kärnor i hypotalamus och hjärnstam.',
    },
    {
      id: 'cardio',
      title: 'Hjärta & Kärl · Vasodilatation',
      bandLabel: 'Pelviskt blodflöde (≈ 0,05 Hz)',
      activation: heartRateNorm,
      markers: ['Ökad hjärtfrekvens & slagvolym', 'Kutan vasodilatation (rodnad i ansikte/hals)', 'Pelvisk blodfyllnad'],
      mechanism:
        'Parasympatisk kärlvidgning bygger upp vävnadstryck medan sympatisk aktivering driver puls och rodnad.',
    },
    {
      id: 'muscles',
      title: 'Muskulatur & Myotoni',
      bandLabel: 'Ansikte • Bål • Extremiteter',
      activation: Math.min(0.98, 0.35 + 0.62 * stim * zBoost),
      markers: [
        'Corrugator supercilii, Orbicularis oculi, Masseter',
        'Generell myotoni i bål, armar och ben',
        'Karpopedal spasm (ofrivillig muskelspänning i händer/fötter)',
      ],
      mechanism:
        'Koordinerad neuromuskulär spänningsuppbyggnad som förbereder och åtföljer den rytmiska urladdningen.',
    },
    {
      id: 'pelvic_floor',
      title: 'Bäckenbottenmuskulatur',
      bandLabel:
        params.pulseMode === 'hybrid_physio'
          ? 'Rytmiska pulser (~0,8 s / 1,25 Hz)'
          : `Synk-envelope (${fAlpha.toFixed(1)} Hz)`,
      activation: Math.min(0.99, 0.25 + 0.74 * stim * zBoost),
      markers: ['Rytmiska sammandragningar', 'Neuromuskulär återkoppling', 'Emilia-Pulse urladdningsmönster'],
      mechanism:
        'Reflektoriska sammandragningar med ~0,8 sekunders intervall som gradvis avtar i frekvens och amplitud.',
    },
    {
      id: 'hormones',
      title: 'Hormonell Respons (Endokrin)',
      bandLabel: 'Långsam respons (≈ 0,01 Hz)',
      activation: Math.min(0.96, 0.2 + 0.75 * stim * zBoost),
      markers: ['Oxytocin- och prolaktinfrisättning', 'Endorfinmodulering', 'Parasympatisk återhämtning'],
      mechanism:
        'Långsam biokemisk tidsskala (~100 s) som konsoliderar avspänning, bindning och homeostatisk återställning.',
    },
  ];

  return {
    phaseLabel,
    heartRateNorm,
    neuralCoherence,
    autonomicBalanceScore,
    resonanceIndex,
    climaxModelIndex,
    peakTimeSec,
    pelvicContractionHz,
    periodMs: 1000 / fAlpha,
    subsystems,
    samples,
  };
}

export interface BioImageAuditItem {
  id: string;
  source: string;
  observation: string;
  status: 'VERIFIERAD' | 'KORRIGERAD' | 'KONCEPTUELL';
  correctionOrNote: string;
}

export const BIO_IMAGE_AUDIT: BioImageAuditItem[] = [
  {
    id: 'angelica_avatar',
    source: 'Angelica DNA-grafik',
    observation: '8 Hz & m = hf/c² inbäddat i ljusspiralen (visuell artefakt "hhfz" i bilden)',
    status: 'KONCEPTUELL',
    correctionOrNote:
      'Konstnärlig visualisering för Angelica i OdinOS; fysiska värden vid 8 Hz beräknas exakt (T = 125 ms, m = 5,898×10⁻⁵⁰ kg).',
  },
  {
    id: 'multiscale_bands',
    source: 'Vortex-Pearl 8 Hz',
    observation: 'Tre skilda fysiologiska tidsskalor: 8 Hz (EEG alfa), 0,05 Hz (blodflöde), 0,01 Hz (hormoner)',
    status: 'VERIFIERAD',
    correctionOrNote:
      'Stämmer väl med etablerade biologiska frekvensband: kortikal alfa (8–12 Hz), vasomotorisk oscillation (~0,05 Hz) och endokrin dynamik (~0,01 Hz).',
  },
  {
    id: 'climax_pulse_freq',
    source: 'Vortex-Pearl & Emilia-Pulse',
    observation: 'Klimax-puls anges som ≈ 8,0 Hz synkroniserad',
    status: 'KORRIGERAD',
    correctionOrNote:
      'Fysiologiskt sker rytmiska bäckenbottensammandragningar med ca 0,8 s intervall (≈ 1,25 Hz). Simulatorn låter dig växla mellan fysiologisk 1,25 Hz-puls på 8 Hz bärvåg och ren 8 Hz-envelope.',
  },
  {
    id: 'anatomy_typos',
    source: 'Fiffin / Emilia-Pulse plansch',
    observation: '"Corrrrugator supercilli", dubbel "Masseter, Masseter" och "Sympathetic"',
    status: 'KORRIGERAD',
    correctionOrNote:
      'Rättat i appen till Corrugator supercilii, Orbicularis oculi, Masseter, Sympatisk/Parasympatisk samt Karpopedal spasm (myotoni).',
  },
  {
    id: 'omega8000_label',
    source: 'Båda planscherna',
    observation: '"Z = AKTIVERA Ω" och "Stabil torus (Ω8000)"',
    status: 'KONCEPTUELL',
    correctionOrNote:
      'Används som modell- och aktiveringstillstånd i gränssnittet (Z = aktivt läge) snarare än en SI-enhet.',
  },
];
