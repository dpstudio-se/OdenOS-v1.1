import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  Clock,
  Layers,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  X,
} from 'lucide-react';
import {
  computeWavefunctionSummary,
  DEFAULT_INERTIA_SCALES,
  DEFAULT_WAVEFUNCTION_PARAMS,
  evaluateUniversalInertiaLaw,
  evaluateWavefunctionAt,
  formatDurationHuman,
  formatScientificSi,
  GOLDEN_RATIO_PHI,
  InertiaScaleConfig,
  InertiaScaleId,
  WavefunctionParams,
} from '../../engine/modules/universalInertiaPhysicsModule';
import { DerivedPhysicsState } from '../../engine/physicsDerivations';
import { InvariantMetrics } from '../../types/omega7834';

interface UniversalWaveInertiaPanelProps {
  carrierFreqHz: number;
  metrics: InvariantMetrics;
  physics: DerivedPhysicsState;
  timeSec: number;
  onSetCarrierFreq: (freqHz: number) => void;
  onOptimizeEmiliaAngelica?: () => void;
}

type LabView = 'wavefunction' | 'inertia' | 'unified';
type TimeAxisMode = 'log' | 'linear';
type TimeSpeed = 1 | 10 | 60 | 300;

const PHYSICS_BLUEPRINTS = [
  {
    src: '/assets/aistudio/Gemini_Generated_Image_9f2d481f21e64edd_3c638489.png',
    title: 'Komplex vågfunktion ψ(r, t) & 8 Hz resonansfält',
    caption: 'h = 6.626×10⁻³⁴ J·s · c² = 8.988×10¹⁶ m²/s² · f = 8 Hz · T = 125 ms',
  },
  {
    src: '/assets/aistudio/image__5__69f6f8fb.jpg',
    title: 'Same Physics — Different Inertia: X(t) = X_max (1 − e⁻ᵗ/ᵀ)',
    caption: 'Digital/AI (τ ≈ 10 s) · Termodynamik (τ ≈ 4 min) · Biologi (τ ≈ 15 min)',
  },
  {
    src: '/assets/aistudio/image__4__1700f416.jpg',
    title: 'Ψ · Ω = S · 3–6–9–12 Cykel & 8 Hz Puls',
    caption: 'Observera (3) → Mäta (6) → Pröva (9) → Återkoppla (12)',
  },
];

export const UniversalWaveInertiaPanel: React.FC<UniversalWaveInertiaPanelProps> = ({
  carrierFreqHz,
  metrics,
  physics,
  timeSec,
  onSetCarrierFreq,
  onOptimizeEmiliaAngelica,
}) => {
  const [activeView, setActiveView] = useState<LabView>('wavefunction');

  // Wavefunction interferometer controls
  const [wfParams, setWfParams] = useState<WavefunctionParams>(() => ({
    ...DEFAULT_WAVEFUNCTION_PARAMS,
    carrierFreqHz,
  }));
  const [showImaginary, setShowImaginary] = useState<boolean>(true);
  const [showProbability, setShowProbability] = useState<boolean>(true);
  const [showRadialShells, setShowRadialShells] = useState<boolean>(true);
  const [probeR, setProbeR] = useState<number>(0.85);
  const [isHoveringCanvas, setIsHoveringCanvas] = useState<boolean>(false);

  // Multi-scale Inertia Law controls & live step-response clock
  const [scales, setScales] = useState<InertiaScaleConfig[]>(DEFAULT_INERTIA_SCALES);
  const [xMax, setXMax] = useState<number>(100);
  const [stepElapsedSec, setStepElapsedSec] = useState<number>(28);
  const [stepRunning, setStepRunning] = useState<boolean>(true);
  const [timeSpeed, setTimeSpeed] = useState<TimeSpeed>(10);
  const [axisMode, setAxisMode] = useState<TimeAxisMode>('log');
  const [hoverTimeSec, setHoverTimeSec] = useState<number | null>(null);

  // Blueprint lightbox & fallback tracking
  const [zoomBlueprint, setZoomBlueprint] = useState<(typeof PHYSICS_BLUEPRINTS)[number] | null>(
    null
  );
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sync live carrier frequency into wavefunction model
  const effectiveWfParams = useMemo<WavefunctionParams>(
    () => ({
      ...wfParams,
      carrierFreqHz,
    }),
    [wfParams, carrierFreqHz]
  );

  // Advance the dedicated multi-scale step-response clock cleanly
  useEffect(() => {
    if (!stepRunning) return;
    let lastTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - lastTs) / 1000);
      lastTs = now;
      setStepElapsedSec((prev) => {
        const next = prev + dt * timeSpeed;
        // Loop smoothly at 3600 s (60 min) so biological 3τ (45 min) completes cleanly
        return next > 3600 ? 0 : next;
      });
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [stepRunning, timeSpeed]);

  const wfSummary = useMemo(
    () => computeWavefunctionSummary(effectiveWfParams, metrics.orderParameterR),
    [effectiveWfParams, metrics.orderParameterR]
  );

  const probeSample = useMemo(
    () => evaluateWavefunctionAt(probeR, timeSec, effectiveWfParams, metrics.orderParameterR),
    [probeR, timeSec, effectiveWfParams, metrics.orderParameterR]
  );

  const inertiaSnapshot = useMemo(
    () =>
      evaluateUniversalInertiaLaw(
        hoverTimeSec ?? stepElapsedSec,
        xMax,
        scales,
        carrierFreqHz,
        metrics
      ),
    [hoverTimeSec, stepElapsedSec, xMax, scales, carrierFreqHz, metrics]
  );

  // High-DPI Canvas 2D Wavefunction Interferometer ψ(r, t) = A(r) · e^{i(k·r - ωt)}
  useEffect(() => {
    if (activeView !== 'wavefunction') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cssWidth = canvas.clientWidth || 720;
    const cssHeight = canvas.clientHeight || 340;
    const targetW = Math.round(cssWidth * dpr);
    const targetH = Math.round(cssHeight * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    const w = cssWidth;
    const h = cssHeight;
    const cx = w * 0.5;
    const cy = h * 0.5;
    const maxRadius = Math.min(w * 0.44, h * 0.44);

    // 1. Deep obsidian space backdrop
    ctx.fillStyle = '#070A10';
    ctx.fillRect(0, 0, w, h);

    // Subtle radial luminosity centered at r = 0
    const coreGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, maxRadius * 1.15);
    coreGrad.addColorStop(0, 'rgba(56, 189, 248, 0.22)');
    coreGrad.addColorStop(0.32, 'rgba(14, 165, 233, 0.09)');
    coreGrad.addColorStop(0.68, 'rgba(16, 185, 129, 0.04)');
    coreGrad.addColorStop(1, 'rgba(7, 10, 16, 0)');
    ctx.fillStyle = coreGrad;
    ctx.fillRect(0, 0, w, h);

    // 2. Coordinate grid & golden-angle radial rays
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.10)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(16, cy);
    ctx.lineTo(w - 16, cy);
    ctx.moveTo(cx, 16);
    ctx.lineTo(cx, h - 16);
    ctx.stroke();

    const rayCount = 12;
    for (let i = 0; i < rayCount; i++) {
      const angle = (i / rayCount) * Math.PI * 2;
      ctx.strokeStyle =
        i % 3 === 0 ? 'rgba(56, 189, 248, 0.14)' : 'rgba(148, 163, 184, 0.07)';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(angle) * maxRadius * 1.06, cy + Math.sin(angle) * maxRadius * 1.06);
      ctx.stroke();
    }

    // 3. Concentric coherent phase shells (3..12 harmonic rings)
    const omegaVisual = 2 * Math.PI * (carrierFreqHz / 8.0) * 1.15;
    if (showRadialShells) {
      const layers = effectiveWfParams.harmonicLayers;
      for (let i = 1; i <= layers; i++) {
        const u = i / layers;
        const rNorm = u * 3.0;
        const sample = evaluateWavefunctionAt(
          rNorm,
          timeSec * 0.18,
          effectiveWfParams,
          metrics.orderParameterR
        );
        const radiusPx = u * maxRadius;
        const phasePulse = 0.5 + 0.5 * Math.cos(effectiveWfParams.wavenumberK * rNorm - omegaVisual * timeSec);

        ctx.beginPath();
        ctx.arc(cx, cy, radiusPx, 0, Math.PI * 2);
        const isAmberBand = i === layers - 1 || i === Math.round(layers * 0.62);
        ctx.strokeStyle = isAmberBand
          ? `rgba(245, 158, 11, ${(0.12 + 0.24 * sample.magnitude * phasePulse).toFixed(3)})`
          : `rgba(56, 189, 248, ${(0.12 + 0.34 * sample.magnitude * phasePulse).toFixed(3)})`;
        ctx.lineWidth = 1 + sample.magnitude * 1.2;
        ctx.stroke();
      }
    }

    // 4. Multi-ribbon coherent wave packet ψ(r, t) across horizontal diameter
    const steps = 240;
    const xStart = 24;
    const xEnd = w - 24;
    const spanX = xEnd - xStart;
    const waveScaleY = h * 0.32;

    // Probability density |ψ(r, t)|² soft fill
    if (showProbability) {
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = xStart + u * spanX;
        const rSigned = (u - 0.5) * 6.0; // [-3, +3]
        const s = evaluateWavefunctionAt(
          Math.abs(rSigned),
          timeSec * 0.18,
          effectiveWfParams,
          metrics.orderParameterR
        );
        const y = cy - s.probabilityDensity * waveScaleY * 0.9;
        if (i === 0) ctx.moveTo(x, cy);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(xEnd, cy);
      ctx.closePath();
      ctx.fillStyle = 'rgba(16, 185, 129, 0.10)';
      ctx.fill();
    }

    // Phase-shifted harmonic ribbon filaments (creates the coherent interference wave packet)
    const ribbonCount = 7;
    for (let rib = 0; rib < ribbonCount; rib++) {
      const frac = rib / (ribbonCount - 1) - 0.5; // -0.5 .. +0.5
      const phaseShift = frac * 1.15;
      const ampScale = 1 - Math.abs(frac) * 0.42;

      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = xStart + u * spanX;
        const rSigned = (u - 0.5) * 6.0;
        const rAbs = Math.abs(rSigned);
        const s = evaluateWavefunctionAt(
          rAbs,
          timeSec * 0.18,
          effectiveWfParams,
          metrics.orderParameterR
        );
        const val = s.amplitudeAr * Math.cos(s.phaseRad + phaseShift) * ampScale;
        const y = cy - val * waveScaleY;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }

      const isCenterRibbon = rib === Math.floor(ribbonCount / 2);
      ctx.strokeStyle = isCenterRibbon
        ? 'rgba(125, 211, 252, 0.95)'
        : rib > Math.floor(ribbonCount / 2)
          ? `rgba(251, 191, 36, ${(0.22 + (0.5 - Math.abs(frac)) * 0.35).toFixed(3)})`
          : `rgba(56, 189, 248, ${(0.22 + (0.5 - Math.abs(frac)) * 0.42).toFixed(3)})`;
      ctx.lineWidth = isCenterRibbon ? 2.0 : 1.05;
      ctx.stroke();
    }

    // Imaginary component Im[ψ(r,t)] dashed curve
    if (showImaginary) {
      ctx.save();
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const u = i / steps;
        const x = xStart + u * spanX;
        const rAbs = Math.abs((u - 0.5) * 6.0);
        const s = evaluateWavefunctionAt(
          rAbs,
          timeSec * 0.18,
          effectiveWfParams,
          metrics.orderParameterR
        );
        const y = cy - s.imagPsi * waveScaleY;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = 'rgba(167, 139, 250, 0.72)';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();
    }

    // 5. Center zero-point singularity glow
    const centerPulse = 0.7 + 0.3 * Math.sin(omegaVisual * timeSec);
    ctx.beginPath();
    ctx.arc(cx, cy, 4 + centerPulse * 2.5, 0, Math.PI * 2);
    ctx.fillStyle = '#E0F2FE';
    ctx.fill();

    // 6. Interactive crosshair probe marker at r = probeR
    const probeX = cx + (probeR / 3.0) * (spanX * 0.5);
    const probeSampleVisual = evaluateWavefunctionAt(
      probeR,
      timeSec * 0.18,
      effectiveWfParams,
      metrics.orderParameterR
    );
    const probeY = cy - probeSampleVisual.realPsi * waveScaleY;

    ctx.save();
    ctx.setLineDash([2, 2]);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.38)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(probeX, 18);
    ctx.lineTo(probeX, h - 18);
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.arc(probeX, probeY, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#070A10';
    ctx.fill();
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Minimalist scientific corner annotations
    ctx.font = '11px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.textAlign = 'left';
    ctx.fillText('ψ(r, t) = A(r) · e^{i(k·r − ωt)}', 16, 24);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
    ctx.fillText(`f = ${carrierFreqHz.toFixed(2)} Hz · T = ${wfSummary.periodMs.toFixed(1)} ms`, 16, 40);

    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(226, 232, 240, 0.82)';
    ctx.fillText(`h = 6.626×10⁻³⁴ J·s`, w - 16, 24);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
    ctx.fillText(`c² = 8.988×10¹⁶ m²/s²`, w - 16, 40);

    ctx.textAlign = 'left';
    ctx.fillStyle = isHoveringCanvas ? '#38BDF8' : 'rgba(148, 163, 184, 0.78)';
    ctx.fillText(
      `Sond r = ${probeR.toFixed(2)} · Re[ψ] = ${probeSampleVisual.realPsi.toFixed(3)} · |ψ|² = ${probeSampleVisual.probabilityDensity.toFixed(3)}`,
      16,
      h - 14
    );

    ctx.restore();
  }, [
    activeView,
    carrierFreqHz,
    effectiveWfParams,
    isHoveringCanvas,
    metrics.orderParameterR,
    probeR,
    showImaginary,
    showProbability,
    showRadialShells,
    timeSec,
    wfSummary.periodMs,
  ]);

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = e.clientX - rect.left;
    const spanX = Math.max(1, rect.width - 48);
    const center = rect.width * 0.5;
    const normR = Math.min(3.0, Math.max(0, (Math.abs(relX - center) / (spanX * 0.5)) * 3.0));
    setProbeR(normR);
    setIsHoveringCanvas(true);
  };

  // Multi-Scale Inertia SVG Curve Geometry (Log or Linear time axis from 0 to 3000 s = 50 min)
  const inertiaChart = useMemo(() => {
    const width = 720;
    const height = 270;
    const padL = 52;
    const padR = 24;
    const padT = 22;
    const padB = 34;
    const plotW = width - padL - padR;
    const plotH = height - padT - padB;
    const maxTimeSec = 3000; // 50 minutes covers 3τ of Biological 15 min (45 min)
    const minLogSec = 1;

    const timeToX = (t: number): number => {
      if (axisMode === 'linear') {
        const clamped = Math.max(0, Math.min(maxTimeSec, t));
        return padL + (clamped / maxTimeSec) * plotW;
      }
      const clamped = Math.max(minLogSec, Math.min(maxTimeSec, t));
      const u =
        (Math.log10(clamped) - Math.log10(minLogSec)) /
        (Math.log10(maxTimeSec) - Math.log10(minLogSec));
      return padL + u * plotW;
    };

    const xToTime = (x: number): number => {
      const u = Math.max(0, Math.min(1, (x - padL) / plotW));
      if (axisMode === 'linear') return u * maxTimeSec;
      const logVal =
        Math.log10(minLogSec) + u * (Math.log10(maxTimeSec) - Math.log10(minLogSec));
      return Math.pow(10, logVal);
    };

    const valToY = (val: number): number => {
      const frac = Math.max(0, Math.min(1.05, val / Math.max(0.1, xMax)));
      return padT + plotH * (1 - frac);
    };

    const sampleCount = 120;
    const series = scales.map((scale) => {
      const pts: string[] = [];
      for (let i = 0; i <= sampleCount; i++) {
        const u = i / sampleCount;
        const t =
          axisMode === 'linear'
            ? u * maxTimeSec
            : Math.pow(
                10,
                Math.log10(minLogSec) + u * (Math.log10(maxTimeSec) - Math.log10(minLogSec))
              );
        const yVal = xMax * (1 - Math.exp(-t / Math.max(0.5, scale.tauSec)));
        pts.push(`${i === 0 ? 'M' : 'L'}${timeToX(t).toFixed(1)},${valToY(yVal).toFixed(1)}`);
      }
      const tauX = timeToX(scale.tauSec);
      const tauY = valToY(xMax * (1 - Math.exp(-1))); // 63.21%
      return {
        scale,
        path: pts.join(' '),
        tauX,
        tauY,
      };
    });

    const ticksSec =
      axisMode === 'log'
        ? [1, 10, 60, 240, 900, 2700]
        : [0, 600, 1200, 1800, 2400, 3000];

    return {
      width,
      height,
      padL,
      padR,
      padT,
      padB,
      plotW,
      plotH,
      timeToX,
      xToTime,
      valToY,
      series,
      ticksSec,
    };
  }, [axisMode, scales, xMax]);

  const activeTimeForMarkers = hoverTimeSec ?? stepElapsedSec;
  const cursorX = inertiaChart.timeToX(activeTimeForMarkers);
  const y632 = inertiaChart.valToY(xMax * 0.63212);
  const yMax = inertiaChart.valToY(xMax);

  const handleUpdateScaleTau = (id: InertiaScaleId, nextTauSec: number) => {
    setScales((prev) =>
      prev.map((item) => (item.id === id ? { ...item, tauSec: nextTauSec } : item))
    );
  };

  const handleResetScales = () => {
    setScales(DEFAULT_INERTIA_SCALES);
    setXMax(100);
    setStepElapsedSec(0);
    setStepRunning(true);
  };

  const handleTriggerStepPulse = () => {
    setStepElapsedSec(0);
    setStepRunning(true);
    if (Math.abs(carrierFreqHz - 8.0) > 0.01) {
      onSetCarrierFreq(8.0);
    }
  };

  const isCarrierLocked8Hz = Math.abs(carrierFreqHz - 8.0) <= 0.15 && metrics.orderParameterR >= 0.78;

  return (
    <section
      id="universal-wave-inertia-lab"
      className="bg-[#111620] border border-[#1E2636] rounded-md p-4 space-y-4"
    >
      {/* Top Instrument Header Ribbon */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#1E2636]">
        <div className="flex items-center gap-2.5 min-w-0">
          <Atom className="w-4 h-4 text-cyan-400 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
              Förenad Vågfunktion &amp; Universell Tröghetslag
            </h2>
            <p className="text-xs font-mono text-slate-400 mt-0.5 tabular-nums">
              ψ(r, t) = A(r)·e^(i(k·r − ωt)) · X(t) = X_max(1 − e^(−t/τ)) · Ψ·Ω = S ·{' '}
              <span className={isCarrierLocked8Hz ? 'text-emerald-400' : 'text-amber-400'}>
                {isCarrierLocked8Hz ? '● 8 Hz Koherent' : '◆ Kalibrerar fält'}
              </span>
            </p>
          </div>
        </div>

        {/* Interactive Lab View Switcher (segmented buttons, single-line) */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center gap-1 p-0.5 bg-[#0B0E14] border border-[#1E2636] rounded text-xs font-mono"
            role="tablist"
            aria-label="Fysiklabb-vyer"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'wavefunction'}
              onClick={() => setActiveView('wavefunction')}
              className={`px-3 py-1.5 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'wavefunction'
                  ? 'bg-[#1B2434] text-cyan-300 font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Vågfunktion ψ(r, t)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'inertia'}
              onClick={() => setActiveView('inertia')}
              className={`px-3 py-1.5 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'inertia'
                  ? 'bg-[#1B2434] text-amber-300 font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Tröghetslag X(t; τ)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeView === 'unified'}
              onClick={() => setActiveView('unified')}
              className={`px-3 py-1.5 rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeView === 'unified'
                  ? 'bg-[#1B2434] text-violet-300 font-medium'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              Förenad Fysik &amp; Ritningar
            </button>
          </div>

          {Math.abs(carrierFreqHz - 8.0) > 0.01 && (
            <button
              type="button"
              onClick={() => onSetCarrierFreq(8.0)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono text-emerald-300 bg-emerald-500/12 border border-emerald-500/40 rounded hover:bg-emerald-500/20 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Lås 8 Hz</span>
            </button>
          )}
        </div>
      </div>

      {/* VIEW 1: COMPLEX WAVEFUNCTION INTERFEROMETER ψ(r, t) */}
      {activeView === 'wavefunction' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
          {/* Left Control Column */}
          <div className="lg:col-span-4 bg-[#0B0E14] border border-[#1E2636] rounded p-3.5 flex flex-col justify-between gap-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-medium text-slate-200">
                <span className="inline-flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                  Fältparametrar
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setWfParams({ ...DEFAULT_WAVEFUNCTION_PARAMS, carrierFreqHz })
                  }
                  className="text-[11px] font-mono text-slate-400 hover:text-cyan-300 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Återställ
                </button>
              </div>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400">Vågtal k</span>
                  <span className="text-cyan-300 tabular-nums">
                    {wfParams.wavenumberK.toFixed(2)} rad/u
                  </span>
                </div>
                <input
                  type="range"
                  min={1.0}
                  max={7.5}
                  step={0.1}
                  value={wfParams.wavenumberK}
                  onChange={(e) =>
                    setWfParams((p) => ({ ...p, wavenumberK: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400">Gaussisk bredd σ</span>
                  <span className="text-cyan-300 tabular-nums">
                    {wfParams.envelopeSigma.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.5}
                  max={2.8}
                  step={0.05}
                  value={wfParams.envelopeSigma}
                  onChange={(e) =>
                    setWfParams((p) => ({ ...p, envelopeSigma: parseFloat(e.target.value) }))
                  }
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400">Radiell dämpning α</span>
                  <span className="text-cyan-300 tabular-nums">
                    {wfParams.radialDampingAlpha.toFixed(2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.0}
                  max={1.2}
                  step={0.02}
                  value={wfParams.radialDampingAlpha}
                  onChange={(e) =>
                    setWfParams((p) => ({
                      ...p,
                      radialDampingAlpha: parseFloat(e.target.value),
                    }))
                  }
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span className="text-slate-400">Koncentriska fasskal</span>
                  <span className="text-cyan-300 tabular-nums">{wfParams.harmonicLayers}</span>
                </div>
                <input
                  type="range"
                  min={3}
                  max={12}
                  step={1}
                  value={wfParams.harmonicLayers}
                  onChange={(e) =>
                    setWfParams((p) => ({
                      ...p,
                      harmonicLayers: parseInt(e.target.value, 10),
                    }))
                  }
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </label>

              <div className="pt-2 border-t border-[#1E2636] flex flex-wrap gap-2 text-xs font-mono">
                <button
                  type="button"
                  onClick={() => setShowRadialShells((v) => !v)}
                  className={`px-2.5 py-1 rounded border transition-colors cursor-pointer whitespace-nowrap ${
                    showRadialShells
                      ? 'bg-[#172131] border-cyan-500/40 text-cyan-300'
                      : 'bg-[#080B10] border-[#1E2636] text-slate-400'
                  }`}
                >
                  Fasskal
                </button>
                <button
                  type="button"
                  onClick={() => setShowImaginary((v) => !v)}
                  className={`px-2.5 py-1 rounded border transition-colors cursor-pointer whitespace-nowrap ${
                    showImaginary
                      ? 'bg-[#1B1830] border-violet-500/40 text-violet-300'
                      : 'bg-[#080B10] border-[#1E2636] text-slate-400'
                  }`}
                >
                  Im[ψ]
                </button>
                <button
                  type="button"
                  onClick={() => setShowProbability((v) => !v)}
                  className={`px-2.5 py-1 rounded border transition-colors cursor-pointer whitespace-nowrap ${
                    showProbability
                      ? 'bg-[#11241E] border-emerald-500/40 text-emerald-300'
                      : 'bg-[#080B10] border-[#1E2636] text-slate-400'
                  }`}
                >
                  |ψ|² Täthet
                </button>
              </div>
            </div>

            {/* Live Crosshair Probe Telemetry */}
            <div className="pt-3 border-t border-[#1E2636] space-y-2 font-mono text-xs tabular-nums">
              <div className="text-slate-400">
                Sonddata vid r = <span className="text-slate-100">{probeSample.r.toFixed(2)}</span>{' '}
                (för pekaren över fältet)
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="text-[11px] text-slate-500">Re[ψ(r,t)]</div>
                  <div className="text-sm font-semibold text-cyan-300">
                    {probeSample.realPsi >= 0 ? '+' : ''}
                    {probeSample.realPsi.toFixed(4)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Im[ψ(r,t)]</div>
                  <div className="text-sm font-semibold text-violet-300">
                    {probeSample.imagPsi >= 0 ? '+' : ''}
                    {probeSample.imagPsi.toFixed(4)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Sannolikhet |ψ|²</div>
                  <div className="text-sm font-semibold text-emerald-300">
                    {probeSample.probabilityDensity.toFixed(4)}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500">Sannolikhetsström J</div>
                  <div className="text-sm font-semibold text-amber-300">
                    {probeSample.probabilityCurrentJ.toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Live Interferometer Viewport */}
          <div className="lg:col-span-8 flex flex-col gap-3">
            <div className="relative bg-[#070A10] border border-[#1E2636] rounded overflow-hidden">
              <canvas
                ref={canvasRef}
                onPointerMove={handleCanvasPointerMove}
                onPointerLeave={() => setIsHoveringCanvas(false)}
                className="w-full h-[340px] block cursor-crosshair"
                aria-label="Realtidsinterferometer för komplex vågfunktion ψ(r, t)"
              />
            </div>

            {/* Bottom SI & Quantum Strip */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 font-mono tabular-nums">
              <div className="bg-[#0B0E14] border border-[#1E2636] rounded px-3 py-2">
                <div className="text-[11px] text-slate-400">Kvantenergi E = hf</div>
                <div className="text-sm font-semibold text-slate-100 mt-0.5">
                  {formatScientificSi(wfSummary.quantumEnergyJ, 3)}{' '}
                  <span className="text-[11px] text-slate-400 font-normal">J</span>
                </div>
              </div>
              <div className="bg-[#0B0E14] border border-[#1E2636] rounded px-3 py-2">
                <div className="text-[11px] text-slate-400">Nollpunkt E₀ = ½ℏω</div>
                <div className="text-sm font-semibold text-cyan-300 mt-0.5">
                  {formatScientificSi(wfSummary.zeroPointEnergyJ, 3)}{' '}
                  <span className="text-[11px] text-slate-400 font-normal">J</span>
                </div>
              </div>
              <div className="bg-[#0B0E14] border border-[#1E2636] rounded px-3 py-2">
                <div className="text-[11px] text-slate-400">Massekvivalent hf/c²</div>
                <div className="text-sm font-semibold text-amber-300 mt-0.5">
                  {formatScientificSi(wfSummary.massEquivalentKg, 3)}{' '}
                  <span className="text-[11px] text-slate-400 font-normal">kg</span>
                </div>
              </div>
              <div className="bg-[#0B0E14] border border-[#1E2636] rounded px-3 py-2">
                <div className="text-[11px] text-slate-400">Vakuumvåglängd λ = c/f</div>
                <div className="text-sm font-semibold text-emerald-300 mt-0.5">
                  {Math.round(wfSummary.vacuumWavelengthKm).toLocaleString('sv-SE')}{' '}
                  <span className="text-[11px] text-slate-400 font-normal">km</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 2: UNIVERSAL INERTIA RESPONSE LAW X(t) = X_max(1 - e^-t/τ) */}
      {activeView === 'inertia' && (
        <div className="space-y-4">
          {/* Interactive Simulation Control Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0B0E14] border border-[#1E2636] rounded px-3.5 py-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTriggerStepPulse}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-950 bg-amber-400 hover:bg-amber-300 rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Starta 8 Hz stegpuls (t = 0)</span>
              </button>

              <button
                type="button"
                onClick={() => setStepRunning((r) => !r)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono text-slate-200 bg-[#151C28] border border-[#28344A] hover:border-slate-500 rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                {stepRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                <span>{stepRunning ? 'Pausa' : 'Fortsätt'}</span>
              </button>

              <div
                className="flex items-center gap-1 p-0.5 bg-[#080B10] border border-[#1E2636] rounded text-xs font-mono"
                role="group"
                aria-label="Tidsskalning"
              >
                {([1, 10, 60, 300] as TimeSpeed[]).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setTimeSpeed(spd)}
                    className={`px-2 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                      timeSpeed === spd
                        ? 'bg-[#1B2434] text-amber-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {spd}×
                  </button>
                ))}
              </div>

              <div
                className="flex items-center gap-1 p-0.5 bg-[#080B10] border border-[#1E2636] rounded text-xs font-mono"
                role="group"
                aria-label="Tidsaxel"
              >
                <button
                  type="button"
                  onClick={() => setAxisMode('log')}
                  className={`px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                    axisMode === 'log'
                      ? 'bg-[#1B2434] text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Log-tid
                </button>
                <button
                  type="button"
                  onClick={() => setAxisMode('linear')}
                  className={`px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                    axisMode === 'linear'
                      ? 'bg-[#1B2434] text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  Linjär tid
                </button>
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-400" />
                t = {formatDurationHuman(activeTimeForMarkers)}
                {hoverTimeSec !== null ? ' (sond)' : ''}
              </span>
              <span aria-hidden="true" className="text-slate-600">
                ·
              </span>
              <span>
                8 Hz cykler: {Math.round(activeTimeForMarkers * carrierFreqHz).toLocaleString('sv-SE')}
              </span>
            </div>
          </div>

          {/* Interactive Dual-Axis Multi-Scale Response Chart */}
          <div className="bg-[#080B10] border border-[#1E2636] rounded p-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-slate-400 mb-2">
              <span>
                Universell responslag: X(t) = X_max · (1 − e^(−t/τ)) — Samma fysik, skild tröghet τ
              </span>
              <span className="tabular-nums text-slate-300">
                X_max = {xMax.toFixed(0)} · 1τ = 63,2% · 3τ = 95,0% · Ψ·Ω = S ={' '}
                {inertiaSnapshot.synchronizedScoreS.toFixed(3)}
              </span>
            </div>

            <svg
              viewBox={`0 0 ${inertiaChart.width} ${inertiaChart.height}`}
              className="w-full h-[270px] block cursor-crosshair select-none"
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const svgX = ((e.clientX - rect.left) / rect.width) * inertiaChart.width;
                setHoverTimeSec(inertiaChart.xToTime(svgX));
              }}
              onMouseLeave={() => setHoverTimeSec(null)}
              role="img"
              aria-label="Universell responskurva för Digital/AI, Termodynamik och Biologi"
            >
              {/* Horizontal reference lines */}
              {[0, 0.25, 0.5, 0.63212, 0.75, 1.0].map((frac) => {
                const y = inertiaChart.valToY(xMax * frac);
                const isTauLine = Math.abs(frac - 0.63212) < 0.001;
                const isMaxLine = frac === 1.0;
                return (
                  <g key={frac}>
                    <line
                      x1={inertiaChart.padL}
                      y1={y}
                      x2={inertiaChart.width - inertiaChart.padR}
                      y2={y}
                      stroke={
                        isMaxLine
                          ? 'rgba(245, 158, 11, 0.35)'
                          : isTauLine
                            ? 'rgba(148, 163, 184, 0.35)'
                            : '#171E2C'
                      }
                      strokeWidth={1}
                      strokeDasharray={isMaxLine || isTauLine ? '4 4' : undefined}
                    />
                    <text
                      x={inertiaChart.padL - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px] font-mono"
                    >
                      {isTauLine ? '63.2%' : `${Math.round(frac * 100)}%`}
                    </text>
                  </g>
                );
              })}

              {/* X-axis time ticks */}
              {inertiaChart.ticksSec.map((tick) => {
                const x = inertiaChart.timeToX(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={x}
                      y1={inertiaChart.padT}
                      x2={x}
                      y2={inertiaChart.height - inertiaChart.padB}
                      stroke="#141A26"
                      strokeWidth={1}
                    />
                    <text
                      x={x}
                      y={inertiaChart.height - 12}
                      textAnchor="middle"
                      className="fill-slate-400 text-[10px] font-mono"
                    >
                      {formatDurationHuman(tick)}
                    </text>
                  </g>
                );
              })}

              {/* X_max & 1τ annotations */}
              <text
                x={inertiaChart.width - inertiaChart.padR - 4}
                y={yMax - 6}
                textAnchor="end"
                className="fill-amber-300 text-[10px] font-mono"
              >
                X_max ({xMax.toFixed(0)})
              </text>
              <text
                x={inertiaChart.width - inertiaChart.padR - 4}
                y={y632 - 5}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono"
              >
                1 − e⁻¹ = 63,2% (t = τ)
              </text>

              {/* Response curves for all 3 scales */}
              {inertiaChart.series.map(({ scale, path, tauX, tauY }) => (
                <g key={scale.id}>
                  <path
                    d={path}
                    fill="none"
                    stroke={scale.accentHex}
                    strokeWidth={2.25}
                    strokeLinecap="round"
                  />
                  {/* Characteristic 1τ diamond marker */}
                  <rect
                    x={tauX - 3.5}
                    y={tauY - 3.5}
                    width={7}
                    height={7}
                    transform={`rotate(45 ${tauX} ${tauY})`}
                    fill="#080B10"
                    stroke={scale.accentHex}
                    strokeWidth={1.6}
                  />
                </g>
              ))}

              {/* Active time vertical cursor & live dots */}
              <line
                x1={cursorX}
                y1={inertiaChart.padT}
                x2={cursorX}
                y2={inertiaChart.height - inertiaChart.padB}
                stroke="rgba(226, 232, 240, 0.45)"
                strokeWidth={1}
                strokeDasharray="3 3"
              />
              {inertiaSnapshot.scales.map((ev) => {
                const cy = inertiaChart.valToY(ev.responseX);
                return (
                  <g key={ev.config.id}>
                    <circle
                      cx={cursorX}
                      cy={cy}
                      r={4.5}
                      fill={ev.config.accentHex}
                      stroke="#080B10"
                      strokeWidth={1.5}
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Three Inertia Domains: Digital/AI, Thermodynamic, Biological */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {inertiaSnapshot.scales.map((ev) => (
              <div
                key={ev.config.id}
                className="bg-[#0B0E14] border border-[#1E2636] rounded p-3.5 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-semibold text-slate-100">
                      {ev.config.index}. {ev.config.nameSv}
                    </h3>
                    <span
                      className="text-xs font-mono font-semibold tabular-nums"
                      style={{ color: ev.config.accentHex }}
                    >
                      τ = {formatDurationHuman(ev.config.tauSec)}
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {ev.config.inertiaLabel} · {ev.statusLabel}
                  </p>
                  <p className="text-[11px] text-slate-500 leading-relaxed">
                    {ev.config.mechanismSummary}
                  </p>
                </div>

                {/* Live X(t) readout & calibrated progress rail */}
                <div className="space-y-2 font-mono tabular-nums">
                  <div className="flex items-baseline justify-between">
                    <div>
                      <span className="text-2xl font-semibold text-slate-100">
                        {ev.responseX.toFixed(1)}
                      </span>
                      <span className="text-xs text-slate-400 ml-1.5">
                        / {xMax.toFixed(0)} ({ev.normalizedPct.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400">
                      dX/dt = {ev.rateDXDt.toFixed(3)}/s
                    </div>
                  </div>

                  <div className="h-1.5 w-full bg-[#151C28] rounded overflow-hidden">
                    <div
                      className="h-full transition-all duration-150"
                      style={{
                        width: `${Math.min(100, ev.normalizedPct)}%`,
                        backgroundColor: ev.config.accentHex,
                      }}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-1 text-[11px] text-slate-400 border-t border-[#1E2636]">
                    <div>
                      <div className="text-slate-500">t₅₀ (50%)</div>
                      <div className="text-slate-200">{formatDurationHuman(ev.halfLifeSec)}</div>
                    </div>
                    <div>
                      <div className="text-slate-500">3τ (95%)</div>
                      <div className="text-slate-200">{formatDurationHuman(ev.settle95Sec)}</div>
                    </div>
                    <div>
                      <div className="text-slate-500">8 Hz / τ</div>
                      <div className="text-slate-200">
                        {Math.round(ev.carrierCyclesPerTau).toLocaleString('sv-SE')}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Interactive τ Calibration Slider */}
                <label className="block pt-2 border-t border-[#1E2636] space-y-1">
                  <div className="flex justify-between text-[11px] font-mono text-slate-400">
                    <span>Kalibrera tröghet τ</span>
                    <span className="tabular-nums text-slate-300">
                      {ev.tauRatioToAi.toFixed(1)}× AI-skala
                    </span>
                  </div>
                  <input
                    type="range"
                    min={ev.config.minTauSec}
                    max={ev.config.maxTauSec}
                    step={ev.config.id === 'digital_ai' ? 1 : 10}
                    value={ev.config.tauSec}
                    onChange={(e) =>
                      handleUpdateScaleTau(ev.config.id, parseFloat(e.target.value))
                    }
                    className="w-full cursor-pointer"
                    style={{ accentColor: ev.config.accentHex }}
                  />
                </label>
              </div>
            ))}
          </div>

          {/* X_max & Reset Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs font-mono">
            <label className="flex items-center gap-3 text-slate-400">
              <span className="whitespace-nowrap">Mättnadstak X_max:</span>
              <input
                type="range"
                min={20}
                max={200}
                step={5}
                value={xMax}
                onChange={(e) => setXMax(parseFloat(e.target.value))}
                className="w-36 accent-amber-400 cursor-pointer"
              />
              <span className="text-slate-200 tabular-nums">{xMax.toFixed(0)}</span>
            </label>

            <div className="flex items-center gap-3">
              {onOptimizeEmiliaAngelica && (
                <button
                  type="button"
                  onClick={onOptimizeEmiliaAngelica}
                  className="px-3 py-1.5 rounded bg-[#151C28] border border-cyan-500/35 text-cyan-300 hover:bg-[#1B2535] transition-colors cursor-pointer whitespace-nowrap"
                >
                  Synka 8 Hz Emilia ↔ Angelica
                </button>
              )}
              <button
                type="button"
                onClick={handleResetScales}
                className="px-3 py-1.5 rounded bg-[#0B0E14] border border-[#1E2636] text-slate-300 hover:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
              >
                Återställ standard-τ (10s / 4m / 15m)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* VIEW 3: UNIFIED PHYSICS TABLE & REFERENCE BLUEPRINTS */}
      {activeView === 'unified' && (
        <div className="space-y-4">
          {/* Unified Mathematical Coupling Matrix */}
          <div className="border border-[#1E2636] rounded bg-[#0B0E14] overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs font-mono tabular-nums">
              <thead className="bg-[#0F141D] text-slate-400 border-b border-[#1E2636] text-[11px]">
                <tr>
                  <th className="py-2 px-3 font-medium">Fysisk princip</th>
                  <th className="py-2 px-3 font-medium">Ekvation</th>
                  <th className="py-2 px-3 font-medium">Domän / Skala</th>
                  <th className="py-2 px-3 font-medium text-right">Realtidsvärde</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2636]">
                <tr>
                  <td className="py-2 px-3 font-sans text-slate-100">Komplex vågfunktion</td>
                  <td className="py-2 px-3 text-cyan-300">ψ(r, t) = A(r)·e^(i(k·r − ωt))</td>
                  <td className="py-2 px-3 text-slate-400">Bärvågsfält ({carrierFreqHz.toFixed(2)} Hz)</td>
                  <td className="py-2 px-3 text-right text-slate-100">
                    |ψ(r)|² = {probeSample.probabilityDensity.toFixed(4)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans text-slate-100">Planck–Einstein &amp; Nollpunkt</td>
                  <td className="py-2 px-3 text-cyan-300">E = hf · E₀ = ½ℏω · m_eq = hf/c²</td>
                  <td className="py-2 px-3 text-slate-400">Exakt SI · T = {wfSummary.periodMs.toFixed(1)} ms</td>
                  <td className="py-2 px-3 text-right text-slate-100">
                    {formatScientificSi(wfSummary.quantumEnergyJ, 3)} J
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans text-slate-100">Universell tröghetslag</td>
                  <td className="py-2 px-3 text-amber-300">X(t) = X_max · (1 − e^(−t/τ))</td>
                  <td className="py-2 px-3 text-slate-400">
                    AI {formatDurationHuman(scales[0].tauSec)} · Termo{' '}
                    {formatDurationHuman(scales[1].tauSec)} · Bio{' '}
                    {formatDurationHuman(scales[2].tauSec)}
                  </td>
                  <td className="py-2 px-3 text-right text-amber-300">
                    {inertiaSnapshot.scales.map((s) => `${s.normalizedPct.toFixed(0)}%`).join(' / ')}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-sans text-slate-100">3–6–9–12 Cykel &amp; Φ-geometri</td>
                  <td className="py-2 px-3 text-violet-300">S = Ψ · Ω · Φ = (1+√5)/2</td>
                  <td className="py-2 px-3 text-slate-400">
                    Φ = {GOLDEN_RATIO_PHI.toFixed(5)} · Ω_Z ={' '}
                    {physics.angelicaQuadralith.phaseImpedanceOmegaZ.toFixed(4)}
                  </td>
                  <td className="py-2 px-3 text-right text-emerald-300">
                    S = {inertiaSnapshot.synchronizedScoreS.toFixed(3)} · r ={' '}
                    {(metrics.orderParameterR * 100).toFixed(1)}%
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Attached High-Resolution Physics Reference Blueprints */}
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              <span>Referensritningar (klicka för fullskärmsgranskning)</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {PHYSICS_BLUEPRINTS.map((bp) => (
                <button
                  key={bp.src}
                  type="button"
                  onClick={() => setZoomBlueprint(bp)}
                  className="text-left bg-[#0B0E14] border border-[#1E2636] hover:border-cyan-500/45 rounded overflow-hidden transition-colors cursor-pointer group"
                >
                  <div className="aspect-video bg-[#070A10] relative overflow-hidden">
                    {!brokenImages[bp.src] ? (
                      <img
                        src={bp.src}
                        alt={bp.title}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [bp.src]: true }))
                        }
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center text-slate-400 font-mono text-xs">
                        <Atom className="w-6 h-6 text-cyan-400 mb-2" />
                        <span>{bp.title}</span>
                      </div>
                    )}
                  </div>
                  <div className="p-3 space-y-1">
                    <div className="text-xs font-semibold text-slate-100 leading-snug">
                      {bp.title}
                    </div>
                    <div className="text-[11px] font-mono text-slate-400 leading-relaxed">
                      {bp.caption}
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Lightbox Modal for Blueprints */}
      {zoomBlueprint && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setZoomBlueprint(null)}
          role="dialog"
          aria-modal="true"
          aria-label={zoomBlueprint.title}
        >
          <div
            className="max-w-5xl w-full bg-[#0B0E14] border border-[#28344A] rounded-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#1E2636]">
              <div>
                <h3 className="text-sm font-semibold text-slate-100">{zoomBlueprint.title}</h3>
                <p className="text-xs font-mono text-slate-400 mt-0.5">{zoomBlueprint.caption}</p>
              </div>
              <button
                type="button"
                onClick={() => setZoomBlueprint(null)}
                className="p-1.5 text-slate-400 hover:text-slate-100 rounded border border-transparent hover:border-[#28344A] cursor-pointer"
                aria-label="Stäng ritning"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="bg-[#070A10] max-h-[78vh] overflow-auto flex items-center justify-center p-2">
              <img
                src={zoomBlueprint.src}
                alt={zoomBlueprint.title}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[74vh] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
