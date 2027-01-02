import React, { useMemo, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  GitBranch,
  Image as ImageIcon,
  RotateCcw,
  Sliders,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  computeWaveQuantities,
  CORE_PHYSICAL_CONSTANTS,
  FIRST_ORDER_SYSTEMS,
  GRAPHIC_FORMULA_AUDIT,
  LIVING_ZERO_POSTER_URL,
  simulateContinuousControlLoop,
  simulateDiscreteChain,
} from '../../engine/modules/livingZeroControlModule';

type ControlLabSubTab = 'loop' | 'response' | 'constants_poster';
type ProtocolStepId = 3 | 6 | 9 | 12;

interface LivingZeroControlPanelProps {
  carrierFreqHz?: number;
  compact?: boolean;
}

const SUB_TABS: Array<{ id: ControlLabSubTab; label: string }> = [
  { id: 'loop', label: 'Sluten Loop & 3–6–9–12' },
  { id: 'response', label: '1:a Ordning & Diskret Kedja' },
  { id: 'constants_poster', label: 'Konstanter, Revision & Plansch' },
];

const PROTOCOL_STEPS: Array<{
  step: ProtocolStepId;
  title: string;
  symbol: string;
  desc: string;
}> = [
  {
    step: 3,
    title: 'Observera',
    symbol: '(Σ, ψ)',
    desc: 'Definiera referens r(t) vid 8 Hz bärvåg',
  },
  {
    step: 6,
    title: 'Mäta',
    symbol: '(y, R)',
    desc: 'Registrera utsignal y(t) och residual R(t)',
  },
  {
    step: 9,
    title: 'Pröva',
    symbol: '(u, K)',
    desc: 'Inför störning Δ(t) = +20 % vid t = 8 s',
  },
  {
    step: 12,
    title: 'Återkoppla',
    symbol: '(x_{t+1})',
    desc: 'Aktivera regulator K + Ki och mät återhämtning',
  },
];

export const LivingZeroControlPanel: React.FC<LivingZeroControlPanelProps> = ({
  carrierFreqHz = 8.0,
  compact = false,
}) => {
  const [subTab, setSubTab] = useState<ControlLabSubTab>('loop');
  const [activeProtocol, setActiveProtocol] = useState<ProtocolStepId>(12);

  // Continuous 1st-order closed-loop controls
  const [tauSec, setTauSec] = useState<number>(3.0);
  const [gainK, setGainK] = useState<number>(5.0);
  const [integralKi, setIntegralKi] = useState<number>(1.2);
  const [disturbanceAmp, setDisturbanceAmp] = useState<number>(0.2);
  const [referenceType, setReferenceType] = useState<'step' | 'sine_8hz'>('sine_8hz');

  // Discrete Schur stability controls: x_{n+1} = a x_n + b u_n, u_n = K(r_n - x_n)
  const [discA, setDiscA] = useState<number>(0.92);
  const [discB, setDiscB] = useState<number>(0.45);
  const [discK, setDiscK] = useState<number>(0.85);

  // Poster zoom
  const [posterZoom, setPosterZoom] = useState<boolean>(false);

  const wave = useMemo(() => computeWaveQuantities(carrierFreqHz), [carrierFreqHz]);

  const loopAnalysis = useMemo(
    () =>
      simulateContinuousControlLoop({
        tauSec,
        gainK,
        integralKi,
        disturbanceAmp,
        disturbanceTimeSec: 8,
        referenceType,
      }),
    [tauSec, gainK, integralKi, disturbanceAmp, referenceType]
  );

  const discreteResult = useMemo(
    () => simulateDiscreteChain(discA, discB, discK, 20),
    [discA, discB, discK]
  );

  const applyProtocolStep = (step: ProtocolStepId) => {
    setActiveProtocol(step);
    if (step === 3) {
      setReferenceType('sine_8hz');
      setDisturbanceAmp(0);
      setTauSec(3.0);
      setGainK(4.0);
      setIntegralKi(0.8);
    } else if (step === 6) {
      setReferenceType('sine_8hz');
      setDisturbanceAmp(0.2);
      setGainK(0.4);
      setIntegralKi(0);
    } else if (step === 9) {
      setReferenceType('step');
      setDisturbanceAmp(0.2);
      setGainK(2.5);
      setIntegralKi(0);
    } else if (step === 12) {
      setReferenceType('sine_8hz');
      setDisturbanceAmp(0.2);
      setTauSec(3.0);
      setGainK(6.0);
      setIntegralKi(1.4);
    }
  };

  const resetDefaults = () => {
    setActiveProtocol(12);
    setTauSec(3.0);
    setGainK(5.0);
    setIntegralKi(1.2);
    setDisturbanceAmp(0.2);
    setReferenceType('sine_8hz');
    setDiscA(0.92);
    setDiscB(0.45);
    setDiscK(0.85);
  };

  // Build SVG path strings for the continuous time-domain chart (t in [0, 30], y in [-0.2, 1.5])
  const chartGeom = useMemo(() => {
    const W = 640;
    const H = 225;
    const padL = 42;
    const padR = 16;
    const padT = 16;
    const padB = 28;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;

    const yMin = -0.25;
    const yMax = 1.55;
    const mapX = (t: number) => padL + (t / 30) * innerW;
    const mapY = (v: number) => {
      const clamped = Math.max(yMin, Math.min(yMax, v));
      return padT + ((yMax - clamped) / (yMax - yMin)) * innerH;
    };

    const toPoints = (getter: (s: (typeof loopAnalysis.samples)[number]) => number) =>
      loopAnalysis.samples.map((s) => `${mapX(s.t).toFixed(1)},${mapY(getter(s)).toFixed(1)}`).join(' ');

    return {
      W,
      H,
      padL,
      padR,
      padT,
      padB,
      mapX,
      mapY,
      refLine: toPoints((s) => s.reference),
      openLine: toPoints((s) => s.openLoopY),
      closedLine: toPoints((s) => s.closedLoopY),
      residualLine: toPoints((s) => s.residualR),
    };
  }, [loopAnalysis.samples]);

  // First-order response curve across normalized t/tau in [0, 5] and real-time t in [0, 1200s]
  const firstOrderNormPoints = useMemo(() => {
    const W = 440;
    const H = 170;
    const padL = 38;
    const padR = 14;
    const padT = 14;
    const padB = 26;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;

    const mapX = (u: number) => padL + (u / 5) * innerW;
    const mapY = (y: number) => padT + (1 - y) * innerH;

    // Plot each system on real minutes scale [0, 45 min] so all 3 distinct tau curves separate clearly
    const tMaxSec = 2700; // 45 min
    const mapTimeX = (sec: number) => padL + (sec / tMaxSec) * innerW;

    const realCurves = FIRST_ORDER_SYSTEMS.map((sys) => {
      const pts: string[] = [];
      for (let i = 0; i <= 60; i++) {
        const sec = (i / 60) * tMaxSec;
        const val = 1 - Math.exp(-sec / sys.tauSec);
        pts.push(`${mapTimeX(sec).toFixed(1)},${mapY(val).toFixed(1)}`);
      }
      return { ...sys, points: pts.join(' ') };
    });

    const normPts: string[] = [];
    for (let i = 0; i <= 50; i++) {
      const u = (i / 50) * 5;
      normPts.push(`${mapX(u).toFixed(1)},${mapY(1 - Math.exp(-u)).toFixed(1)}`);
    }

    return { W, H, padL, padR, padT, padB, mapX, mapY, mapTimeX, realCurves, normPts: normPts.join(' ') };
  }, []);

  // Discrete chain SVG points
  const discreteGeom = useMemo(() => {
    const W = 440;
    const H = 170;
    const padL = 38;
    const padR = 14;
    const padT = 14;
    const padB = 26;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const maxN = Math.max(1, discreteResult.trajectory.length - 1);

    const vals = discreteResult.trajectory.map((d) => d.x);
    const minV = Math.min(-0.2, ...vals.filter((v) => Math.abs(v) < 50));
    const maxV = Math.max(1.4, ...vals.filter((v) => Math.abs(v) < 50));
    const ySpan = Math.max(0.5, maxV - minV);

    const mapX = (n: number) => padL + (n / maxN) * innerW;
    const mapY = (v: number) => {
      const clamped = Math.max(minV, Math.min(maxV, v));
      return padT + ((maxV - clamped) / ySpan) * innerH;
    };

    const points = discreteResult.trajectory
      .map((d) => `${mapX(d.n).toFixed(1)},${mapY(d.x).toFixed(1)}`)
      .join(' ');

    return { W, H, padL, padR, padT, padB, mapX, mapY, points, minV, maxV };
  }, [discreteResult]);

  return (
    <section
      aria-label="Ω1766 Living Zero Torus Kontroll- och Systemmodell"
      className={`bg-[#111620] border border-[#1E2636] rounded-md ${
        compact ? 'p-3 h-full flex flex-col min-h-0' : 'p-4 space-y-4'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#1E2636] shrink-0">
        <div>
          <h2 className="text-sm font-semibold text-slate-100 tracking-tight flex items-center gap-2">
            <Activity className="w-4 h-4 text-cyan-300" />
            <span>Ω1766 – Living Zero Torus · 3–6–9–12 Systemmodell</span>
          </h2>
          <p className="text-[11px] font-mono text-slate-400">
            1:a ordningens reglerteknik · Laplace/Bode · Diskret Schur-stabilitet · Verifierade SI-konstanter
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-1 bg-[#080B10] border border-[#1E2636] rounded p-0.5 text-[11px] font-mono">
            {SUB_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSubTab(tab.id)}
                className={`px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                  subTab === tab.id
                    ? 'bg-[#172234] text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={resetDefaults}
            title="Återställ standardparametrar"
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono text-slate-300 bg-[#080B10] border border-[#1E2636] rounded hover:border-cyan-500/50 hover:text-cyan-300 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Återställ</span>
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className={compact ? 'flex-1 min-h-0 overflow-y-auto pt-3 space-y-3 pr-0.5' : 'space-y-4'}>
        {/* ================= SUBTAB 1: CLOSED LOOP & 3-6-9-12 ================= */}
        {subTab === 'loop' && (
          <div className="space-y-3">
            {/* 3-6-9-12 Interactive Protocol Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
              {PROTOCOL_STEPS.map((item) => {
                const isSelected = activeProtocol === item.step;
                return (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => applyProtocolStep(item.step)}
                    className={`text-left p-2.5 rounded border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#152236] border-cyan-500/60 text-slate-100'
                        : 'bg-[#080B10] border-[#1E2636] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 font-mono text-[11px]">
                      <span className={isSelected ? 'text-cyan-300 font-semibold' : 'text-amber-300'}>
                        {item.step} · {item.title}
                      </span>
                      <span className="text-slate-500 text-[10px]">{item.symbol}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 mt-1 leading-snug">{item.desc}</div>
                  </button>
                );
              })}
            </div>

            {/* Controls + Live Chart */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              {/* Sliders Deck */}
              <div className="lg:col-span-4 bg-[#080B10] border border-[#1E2636] rounded p-3 space-y-3">
                <div className="flex items-center justify-between border-b border-[#1E2636] pb-1.5">
                  <span className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                    <Sliders className="w-3.5 h-3.5 text-cyan-300" />
                    <span>Regulator &amp; Störning</span>
                  </span>
                  <div className="flex items-center gap-1 text-[10px] font-mono">
                    <button
                      type="button"
                      onClick={() => setReferenceType('sine_8hz')}
                      className={`px-1.5 py-0.5 rounded border cursor-pointer ${
                        referenceType === 'sine_8hz'
                          ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                          : 'bg-[#111620] border-[#1E2636] text-slate-400'
                      }`}
                    >
                      8 Hz-ref
                    </button>
                    <button
                      type="button"
                      onClick={() => setReferenceType('step')}
                      className={`px-1.5 py-0.5 rounded border cursor-pointer ${
                        referenceType === 'step'
                          ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                          : 'bg-[#111620] border-[#1E2636] text-slate-400'
                      }`}
                    >
                      Steg r=1
                    </button>
                  </div>
                </div>

                {/* Tau */}
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-slate-300">Tidskonstant τ</span>
                    <span className="text-cyan-300 tabular-nums">{tauSec.toFixed(1)} s</span>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={15}
                    step={0.5}
                    value={tauSec}
                    onChange={(e) => setTauSec(Number(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </label>

                {/* Proportional gain K */}
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-slate-300">Regulatorförstärkning K</span>
                    <span
                      className={`tabular-nums ${
                        gainK > -1 ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {gainK.toFixed(2)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={-1.2}
                    max={12}
                    step={0.2}
                    value={gainK}
                    onChange={(e) => setGainK(Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </label>

                {/* Integral gain Ki */}
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-slate-300">Integrerande del Ki (R→0)</span>
                    <span className="text-fuchsia-300 tabular-nums">{integralKi.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={4}
                    step={0.1}
                    value={integralKi}
                    onChange={(e) => setIntegralKi(Number(e.target.value))}
                    className="w-full accent-fuchsia-400 cursor-pointer"
                  />
                </label>

                {/* Disturbance Amp */}
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-slate-300">Störning Δ (vid t = 8 s)</span>
                    <span className="text-amber-300 tabular-nums">
                      +{(disturbanceAmp * 100).toFixed(0)} %
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={0.5}
                    step={0.05}
                    value={disturbanceAmp}
                    onChange={(e) => setDisturbanceAmp(Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </label>

                {/* Block Formula Box */}
                <div className="bg-[#0B0E14] border border-[#1E2636] rounded p-2 text-[11px] font-mono text-slate-300 space-y-1">
                  <div>G(s) = 1 / (τs + 1) · L(s) = K·G(s)</div>
                  <div className="text-cyan-300">
                    T(s) = K / (τs + 1 + K) {integralKi > 0 ? '+ Ki/s (PI)' : '(ren P)'}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {integralKi === 0
                      ? `Obs: Ren P-loop ger stationär residual 1/(1+K) = ${(loopAnalysis.steadyStateResidual * 100).toFixed(1)} % vid konstant störning.`
                      : 'Integrerande återkoppling (Ki > 0) eliminerar kvarvarande konstant avvikelse (R → 0).'}
                  </div>
                </div>
              </div>

              {/* SVG Time-Domain Simulation + Laplace/Bode Strip */}
              <div className="lg:col-span-8 bg-[#080B10] border border-[#1E2636] rounded p-3 flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-100">
                    Simulering – Störning (t = 8 s) och Återhämtning
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-[10px] font-mono">
                    <span className="text-cyan-300">— Referens r(t)</span>
                    <span className="text-amber-400">- - Utan återkoppling</span>
                    <span className="text-fuchsia-400">— Med återkoppling</span>
                    <span className="text-emerald-400">— Residual R(t)</span>
                  </div>
                </div>

                <div className="w-full overflow-x-auto bg-[#06090F] border border-[#1E2636] rounded p-1.5">
                  <svg
                    viewBox={`0 0 ${chartGeom.W} ${chartGeom.H}`}
                    className="w-full h-[215px] min-w-[460px]"
                    role="img"
                    aria-label="Störning och återhämtning i sluten återkopplingsloop"
                  >
                    {/* Horizontal gridlines */}
                    {[0, 0.5, 1.0, 1.4].map((yv) => {
                      const py = chartGeom.mapY(yv);
                      return (
                        <g key={yv}>
                          <line
                            x1={chartGeom.padL}
                            y1={py}
                            x2={chartGeom.W - chartGeom.padR}
                            y2={py}
                            stroke={yv === 0 ? '#334155' : '#1E2636'}
                            strokeWidth={yv === 0 ? 1.2 : 0.8}
                          />
                          <text
                            x={chartGeom.padL - 6}
                            y={py + 3}
                            textAnchor="end"
                            fill="#94A3B8"
                            fontSize="10"
                            fontFamily="monospace"
                          >
                            {yv.toFixed(1)}
                          </text>
                        </g>
                      );
                    })}

                    {/* X-axis ticks */}
                    {[0, 5, 10, 15, 20, 25, 30].map((tv) => {
                      const px = chartGeom.mapX(tv);
                      return (
                        <g key={tv}>
                          <line
                            x1={px}
                            y1={chartGeom.padT}
                            x2={px}
                            y2={chartGeom.H - chartGeom.padB}
                            stroke="#161D2B"
                            strokeWidth={0.8}
                          />
                          <text
                            x={px}
                            y={chartGeom.H - 8}
                            textAnchor="middle"
                            fill="#94A3B8"
                            fontSize="10"
                            fontFamily="monospace"
                          >
                            {tv}s
                          </text>
                        </g>
                      );
                    })}

                    {/* Disturbance vertical marker at t = 8 s */}
                    <line
                      x1={chartGeom.mapX(8)}
                      y1={chartGeom.padT}
                      x2={chartGeom.mapX(8)}
                      y2={chartGeom.H - chartGeom.padB}
                      stroke="#F59E0B"
                      strokeDasharray="4 3"
                      strokeWidth={1.2}
                    />
                    <text
                      x={chartGeom.mapX(8) + 5}
                      y={chartGeom.padT + 11}
                      fill="#FBBF24"
                      fontSize="10"
                      fontFamily="monospace"
                    >
                      Störning Δ (+{(disturbanceAmp * 100).toFixed(0)}%)
                    </text>

                    {/* Series */}
                    <polyline
                      fill="none"
                      stroke="#22D3EE"
                      strokeWidth={1.8}
                      points={chartGeom.refLine}
                    />
                    <polyline
                      fill="none"
                      stroke="#F59E0B"
                      strokeWidth={1.6}
                      strokeDasharray="5 3"
                      points={chartGeom.openLine}
                    />
                    <polyline
                      fill="none"
                      stroke="#E879F9"
                      strokeWidth={2.1}
                      points={chartGeom.closedLine}
                    />
                    <polyline
                      fill="none"
                      stroke="#10B981"
                      strokeWidth={1.7}
                      points={chartGeom.residualLine}
                    />
                  </svg>
                </div>

                {/* Laplace / Bode Stability Telemetry Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono tabular-nums">
                  <div className="bg-[#0B0E14] border border-[#1E2636] rounded px-2.5 py-1.5">
                    <div className="text-[10px] text-slate-400">STABILITET (LAPLACE)</div>
                    <div
                      className={`font-semibold mt-0.5 ${
                        loopAnalysis.isStable ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {loopAnalysis.isStable ? '● STABIL' : '▲ INSTABIL (K ≤ -1)'}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      Re(pol) = {loopAnalysis.poleReal.toFixed(2)} s⁻¹
                    </div>
                  </div>
                  <div className="bg-[#0B0E14] border border-[#1E2636] rounded px-2.5 py-1.5">
                    <div className="text-[10px] text-slate-400">BANDBREDD ω_c (-3 dB)</div>
                    <div className="text-cyan-300 font-semibold mt-0.5">
                      {loopAnalysis.bandwidthRadSec.toFixed(2)} rad/s
                    </div>
                    <div className="text-[10px] text-slate-500">ω_c = (1 + K) / τ</div>
                  </div>
                  <div className="bg-[#0B0E14] border border-[#1E2636] rounded px-2.5 py-1.5">
                    <div className="text-[10px] text-slate-400">FASMARGINAL φ_m</div>
                    <div className="text-emerald-400 font-semibold mt-0.5">
                      {loopAnalysis.phaseMarginDeg.toFixed(1)}°
                    </div>
                    <div className="text-[10px] text-slate-500">Mål: &gt; 45° (robust)</div>
                  </div>
                  <div className="bg-[#0B0E14] border border-[#1E2636] rounded px-2.5 py-1.5">
                    <div className="text-[10px] text-slate-400">GAINMARGINAL</div>
                    <div className="text-slate-100 font-semibold mt-0.5">
                      {loopAnalysis.gainMarginDb}
                    </div>
                    <div className="text-[10px] text-slate-500">1:a ordn. fas ≥ -90°</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Evaluation Metrics Table (Utvärdering - Mått) */}
            <div className="border border-[#1E2636] rounded overflow-x-auto bg-[#080B10]">
              <table className="w-full text-left border-collapse text-[11px] font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-[#1E2636] bg-[#0B0E14] text-slate-400">
                    <th className="py-2 px-3">Utvärderingsmått</th>
                    <th className="py-2 px-3">Definition</th>
                    <th className="py-2 px-3">Sluten loop (aktiv)</th>
                    <th className="py-2 px-3">Utan återkoppling</th>
                    <th className="py-2 px-3">Mål</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2636]">
                  <tr>
                    <td className="py-1.5 px-3 text-slate-100">Residual (RMS)</td>
                    <td className="py-1.5 px-3 text-slate-400">√(1/T ∫ R²(t) dt)</td>
                    <td className="py-1.5 px-3 text-emerald-400 font-semibold">
                      {loopAnalysis.rmsResidualClosed.toFixed(4)}
                    </td>
                    <td className="py-1.5 px-3 text-amber-300">
                      {loopAnalysis.rmsResidualOpen.toFixed(4)}
                    </td>
                    <td className="py-1.5 px-3 text-slate-300">≤ ε (≈ 0)</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 text-slate-100">Återhämtningstid t_set</td>
                    <td className="py-1.5 px-3 text-slate-400">Tid efter Δ till ±5 %</td>
                    <td className="py-1.5 px-3 text-cyan-300 font-semibold">
                      {loopAnalysis.settlingTimeSec !== null
                        ? `${loopAnalysis.settlingTimeSec.toFixed(2)} s`
                        : '> 22 s (ej inom ±5 %)'}
                    </td>
                    <td className="py-1.5 px-3 text-slate-500">Återhämtar ej</td>
                    <td className="py-1.5 px-3 text-slate-300">Så kort som möjligt</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 text-slate-100">Översläng (%)</td>
                    <td className="py-1.5 px-3 text-slate-400">((y_max - r) / r) · 100</td>
                    <td
                      className={`py-1.5 px-3 font-semibold ${
                        loopAnalysis.overshootPct < 5 ? 'text-emerald-400' : 'text-amber-300'
                      }`}
                    >
                      {loopAnalysis.overshootPct.toFixed(2)} %
                    </td>
                    <td className="py-1.5 px-3 text-amber-300">
                      {(disturbanceAmp * 100).toFixed(1)} % (kvarstår)
                    </td>
                    <td className="py-1.5 px-3 text-slate-300">&lt; 5 %</td>
                  </tr>
                  <tr>
                    <td className="py-1.5 px-3 text-slate-100">Energibalans &amp; Entropi</td>
                    <td className="py-1.5 px-3 text-slate-400">P_in − P_out · ΔS_tot</td>
                    <td className="py-1.5 px-3 text-emerald-400">Balanserad · ΔS_tot ≥ 0</td>
                    <td className="py-1.5 px-3 text-slate-400">Driftackumulering</td>
                    <td className="py-1.5 px-3 text-slate-300">Termodynamisk 2:a huvudsats</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= SUBTAB 2: FIRST-ORDER & DISCRETE CHAIN ================= */}
        {subTab === 'response' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
            {/* First-Order Step Response */}
            <div className="bg-[#080B10] border border-[#1E2636] rounded p-3 space-y-2.5">
              <div className="flex items-center justify-between border-b border-[#1E2636] pb-1.5">
                <span className="text-xs font-semibold text-slate-100">
                  Första ordningens respons · X(t) = X_max(1 − e^(−t/τ))
                </span>
                <span className="text-[10px] font-mono text-cyan-300">t_95% ≈ 3τ</span>
              </div>

              <div className="bg-[#06090F] border border-[#1E2636] rounded p-1.5">
                <svg
                  viewBox={`0 0 ${firstOrderNormPoints.W} ${firstOrderNormPoints.H}`}
                  className="w-full h-[170px]"
                  role="img"
                  aria-label="Första ordningens stegsvar för digitalt, termiskt och biologiskt system"
                >
                  {[0, 0.5, 0.632, 0.95, 1.0].map((yv) => {
                    const py = firstOrderNormPoints.mapY(yv);
                    return (
                      <g key={yv}>
                        <line
                          x1={firstOrderNormPoints.padL}
                          y1={py}
                          x2={firstOrderNormPoints.W - firstOrderNormPoints.padR}
                          y2={py}
                          stroke={yv === 0.95 ? '#334155' : '#182030'}
                          strokeDasharray={yv === 0.95 ? '3 3' : undefined}
                          strokeWidth={0.9}
                        />
                        <text
                          x={firstOrderNormPoints.padL - 5}
                          y={py + 3}
                          textAnchor="end"
                          fill="#94A3B8"
                          fontSize="9"
                          fontFamily="monospace"
                        >
                          {yv === 0.632 ? '63%' : yv === 0.95 ? '95%' : `${(yv * 100).toFixed(0)}%`}
                        </text>
                      </g>
                    );
                  })}

                  {[0, 10, 20, 30, 45].map((mins) => {
                    const px = firstOrderNormPoints.mapTimeX(mins * 60);
                    return (
                      <text
                        key={mins}
                        x={px}
                        y={firstOrderNormPoints.H - 7}
                        textAnchor="middle"
                        fill="#94A3B8"
                        fontSize="9"
                        fontFamily="monospace"
                      >
                        {mins}m
                      </text>
                    );
                  })}

                  {firstOrderNormPoints.realCurves.map((curve) => (
                    <polyline
                      key={curve.id}
                      fill="none"
                      stroke={curve.color}
                      strokeWidth={2}
                      points={curve.points}
                    />
                  ))}
                </svg>
              </div>

              <div className="border border-[#1E2636] rounded overflow-hidden">
                <table className="w-full text-left text-[11px] font-mono tabular-nums">
                  <thead className="bg-[#0B0E14] text-slate-400 border-b border-[#1E2636]">
                    <tr>
                      <th className="py-1.5 px-2.5">System</th>
                      <th className="py-1.5 px-2.5">τ (tidskonstant)</th>
                      <th className="py-1.5 px-2.5">t_95% ≈ 3τ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1E2636]">
                    {FIRST_ORDER_SYSTEMS.map((sys) => (
                      <tr key={sys.id}>
                        <td className="py-1.5 px-2.5 flex items-center gap-2 text-slate-100">
                          <span
                            className="inline-block w-2.5 h-2.5 rounded-sm shrink-0"
                            style={{ backgroundColor: sys.color }}
                          />
                          <span>{sys.label}</span>
                        </td>
                        <td className="py-1.5 px-2.5 text-slate-300">{sys.tauDisplay}</td>
                        <td className="py-1.5 px-2.5 text-cyan-300">{sys.t95Display}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Discrete System Chain & Schur Stability */}
            <div className="bg-[#080B10] border border-[#1E2636] rounded p-3 space-y-2.5">
              <div className="flex items-center justify-between border-b border-[#1E2636] pb-1.5">
                <span className="text-xs font-semibold text-slate-100 flex items-center gap-1.5">
                  <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Systemkedja (Diskret) · Schur-stabilitet</span>
                </span>
                <span
                  className={`text-[11px] font-mono font-semibold tabular-nums ${
                    discreteResult.schurStable ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {discreteResult.schurStable ? '● |a − bK| < 1' : '▲ INSTABIL |a − bK| ≥ 1'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2 text-[11px] font-mono">
                <label className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">a</span>
                    <span className="text-cyan-300 tabular-nums">{discA.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.2}
                    max={1.4}
                    step={0.02}
                    value={discA}
                    onChange={(e) => setDiscA(Number(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">b</span>
                    <span className="text-emerald-400 tabular-nums">{discB.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1.2}
                    step={0.05}
                    value={discB}
                    onChange={(e) => setDiscB(Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                </label>
                <label className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-400">K</span>
                    <span className="text-amber-300 tabular-nums">{discK.toFixed(2)}</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={3.0}
                    step={0.05}
                    value={discK}
                    onChange={(e) => setDiscK(Number(e.target.value))}
                    className="w-full accent-amber-400 cursor-pointer"
                  />
                </label>
              </div>

              <div className="bg-[#06090F] border border-[#1E2636] rounded p-1.5">
                <svg
                  viewBox={`0 0 ${discreteGeom.W} ${discreteGeom.H}`}
                  className="w-full h-[145px]"
                  role="img"
                  aria-label="Diskret återkopplingskedja över 20 steg"
                >
                  {/* Reference line r = 1.0 */}
                  <line
                    x1={discreteGeom.padL}
                    y1={discreteGeom.mapY(1.0)}
                    x2={discreteGeom.W - discreteGeom.padR}
                    y2={discreteGeom.mapY(1.0)}
                    stroke="#22D3EE"
                    strokeDasharray="4 3"
                    strokeWidth={1}
                  />
                  <text
                    x={discreteGeom.padL - 5}
                    y={discreteGeom.mapY(1.0) + 3}
                    textAnchor="end"
                    fill="#22D3EE"
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    r=1
                  </text>

                  <polyline
                    fill="none"
                    stroke={discreteResult.schurStable ? '#10B981' : '#FB7185'}
                    strokeWidth={1.8}
                    points={discreteGeom.points}
                  />
                  {discreteResult.trajectory.map((pt) => (
                    <circle
                      key={pt.n}
                      cx={discreteGeom.mapX(pt.n)}
                      cy={discreteGeom.mapY(pt.x)}
                      r={2.5}
                      fill={discreteResult.schurStable ? '#34D399' : '#FB7185'}
                    />
                  ))}
                  {[0, 5, 10, 15, 20].map((step) => (
                    <text
                      key={step}
                      x={discreteGeom.mapX(step)}
                      y={discreteGeom.H - 6}
                      textAnchor="middle"
                      fill="#94A3B8"
                      fontSize="9"
                      fontFamily="monospace"
                    >
                      n={step}
                    </text>
                  ))}
                </svg>
              </div>

              <div className="bg-[#0B0E14] border border-[#1E2636] rounded px-2.5 py-2 text-[11px] font-mono flex flex-wrap items-center justify-between gap-2 tabular-nums">
                <span className="text-slate-300">x_(n+1) = a·x_n + b·K(r_n − x_n)</span>
                <span
                  className={
                    discreteResult.schurStable ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'
                  }
                >
                  pol z = a − bK = {discreteResult.closedLoopPole.toFixed(3)} (|z| ={' '}
                  {Math.abs(discreteResult.closedLoopPole).toFixed(3)})
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ================= SUBTAB 3: CONSTANTS, FORMULA AUDIT & POSTER ================= */}
        {subTab === 'constants_poster' && (
          <div className="space-y-3">
            {/* Live SI Core Constants + Tripp-Trapp-Trull-Torus */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
              <div className="bg-[#080B10] border border-[#1E2636] rounded p-3 space-y-2">
                <div className="text-xs font-semibold text-slate-100 border-b border-[#1E2636] pb-1.5">
                  Kärnkonstanter &amp; Vågfunktion (vid aktiv f = {wave.freqHz.toFixed(3)} Hz)
                </div>
                <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px] font-mono tabular-nums">
                  <div className="text-slate-400">Φ (Gyllene snittet)</div>
                  <div className="text-amber-300">{CORE_PHYSICAL_CONSTANTS.phi.toFixed(10)}</div>
                  <div className="text-slate-400">Period T = 1 / f</div>
                  <div className="text-cyan-300">
                    {wave.periodSec.toFixed(4)} s ({wave.periodMs.toFixed(1)} ms)
                  </div>
                  <div className="text-slate-400">Vinkelfrekvens ω = 2πf</div>
                  <div className="text-cyan-300">{wave.omegaRadSec.toFixed(3)} rad/s</div>
                  <div className="text-slate-400">Våglängd λ = c / f</div>
                  <div className="text-emerald-400">{wave.wavelengthM.toExponential(4)} m</div>
                  <div className="text-slate-400">Vågtal k = 2π / λ</div>
                  <div className="text-slate-200">{wave.waveNumberRadM.toExponential(4)} rad/m</div>
                  <div className="text-slate-400">Fotonenergi E = h·f</div>
                  <div className="text-emerald-400">{wave.photonEnergyJ.toExponential(4)} J</div>
                  <div className="text-slate-400">Ekv. massa m = E / c²</div>
                  <div className="text-slate-200">{wave.equivMassKg.toExponential(4)} kg</div>
                  <div className="text-slate-400">c (SI exakt)</div>
                  <div className="text-slate-300">2.99792458 × 10⁸ m/s</div>
                </div>
              </div>

              <div className="bg-[#080B10] border border-[#1E2636] rounded p-3 space-y-2">
                <div className="text-xs font-semibold text-slate-100 border-b border-[#1E2636] pb-1.5">
                  Tripp – Trapp – Trull – Torus (Konceptuell mappning)
                </div>
                <div className="grid grid-cols-2 gap-2 text-[11px]">
                  <div className="bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                    <div className="font-mono text-amber-300 font-semibold">Tripp (Φ)</div>
                    <div className="text-slate-300 mt-0.5">Amplitud / proportion (1.618)</div>
                  </div>
                  <div className="bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                    <div className="font-mono text-cyan-300 font-semibold">Trapp (f)</div>
                    <div className="text-slate-300 mt-0.5">Oscillation (8.0 Hz, 125 ms)</div>
                  </div>
                  <div className="bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                    <div className="font-mono text-fuchsia-300 font-semibold">Trull</div>
                    <div className="text-slate-300 mt-0.5">Spiral / ackumulation &amp; minne</div>
                  </div>
                  <div className="bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                    <div className="font-mono text-emerald-400 font-semibold">Torus</div>
                    <div className="text-slate-300 mt-0.5">Sluten feedback, återhämtning R→0</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Formula Audit Table */}
            <div className="border border-[#1E2636] rounded overflow-x-auto bg-[#080B10]">
              <div className="px-3 py-2 border-b border-[#1E2636] bg-[#0B0E14] flex items-center gap-2 text-xs font-semibold text-slate-100">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Matematisk &amp; Typografisk Formelrevision av Planscherna</span>
              </div>
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="border-b border-[#1E2636] text-slate-400 font-mono">
                    <th className="py-1.5 px-3">Post</th>
                    <th className="py-1.5 px-3">Status</th>
                    <th className="py-1.5 px-3">Text i bild</th>
                    <th className="py-1.5 px-3">Verifierad / Korrigerad formel</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2636]">
                  {GRAPHIC_FORMULA_AUDIT.map((item) => (
                    <tr key={item.id} className="align-top">
                      <td className="py-2 px-3 font-medium text-slate-100">{item.label}</td>
                      <td className="py-2 px-3 font-mono whitespace-nowrap">
                        <span
                          className={
                            item.status === 'KORRIGERAD' ? 'text-amber-300' : 'text-emerald-400'
                          }
                        >
                          {item.status === 'KORRIGERAD' ? '▲ KORRIGERAD' : '● VERIFIERAD'}
                        </span>
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-400">{item.graphicText}</td>
                      <td className="py-2 px-3 space-y-0.5">
                        <div className="font-mono text-cyan-300">{item.verifiedFormula}</div>
                        <div className="text-slate-400 text-[10px] leading-snug">{item.note}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Embedded Reference Poster */}
            <div className="bg-[#080B10] border border-[#1E2636] rounded p-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-slate-200 flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-cyan-300" />
                  <span>Referensplansch · Ω1766 Living Zero Torus (3–6–9–12 Systemmodell)</span>
                </span>
                <button
                  type="button"
                  onClick={() => setPosterZoom((z) => !z)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#111620] border border-[#1E2636] text-slate-200 hover:border-cyan-500/50 cursor-pointer"
                >
                  {posterZoom ? <ZoomOut className="w-3 h-3" /> : <ZoomIn className="w-3 h-3" />}
                  <span>{posterZoom ? 'Passa in' : 'Zooma 1:1'}</span>
                </button>
              </div>
              <div className="overflow-auto bg-[#06090F] border border-[#1E2636] rounded p-2 flex justify-center max-h-[540px]">
                <img
                  src={LIVING_ZERO_POSTER_URL}
                  alt="Ω1766 Living Zero Torus – 3–6–9–12 Systemmodell"
                  referrerPolicy="no-referrer"
                  className={
                    posterZoom
                      ? 'max-w-none w-[1240px] h-auto rounded'
                      : 'max-w-full max-h-[500px] object-contain rounded'
                  }
                />
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
