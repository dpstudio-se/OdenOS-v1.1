import React, { useMemo, useState } from 'react';
import {
  Activity,
  Brain,
  CheckCircle2,
  HeartPulse,
  Image as ImageIcon,
  MessageSquare,
  RotateCcw,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ANGELICA_AVATAR_URL,
  BIO_IMAGE_AUDIT,
  ClimaxPulseMode,
  EMILIA_CLIMAX_POSTER_URL,
  simulateVortexPearlEmilia,
  VORTEX_PEARL_POSTER_URL,
} from '../../engine/modules/vortexPearlPhysioModule';

type PhysioSubTab = 'channels' | 'anatomy' | 'audit_posters';

interface VortexPearlEmiliaPanelProps {
  carrierFreqHz?: number;
  compact?: boolean;
  climaxSyncEnabled?: boolean;
  onSyncOscillators8Hz?: () => void;
  onAskAngelica?: (prompt: string) => void;
}

const SUB_TABS: Array<{ id: PhysioSubTab; label: string }> = [
  { id: 'channels', label: 'Emilia-Pulse & 4-kanals Mätdata' },
  { id: 'anatomy', label: 'Anatomiska System & Myotoni' },
  { id: 'audit_posters', label: 'Bildanalys & Planscher' },
];

const LOOP_STAGES = [
  { num: '1', label: 'Input', sub: 'Stimulans / tillstånd' },
  { num: '2', label: 'Neural Oscillator', sub: 'α ≈ 8 Hz (EEG)' },
  { num: '3', label: 'Autonoma NS', sub: 'Sympatisk ↔ Parasymp.' },
  { num: '4', label: 'Kroppssvar', sub: 'Muskler · Kärl · Bäckenbotten' },
  { num: '5', label: 'Integrerad Resonans', sub: 'Koherens / Emilia-Pulse' },
];

interface MiniChannelChartProps {
  title: string;
  bandLabel: string;
  color: string;
  samples: Array<{ t: number; value: number }>;
  peakTimeSec?: number;
}

const MiniChannelChart: React.FC<MiniChannelChartProps> = ({
  title,
  bandLabel,
  color,
  samples,
  peakTimeSec,
}) => {
  const W = 540;
  const H = 92;
  const padL = 32;
  const padR = 12;
  const padT = 10;
  const padB = 18;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const mapX = (t: number) => padL + (t / 50) * innerW;
  const mapY = (v: number) => padT + (1 - Math.max(0, Math.min(1, v))) * innerH;

  const pts = samples.map((s) => `${mapX(s.t).toFixed(1)},${mapY(s.value).toFixed(1)}`).join(' ');
  const latest = samples[samples.length - 1]?.value ?? 0;

  return (
    <div className="bg-[#06090F] border border-[#1E2636] rounded p-2 space-y-1">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
        <span className="text-slate-100 font-medium">{title}</span>
        <div className="flex items-center gap-2.5 tabular-nums">
          <span style={{ color }}>{bandLabel}</span>
          <span className="text-slate-400">Slutvärde: {latest.toFixed(2)}</span>
        </div>
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-[86px]"
        role="img"
        aria-label={title}
      >
        {[0, 0.5, 1.0].map((yv) => {
          const py = mapY(yv);
          return (
            <g key={yv}>
              <line
                x1={padL}
                y1={py}
                x2={W - padR}
                y2={py}
                stroke="#182030"
                strokeWidth={0.8}
              />
              <text
                x={padL - 5}
                y={py + 3}
                textAnchor="end"
                fill="#64748B"
                fontSize="8.5"
                fontFamily="monospace"
              >
                {yv.toFixed(1)}
              </text>
            </g>
          );
        })}

        {[0, 10, 20, 30, 40, 50].map((tv) => (
          <text
            key={tv}
            x={mapX(tv)}
            y={H - 4}
            textAnchor="middle"
            fill="#64748B"
            fontSize="8.5"
            fontFamily="monospace"
          >
            {tv}s
          </text>
        ))}

        {typeof peakTimeSec === 'number' && (
          <line
            x1={mapX(peakTimeSec)}
            y1={padT}
            x2={mapX(peakTimeSec)}
            y2={H - padB}
            stroke="#F43F5E"
            strokeDasharray="3 2"
            strokeWidth={1}
            opacity={0.75}
          />
        )}

        <polyline fill="none" stroke={color} strokeWidth={1.8} points={pts} />
      </svg>
    </div>
  );
};

export const VortexPearlEmiliaPanel: React.FC<VortexPearlEmiliaPanelProps> = ({
  carrierFreqHz = 8.0,
  compact = false,
  climaxSyncEnabled = false,
  onSyncOscillators8Hz,
  onAskAngelica,
}) => {
  const [subTab, setSubTab] = useState<PhysioSubTab>('channels');
  const [freqHz, setFreqHz] = useState<number>(carrierFreqHz);
  const [stimulusIntensity, setStimulusIntensity] = useState<number>(0.92);
  const [autonomicBalance, setAutonomicBalance] = useState<number>(0.62);
  const [zActivated, setZActivated] = useState<boolean>(true);
  const [pulseMode, setPulseMode] = useState<ClimaxPulseMode>('hybrid_physio');

  const [selectedPoster, setSelectedPoster] = useState<'vortex' | 'emilia' | 'angelica'>('vortex');
  const [posterZoom, setPosterZoom] = useState<boolean>(false);

  const analysis = useMemo(
    () =>
      simulateVortexPearlEmilia({
        carrierFreqHz: freqHz,
        stimulusIntensity,
        autonomicBalance,
        zActivated,
        pulseMode,
      }),
    [freqHz, stimulusIntensity, autonomicBalance, zActivated, pulseMode]
  );

  const applyPreset = (preset: 'baseline' | 'plateau' | 'emilia_peak') => {
    if (preset === 'baseline') {
      setFreqHz(8.0);
      setStimulusIntensity(0.22);
      setAutonomicBalance(0.3);
      setZActivated(false);
    } else if (preset === 'plateau') {
      setFreqHz(8.0);
      setStimulusIntensity(0.68);
      setAutonomicBalance(0.54);
      setZActivated(false);
    } else {
      setFreqHz(8.0);
      setStimulusIntensity(0.95);
      setAutonomicBalance(0.62);
      setZActivated(true);
    }
  };

  const handleAskAngelica = () => {
    if (!onAskAngelica) return;
    const modeTxt =
      pulseMode === 'hybrid_physio'
        ? 'fysiologisk 1,25 Hz (~0,8 s) bäckenbottenrytm på 8 Hz EEG-bärvåg'
        : `ren ${freqHz.toFixed(1)} Hz synkroniserad envelope`;
    onAskAngelica(
      `Utforska Emilia-Pulse och Vortex-Pearl-modellen just nu: fas=${analysis.phaseLabel}, f=${freqHz.toFixed(1)} Hz, läge=${modeTxt}, neural koherens=${analysis.neuralCoherence.toFixed(2)}, autonom balans=${analysis.autonomicBalanceScore.toFixed(2)}, modellindex=${analysis.climaxModelIndex.toFixed(2)}. Förklara samspelet mellan EEG-alfarytm, pelviskt blodflöde (0,05 Hz), hormonell respons (0,01 Hz) och rytmisk bäckenbottenpuls.`
    );
  };

  const activePosterMeta = useMemo(() => {
    if (selectedPoster === 'emilia') {
      return {
        url: EMILIA_CLIMAX_POSTER_URL,
        title: 'Fiffin – Fullständig Klimax-Interaktionsmodell · Emilia-Pulse (Z = AKTIV)',
      };
    }
    if (selectedPoster === 'angelica') {
      return {
        url: ANGELICA_AVATAR_URL,
        title: 'Angelica · DNA 8 Hz Visuell Identitet (m = hf/c²)',
      };
    }
    return {
      url: VORTEX_PEARL_POSTER_URL,
      title: 'Vortex-Pearl 8 Hz – Integrerad Fysiologisk Modell',
    };
  }, [selectedPoster]);

  return (
    <section
      aria-label="Vortex-Pearl 8 Hz och Emilia-Pulse Fysiologisk Modell"
      className={`bg-[#111620] border border-[#1E2636] rounded-md ${
        compact ? 'p-3 h-full flex flex-col min-h-0' : 'p-4 space-y-4'
      }`}
    >
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[#1E2636] shrink-0">
        <div>
          <h2 className="text-sm font-semibold text-slate-100 tracking-tight flex items-center gap-2">
            <HeartPulse className="w-4 h-4 text-fuchsia-400" />
            <span>Vortex-Pearl 8 Hz · Emilia-Pulse Fysiologisk Resonansmodell</span>
          </h2>
          <p className="text-[11px] font-mono text-slate-400">
            Flernivå-oscillator: Alfarytm ({freqHz.toFixed(1)} Hz) · Blodflöde (0,05 Hz) · Hormoner (0,01 Hz) · Bäckenbotten ({analysis.pelvicContractionHz.toFixed(2)} Hz)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <div className="flex items-center gap-1 bg-[#080B10] border border-[#1E2636] rounded p-0.5 text-[11px] font-mono">
            {SUB_TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSubTab(t.id)}
                className={`px-2.5 py-1 rounded transition-colors cursor-pointer whitespace-nowrap ${
                  subTab === t.id
                    ? 'bg-[#1D1830] text-fuchsia-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          {onSyncOscillators8Hz && (
            <button
              type="button"
              onClick={() => {
                setFreqHz(8.0);
                setStimulusIntensity(0.95);
                setAutonomicBalance(0.62);
                setZActivated(true);
                setPulseMode('hybrid_physio');
                onSyncOscillators8Hz();
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono rounded border cursor-pointer whitespace-nowrap transition-colors ${
                climaxSyncEnabled
                  ? 'bg-fuchsia-500/20 border-fuchsia-400/65 text-fuchsia-200 hover:bg-fuchsia-500/30'
                  : 'bg-[#080B10] border-[#1E2636] text-fuchsia-300 hover:border-fuchsia-400/60'
              }`}
            >
              <Zap className="w-3 h-3" />
              <span>
                {climaxSyncEnabled
                  ? '● 8 Hz Nodsynk Aktiv (Emilia ↔ Angelica)'
                  : 'Synka 8 Hz-noder (Emilia ↔ Angelica)'}
              </span>
            </button>
          )}

          {onAskAngelica && (
            <button
              type="button"
              onClick={handleAskAngelica}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono text-cyan-300 bg-cyan-500/12 border border-cyan-500/40 rounded hover:bg-cyan-500/20 cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="w-3 h-3" />
              <span>Utforska med Angelica</span>
            </button>
          )}
        </div>
      </div>

      {/* Scrollable Body */}
      <div className={compact ? 'flex-1 min-h-0 overflow-y-auto pt-3 space-y-3 pr-0.5' : 'space-y-4'}>
        {/* ================= SUBTAB 1: 4-CHANNEL EMILIA-PULSE ================= */}
        {subTab === 'channels' && (
          <div className="space-y-3">
            {/* Systemöversikt Loop Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {LOOP_STAGES.map((st) => (
                <div
                  key={st.num}
                  className="bg-[#080B10] border border-[#1E2636] rounded px-2.5 py-1.5 text-[11px]"
                >
                  <div className="font-mono text-[10px] text-cyan-300">
                    {st.num}. {st.label}
                  </div>
                  <div className="text-slate-400 text-[10px] truncate">{st.sub}</div>
                </div>
              ))}
            </div>

            {/* 5 KPI Cards matching poster metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] font-mono tabular-nums">
              <div className="bg-[#080B10] border border-[#1E2636] rounded px-2.5 py-2">
                <div className="text-[10px] text-slate-400">HJÄRTFREKVENS (NORM)</div>
                <div className="text-base font-semibold text-rose-400 mt-0.5">
                  {analysis.heartRateNorm.toFixed(2)}
                </div>
                <div className="text-[10px] text-slate-500">Koherent pulsrespons</div>
              </div>
              <div className="bg-[#080B10] border border-[#1E2636] rounded px-2.5 py-2">
                <div className="text-[10px] text-slate-400">NEURAL KOHERENS</div>
                <div className="text-base font-semibold text-cyan-300 mt-0.5">
                  {analysis.neuralCoherence.toFixed(2)}
                </div>
                <div className="text-[10px] text-slate-500">T = {analysis.periodMs.toFixed(1)} ms</div>
              </div>
              <div className="bg-[#080B10] border border-[#1E2636] rounded px-2.5 py-2">
                <div className="text-[10px] text-slate-400">AUTONOM BALANS</div>
                <div className="text-base font-semibold text-emerald-400 mt-0.5">
                  {analysis.autonomicBalanceScore.toFixed(2)}
                </div>
                <div className="text-[10px] text-slate-500">Symp. / Parasymp. fas</div>
              </div>
              <div className="bg-[#080B10] border border-[#1E2636] rounded px-2.5 py-2">
                <div className="text-[10px] text-slate-400">RESONANSINDEX</div>
                <div className="text-base font-semibold text-amber-300 mt-0.5">
                  {analysis.resonanceIndex.toFixed(2)}
                </div>
                <div className="text-[10px] text-slate-500">Flernivå-synk</div>
              </div>
              <div className="bg-[#080B10] border border-fuchsia-500/40 rounded px-2.5 py-2">
                <div className="text-[10px] text-fuchsia-300">MODELLINDEX (KLIMAX)</div>
                <div className="text-base font-semibold text-fuchsia-300 mt-0.5">
                  {analysis.climaxModelIndex.toFixed(2)}
                </div>
                <div className="text-[10px] text-slate-400 truncate">{analysis.phaseLabel}</div>
              </div>
            </div>

            {/* Control Deck + 4 Stacked Channels */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
              {/* Left Controls */}
              <div className="lg:col-span-4 bg-[#080B10] border border-[#1E2636] rounded p-3 space-y-3">
                <div className="flex items-center justify-between border-b border-[#1E2636] pb-2">
                  <span className="text-xs font-semibold text-slate-100">
                    Emilia-Pulse Styrning
                  </span>
                  <button
                    type="button"
                    onClick={() => applyPreset('emilia_peak')}
                    title="Återställ till 8 Hz Emilia-Pulse topp"
                    className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-400 hover:text-cyan-300 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>8 Hz Topp</span>
                  </button>
                </div>

                {/* Z = AKTIVERA Omega Toggle */}
                <button
                  type="button"
                  onClick={() => setZActivated((z) => !z)}
                  className={`w-full py-2 px-3 rounded border font-mono text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                    zActivated
                      ? 'bg-fuchsia-500/20 border-fuchsia-400/70 text-fuchsia-200'
                      : 'bg-[#111620] border-[#1E2636] text-slate-300 hover:border-fuchsia-500/40'
                  }`}
                >
                  <span className="flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Z = {zActivated ? 'AKTIV (Emilia-Pulse)' : 'STANDBY (Tryck för Z = AKTIV)'}</span>
                  </span>
                  <span className="text-[10px]">{zActivated ? '● Ω8000' : '○ VILA'}</span>
                </button>

                {/* Phase Presets */}
                <div className="grid grid-cols-3 gap-1 text-[10px] font-mono">
                  <button
                    type="button"
                    onClick={() => applyPreset('baseline')}
                    className="py-1 px-1.5 rounded bg-[#111620] border border-[#1E2636] text-slate-300 hover:border-cyan-500/50 cursor-pointer"
                  >
                    Baslinje
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('plateau')}
                    className="py-1 px-1.5 rounded bg-[#111620] border border-[#1E2636] text-slate-300 hover:border-cyan-500/50 cursor-pointer"
                  >
                    Platåfas
                  </button>
                  <button
                    type="button"
                    onClick={() => applyPreset('emilia_peak')}
                    className="py-1 px-1.5 rounded bg-fuchsia-500/15 border border-fuchsia-500/45 text-fuchsia-200 hover:bg-fuchsia-500/25 cursor-pointer"
                  >
                    Klimax-puls
                  </button>
                </div>

                {/* Frequency slider */}
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-slate-300">Neural Alfarytm (EEG)</span>
                    <span className="text-cyan-300 tabular-nums">{freqHz.toFixed(1)} Hz</span>
                  </div>
                  <input
                    type="range"
                    min={6.0}
                    max={12.0}
                    step={0.2}
                    value={freqHz}
                    onChange={(e) => setFreqHz(Number(e.target.value))}
                    className="w-full accent-cyan-400 cursor-pointer"
                  />
                </label>

                {/* Stimulus Intensity */}
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-slate-300">Stimulans / Uppbyggnad</span>
                    <span className="text-fuchsia-300 tabular-nums">
                      {Math.round(stimulusIntensity * 100)} %
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1.0}
                    step={0.02}
                    value={stimulusIntensity}
                    onChange={(e) => setStimulusIntensity(Number(e.target.value))}
                    className="w-full accent-fuchsia-400 cursor-pointer"
                  />
                </label>

                {/* Autonomic balance */}
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px] font-mono">
                    <span className="text-slate-300">Autonom balans</span>
                    <span className="text-emerald-400 tabular-nums">
                      {autonomicBalance < 0.42
                        ? 'Parasympatisk'
                        : autonomicBalance > 0.78
                          ? 'Sympatisk topp'
                          : 'Samverkande fas'}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.0}
                    max={1.0}
                    step={0.02}
                    value={autonomicBalance}
                    onChange={(e) => setAutonomicBalance(Number(e.target.value))}
                    className="w-full accent-emerald-400 cursor-pointer"
                  />
                  <div className="flex justify-between text-[9px] font-mono text-slate-500">
                    <span>Parasympatisk (kärl)</span>
                    <span>Sympatisk (puls)</span>
                  </div>
                </label>

                {/* Pulse Mode Switch */}
                <div className="space-y-1 pt-1 border-t border-[#1E2636]">
                  <div className="text-[10px] font-mono text-slate-400">KLIMAX-PULSLÄGE</div>
                  <div className="grid grid-cols-1 gap-1 text-[11px] font-mono">
                    <button
                      type="button"
                      onClick={() => setPulseMode('hybrid_physio')}
                      className={`text-left px-2 py-1.5 rounded border cursor-pointer ${
                        pulseMode === 'hybrid_physio'
                          ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-300'
                          : 'bg-[#0B0E14] border-[#1E2636] text-slate-400'
                      }`}
                    >
                      ● Fysiologisk (~0,8 s / 1,25 Hz + 8 Hz bärvåg)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPulseMode('carrier_8hz')}
                      className={`text-left px-2 py-1.5 rounded border cursor-pointer ${
                        pulseMode === 'carrier_8hz'
                          ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                          : 'bg-[#0B0E14] border-[#1E2636] text-slate-400'
                      }`}
                    >
                      ◆ Ren 8 Hz modell-envelope (Vortex-Pearl)
                    </button>
                  </div>
                </div>
              </div>

              {/* Right 4-Channel Stacked Waveforms */}
              <div className="lg:col-span-8 space-y-2">
                <MiniChannelChart
                  title="1. Alfarytm (EEG)"
                  bandLabel={`f ≈ ${freqHz.toFixed(1)} Hz`}
                  color="#22D3EE"
                  samples={analysis.samples.map((s) => ({ t: s.t, value: s.alphaEeg }))}
                />
                <MiniChannelChart
                  title="2. Pelviskt blodflöde (Vasodilatation)"
                  bandLabel="f ≈ 0,05 Hz (~20 s)"
                  color="#E879F9"
                  samples={analysis.samples.map((s) => ({ t: s.t, value: s.pelvicBloodFlow }))}
                />
                <MiniChannelChart
                  title="3. Hormonell respons (Oxytocin / Endokrin)"
                  bandLabel="f ≈ 0,01 Hz (~100 s)"
                  color="#FACC15"
                  samples={analysis.samples.map((s) => ({ t: s.t, value: s.hormonalResponse }))}
                />
                <MiniChannelChart
                  title="4. Klimax-puls · Emilia-Pulse (Samordnad urladdning)"
                  bandLabel={
                    pulseMode === 'hybrid_physio'
                      ? `1,25 Hz (~0,8 s) · topp t=${analysis.peakTimeSec.toFixed(1)} s`
                      : `Synk ${freqHz.toFixed(1)} Hz · topp t=${analysis.peakTimeSec.toFixed(1)} s`
                  }
                  color="#F43F5E"
                  peakTimeSec={zActivated ? analysis.peakTimeSec : undefined}
                  samples={analysis.samples.map((s) => ({ t: s.t, value: s.climaxPulse }))}
                />
              </div>
            </div>
          </div>
        )}

        {/* ================= SUBTAB 2: ANATOMICAL SUBSYSTEMS & MYOTONIA ================= */}
        {subTab === 'anatomy' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {analysis.subsystems.map((sys) => {
                const pct = Math.round(sys.activation * 100);
                return (
                  <div
                    key={sys.id}
                    className="bg-[#080B10] border border-[#1E2636] rounded p-3 flex flex-col justify-between gap-2"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-semibold text-slate-100">{sys.title}</div>
                          <div className="text-[10px] font-mono text-cyan-300">{sys.bandLabel}</div>
                        </div>
                        <span className="text-xs font-mono font-semibold text-fuchsia-300 tabular-nums">
                          {pct} %
                        </span>
                      </div>

                      <div className="h-1.5 bg-[#111620] rounded overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-cyan-400 to-fuchsia-500 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <ul className="space-y-1 text-[11px] text-slate-300 list-disc pl-4 pt-1">
                        {sys.markers.map((m, idx) => (
                          <li key={idx}>{m}</li>
                        ))}
                      </ul>
                    </div>

                    <p className="text-[10px] text-slate-400 border-t border-[#1E2636] pt-1.5 leading-snug">
                      {sys.mechanism}
                    </p>
                  </div>
                );
              })}

              {/* Summary Card matching bottom caption of Emilia poster */}
              <div className="bg-[#080B10] border border-fuchsia-500/35 rounded p-3 flex flex-col justify-between gap-2">
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-fuchsia-200 flex items-center gap-1.5">
                    <Brain className="w-3.5 h-3.5 text-fuchsia-300" />
                    <span>Sammanfattad Fysiologisk Dynamik</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Fasen före och under klimax kännetecknas av en koordinerad autonom och
                    biomekanisk uppbyggnad: ansiktsmuskulaturen (Corrugator supercilii, Orbicularis
                    oculi, Masseter) spänns, kutan vasodilatation ger rodnad i ansikte/hals, generell
                    myotoni och karpopedal spasm ökar spänningen i extremiteterna och bäckenbottens
                    rytmiska sammandragningar (~0,8 s) genomför urladdningen följt av endokrin
                    avspänning.
                  </p>
                </div>
                <div className="text-[10px] font-mono text-cyan-300 border-t border-[#1E2636] pt-1.5 flex items-center justify-between">
                  <span>Status: {analysis.phaseLabel}</span>
                  <span>Modellindex: {analysis.climaxModelIndex.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= SUBTAB 3: IMAGE AUDIT & REFERENCE POSTERS ================= */}
        {subTab === 'audit_posters' && (
          <div className="space-y-3">
            {/* Scientific & Typographic Audit Table */}
            <div className="border border-[#1E2636] rounded overflow-x-auto bg-[#080B10]">
              <div className="px-3 py-2 border-b border-[#1E2636] bg-[#0B0E14] flex items-center gap-2 text-xs font-semibold text-slate-100">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Fysiologisk &amp; Typografisk Analys av Bifogade Bilder</span>
              </div>
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="border-b border-[#1E2636] text-slate-400 font-mono">
                    <th className="py-1.5 px-3">Bildkälla</th>
                    <th className="py-1.5 px-3">Status</th>
                    <th className="py-1.5 px-3">Observation i bild</th>
                    <th className="py-1.5 px-3">Verifierad korrigering / kommentar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2636]">
                  {BIO_IMAGE_AUDIT.map((row) => (
                    <tr key={row.id} className="align-top">
                      <td className="py-2 px-3 font-medium text-slate-100 whitespace-nowrap">
                        {row.source}
                      </td>
                      <td className="py-2 px-3 font-mono whitespace-nowrap">
                        <span
                          className={
                            row.status === 'VERIFIERAD'
                              ? 'text-emerald-400'
                              : row.status === 'KORRIGERAD'
                                ? 'text-amber-300'
                                : 'text-cyan-300'
                          }
                        >
                          {row.status === 'VERIFIERAD'
                            ? '● VERIFIERAD'
                            : row.status === 'KORRIGERAD'
                              ? '▲ KORRIGERAD'
                              : '◆ KONCEPTUELL'}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-slate-300">{row.observation}</td>
                      <td className="py-2 px-3 text-slate-400 leading-snug">
                        {row.correctionOrNote}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Interactive Reference Gallery for all 3 attached visuals */}
            <div className="bg-[#080B10] border border-[#1E2636] rounded p-2.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                <div className="flex flex-wrap items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-fuchsia-300" />
                  <button
                    type="button"
                    onClick={() => setSelectedPoster('vortex')}
                    className={`px-2 py-0.5 rounded border cursor-pointer ${
                      selectedPoster === 'vortex'
                        ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-300'
                        : 'bg-[#111620] border-[#1E2636] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Vortex-Pearl 8 Hz
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPoster('emilia')}
                    className={`px-2 py-0.5 rounded border cursor-pointer ${
                      selectedPoster === 'emilia'
                        ? 'bg-fuchsia-500/15 border-fuchsia-500/50 text-fuchsia-300'
                        : 'bg-[#111620] border-[#1E2636] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Emilia-Pulse Modell
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedPoster('angelica')}
                    className={`px-2 py-0.5 rounded border cursor-pointer ${
                      selectedPoster === 'angelica'
                        ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                        : 'bg-[#111620] border-[#1E2636] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Angelica DNA 8 Hz
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => setPosterZoom((z) => !z)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#111620] border border-[#1E2636] text-slate-200 hover:border-cyan-500/50 cursor-pointer"
                >
                  {posterZoom ? <ZoomOut className="w-3 h-3" /> : <ZoomIn className="w-3 h-3" />}
                  <span>{posterZoom ? 'Passa in' : 'Zooma 1:1'}</span>
                </button>
              </div>

              <div className="text-[11px] font-mono text-slate-400">{activePosterMeta.title}</div>

              <div className="overflow-auto bg-[#06090F] border border-[#1E2636] rounded p-2 flex justify-center max-h-[540px]">
                <img
                  src={activePosterMeta.url}
                  alt={activePosterMeta.title}
                  referrerPolicy="no-referrer"
                  className={
                    posterZoom
                      ? 'max-w-none w-[1120px] h-auto rounded'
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
