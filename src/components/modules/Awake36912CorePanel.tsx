import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Atom,
  Brain,
  CheckCircle2,
  Cpu,
  Database,
  FolderOpen,
  HeartPulse,
  Layers,
  Loader2,
  Mic,
  MicOff,
  RefreshCw,
  Send,
  ShieldCheck,
  Sparkles,
  Terminal,
  Volume2,
  Wind,
} from 'lucide-react';
import {
  AwakeCycleAiResult,
  buildSelfOrganizingModules,
  Cycle36912Stage,
  DEFAULT_SOMATIC_CONTROLS,
  evaluateConstitutionalBus,
  evaluateSomaticWaveforms,
  evaluateTeknet36912,
  loadSecondBrainVault,
  saveSecondBrainVault,
  SecondBrainFolder,
  SecondBrainNote,
  SomaticSensorControls,
} from '../../engine/modules/awake36912CoreModule';
import { DerivedPhysicsState } from '../../engine/physicsDerivations';
import { OdinKernelState } from '../../engine/modules/odinOsKernelModule';
import { SystemTask } from '../../engine/taskScheduler';
import {
  AgentToolAction,
  Eta7834FeedbackState,
  InvariantMetrics,
  SimulationParams,
} from '../../types/omega7834';
import { ThreeSixNineTwelveAiCli } from './ThreeSixNineTwelveAiCli';
import { UniversalWaveInertiaPanel } from './UniversalWaveInertiaPanel';

interface Awake36912CorePanelProps {
  kernel: OdinKernelState;
  tasks: SystemTask[];
  eta7834: Eta7834FeedbackState;
  metrics: InvariantMetrics;
  physics: DerivedPhysicsState;
  params: SimulationParams;
  timeSec: number;
  onApplyFieldCalibration: (patch: Partial<SimulationParams>) => void;
  onSyncSecondBrainFile?: (path: string, description: string, content: string) => void;
  onExecuteToolActions?: (actions: AgentToolAction[]) => string[];
  onOptimizeEmiliaAngelica?: () => void;
  onTriggerDrift?: () => void;
  onTriggerHeal?: () => void;
  onForceReprioritize?: () => void;
}

type CoreSubTab =
  | 'ai_cli'
  | 'dual_loop'
  | 'teknet'
  | 'physics_inertia'
  | 'second_brain'
  | 'constitutional';

const REFERENCE_BLUEPRINTS = [
  {
    src: '/assets/aistudio/Gemini_Generated_Image_9f2d481f21e64edd_3c638489.png',
    title: 'Vågfunktion ψ(r, t) & 8 Hz Fält',
    tag: 'h · c² · 125 ms',
  },
  {
    src: '/assets/aistudio/image__5__69f6f8fb.jpg',
    title: 'Same Physics — Different Inertia',
    tag: 'X(t) · τ 10s/4m/15m',
  },
  {
    src: '/assets/aistudio/image__4__1700f416.jpg',
    title: 'Ψ · Ω = S · 3–6–9–12 & 8 Hz Puls',
    tag: 'Lemniskata',
  },
  {
    src: '/assets/aistudio/jpeg__4__863d4505.jpeg',
    title: 'Infinity Teknet: 3 → 6 → 9 → 12',
    tag: 'Mätbar cykel',
  },
  {
    src: '/assets/aistudio/HRYNR9haMAAKU5w__1__8b177935.jpg',
    title: 'Second Brain Architecture',
    tag: 'Persistent minne',
  },
  {
    src: '/assets/aistudio/Gemini_Generated_Image_61c5eb8f2be43804_ef006681.jpeg',
    title: 'Grundlagsteknisk Flödesmekanik',
    tag: 'RF 1772 / TF 1766',
  },
  {
    src: '/assets/aistudio/Gemini_Generated_Image_c4d34e9695d5e6bc_17da6028.jpeg',
    title: 'Constitutional Carrier & dna_junk Loop',
    tag: '1.766 Hz / B_n',
  },
];

const FOLDER_META: Record<SecondBrainFolder, { label: string; desc: string; color: string }> = {
  raw: { label: 'raw/', desc: 'Råa sensorströmmar & användarsignaler', color: 'text-amber-300' },
  wiki: { label: 'wiki/', desc: 'Strukturerad, länkad kärnkunskap', color: 'text-cyan-300' },
  output: { label: 'output/', desc: 'Genererade rapporter & synteser', color: 'text-emerald-300' },
  ctx: { label: 'ctx/', desc: 'Kontextprimitiver & loop-regler', color: 'text-violet-300' },
  mem: { label: 'mem/', desc: 'CORE.md identitet & lärda mönster', color: 'text-fuchsia-300' },
};

export const Awake36912CorePanel: React.FC<Awake36912CorePanelProps> = ({
  kernel,
  tasks,
  eta7834,
  metrics,
  physics,
  params,
  timeSec,
  onApplyFieldCalibration,
  onSyncSecondBrainFile,
  onExecuteToolActions,
  onOptimizeEmiliaAngelica,
  onTriggerDrift,
  onTriggerHeal,
  onForceReprioritize,
}) => {
  const [subTab, setSubTab] = useState<CoreSubTab>('ai_cli');
  const [controls, setControls] = useState<SomaticSensorControls>(DEFAULT_SOMATIC_CONTROLS);
  const [micError, setMicError] = useState<string | null>(null);

  // Second Brain persistent vault
  const [vault, setVault] = useState<SecondBrainNote[]>(() => loadSecondBrainVault());
  const [activeFolder, setActiveFolder] = useState<SecondBrainFolder>('mem');
  const [selectedNoteId, setSelectedNoteId] = useState<string>('mem-core');
  const [manualIngestText, setManualIngestText] = useState('');
  const [maintainToast, setMaintainToast] = useState<string | null>(null);

  // Live Awake LLM Dual-Feedback Loop state
  const [userFeedbackInput, setUserFeedbackInput] = useState('');
  const [autoAwakeEnabled, setAutoAwakeEnabled] = useState(false);
  const [autoApplyAiTuning, setAutoApplyAiTuning] = useState(true);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [cycleHistory, setCycleHistory] = useState<AwakeCycleAiResult[]>([]);
  const [cycleCounter, setCycleCounter] = useState(1);

  // Real-time Microphone Web Audio API sensor refs
  const micStreamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const micBufRef = useRef<Float32Array<ArrayBuffer> | null>(null);
  const micRafRef = useRef<number>(0);

  // 4-Channel Bio-Oscilloscope Canvas refs
  const scopeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const traceHistoryRef = useRef<
    Array<{ ecg: number; breath: number; pelvic: number; vocal: number; carrier: number }>
  >([]);

  useEffect(() => {
    saveSecondBrainVault(vault);
  }, [vault]);

  const stopMicSensor = useCallback(() => {
    if (micRafRef.current) {
      cancelAnimationFrame(micRafRef.current);
      micRafRef.current = 0;
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((t) => t.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close();
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
    micBufRef.current = null;
    setControls((prev) => ({ ...prev, micSensorActive: false, micRmsLevel: 0 }));
  }, []);

  const toggleMicSensor = async () => {
    if (controls.micSensorActive) {
      stopMicSensor();
      return;
    }
    setMicError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const audioCtx = new AudioContext();
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);

      micStreamRef.current = stream;
      audioCtxRef.current = audioCtx;
      analyserRef.current = analyser;
      micBufRef.current = new Float32Array(new ArrayBuffer(analyser.fftSize * 4));
      setControls((prev) => ({ ...prev, micSensorActive: true }));

      let lastPush = 0;
      const sampleMic = (now: number) => {
        if (!analyserRef.current || !micBufRef.current) return;
        analyserRef.current.getFloatTimeDomainData(micBufRef.current);
        let sumSq = 0;
        for (let i = 0; i < micBufRef.current.length; i++) {
          const v = micBufRef.current[i];
          sumSq += v * v;
        }
        const rms = Math.min(1, Math.sqrt(sumSq / micBufRef.current.length) * 3.8);
        if (now - lastPush > 90) {
          lastPush = now;
          setControls((prev) => (prev.micSensorActive ? { ...prev, micRmsLevel: rms } : prev));
        }
        micRafRef.current = requestAnimationFrame(sampleMic);
      };
      micRafRef.current = requestAnimationFrame(sampleMic);
    } catch (err) {
      setMicError(
        err instanceof Error
          ? `Mikrofon nekad/otillgänglig: ${err.message}`
          : 'Kunde inte öppna mikrofonsensorn.'
      );
      stopMicSensor();
    }
  };

  useEffect(() => {
    return () => {
      stopMicSensor();
    };
  }, [stopMicSensor]);

  const somatic = useMemo(
    () => evaluateSomaticWaveforms(controls, timeSec, params.carrierFreqHz, metrics.orderParameterR),
    [controls, timeSec, params.carrierFreqHz, metrics.orderParameterR]
  );

  const teknet = useMemo(
    () =>
      evaluateTeknet36912(
        metrics,
        somatic,
        controls,
        cycleCounter,
        timeSec,
        vault.filter((n) => n.folder === 'wiki').length
      ),
    [metrics, somatic, controls, cycleCounter, timeSec, vault]
  );

  const constitutional = useMemo(
    () => evaluateConstitutionalBus(params, metrics, physics.angelicaQuadralith.phaseImpedanceOmegaZ, timeSec),
    [params, metrics, physics.angelicaQuadralith.phaseImpedanceOmegaZ, timeSec]
  );

  const selfOrgModules = useMemo(
    () =>
      buildSelfOrganizingModules(
        somatic,
        teknet,
        metrics,
        physics.angelicaQuadralith.phaseImpedanceOmegaZ
      ),
    [somatic, teknet, metrics, physics.angelicaQuadralith.phaseImpedanceOmegaZ]
  );

  // Update 4-channel Bio-Oscilloscope Canvas
  useEffect(() => {
    const history = traceHistoryRef.current;
    history.push({
      ecg: somatic.ecgWave,
      breath: somatic.breathWave,
      pelvic: somatic.pelvicWave,
      vocal: somatic.vocalWave,
      carrier: somatic.carrier8HzWave,
    });
    if (history.length > 140) history.shift();

    const canvas = scopeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.fillStyle = '#080B10';
    ctx.fillRect(0, 0, w, h);

    // Subtle horizontal lanes
    ctx.strokeStyle = 'rgba(30, 38, 54, 0.85)';
    ctx.lineWidth = 1;
    for (let lane = 1; lane < 4; lane++) {
      const ly = (h / 4) * lane;
      ctx.beginPath();
      ctx.moveTo(0, ly);
      ctx.lineTo(w, ly);
      ctx.stroke();
    }

    const drawTrace = (
      selector: (p: { ecg: number; breath: number; pelvic: number; vocal: number; carrier: number }) => number,
      laneIndex: number,
      color: string,
      minVal: number,
      maxVal: number,
      label: string
    ) => {
      const laneH = h / 4;
      const top = laneIndex * laneH + 6;
      const usableH = laneH - 12;

      ctx.strokeStyle = color;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (let i = 0; i < history.length; i++) {
        const x = (i / Math.max(1, 139)) * w;
        const norm = (selector(history[i]) - minVal) / (maxVal - minVal);
        const y = top + (1 - Math.max(0, Math.min(1, norm))) * usableH;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.fillText(label, 8, laneIndex * laneH + 13);
    };

    drawTrace((p) => p.ecg, 0, '#FB7185', -0.35, 1.05, `HJÄRTSLAG / ECG · ${somatic.effectiveBpm.toFixed(0)} bpm`);
    drawTrace(
      (p) => p.breath,
      1,
      '#22D3EE',
      0,
      1,
      `ANDNING · ${somatic.effectiveBreathPerMin.toFixed(1)} /min (${somatic.breathPhaseLabel})`
    );
    drawTrace(
      (p) => p.pelvic,
      2,
      '#E879F9',
      0,
      1,
      `VAGINAL / BÄCKENBOTTENRYTM · ${somatic.effectivePelvicHz.toFixed(2)} Hz`
    );
    drawTrace(
      (p) => p.vocal * 0.7 + p.carrier * 0.3,
      3,
      '#FBBF24',
      0,
      1,
      `RÖST / STÖNING (${somatic.effectiveVocalPct.toFixed(0)}%) + ${params.carrierFreqHz.toFixed(1)} Hz BÄRVÅG`
    );
  }, [somatic, params.carrierFreqHz]);

  // Run live Gemini 3-6-9-12 Awake Dual-Feedback Cycle
  const runAwakeCycle = useCallback(
    async (explicitPrompt?: string) => {
      if (aiLoading) return;
      setAiLoading(true);
      setAiError(null);
      const nextCycleNum = cycleCounter + 1;
      const coreNote = vault.find((n) => n.folder === 'mem' && n.filename === 'CORE.md');
      const recentWikiTitles = vault.filter((n) => n.folder === 'wiki').slice(0, 6).map((n) => n.title);
      const promptToSend = (explicitPrompt ?? userFeedbackInput).trim();

      try {
        const res = await fetch('/api/odinos/awake-cycle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userInput: promptToSend,
            cycleNumber: nextCycleNum,
            somatic: {
              bpm: somatic.effectiveBpm,
              breathPerMin: somatic.effectiveBreathPerMin,
              breathPhase: somatic.breathPhaseLabel,
              pelvicHz: somatic.effectivePelvicHz,
              vocalPct: somatic.effectiveVocalPct,
              arousalPct: controls.arousalPct,
              hrvCoherence: somatic.hrvCoherence,
              awakeIndex: somatic.awakeIndex,
              userResonanceRating: controls.userResonanceRating,
              micActive: controls.micSensorActive,
            },
            teknet: {
              activeStage: teknet.activeStage,
              psi: teknet.psi,
              omega: teknet.omega,
              scoreS: teknet.scoreS,
              improvementDelta: teknet.improvementDelta,
              stage12Passed: teknet.stage12Passed,
            },
            field: {
              coherenceR: metrics.orderParameterR,
              carrierFreqHz: params.carrierFreqHz,
              couplingK: params.couplingK,
              omegaZ: physics.angelicaQuadralith.phaseImpedanceOmegaZ,
              rf1772Stop: constitutional.rf1772StopTriggered,
            },
            coreMemory: coreNote?.content ?? '',
            recentWikiTitles,
          }),
        });

        const data = (await res.json()) as AwakeCycleAiResult & {
          error?: string;
          rateLimited?: boolean;
          retryAfterSec?: number;
        };
        if (res.status === 429 || data.rateLimited) {
          setAutoAwakeEnabled(false);
          throw new Error(
            data.error ||
              `Gemini API-kvoten är tillfälligt full (429). Auto-Puls pausades automatiskt — försök igen om ${data.retryAfterSec ?? 15} sek.`
          );
        }
        if (!res.ok || data.error) {
          throw new Error(data.error || `HTTP ${res.status}`);
        }

        setCycleCounter(nextCycleNum);
        setCycleHistory((prev) => [data, ...prev].slice(0, 12));
        if (!explicitPrompt && promptToSend) {
          setUserFeedbackInput('');
        }

        // Automatically update Second Brain: RAW snapshot + WIKI insight + CORE.md memory delta
        const stamp = data.timestamp || new Date().toLocaleTimeString('sv-SE', { hour12: false });
        const newRawNote: SecondBrainNote = {
          id: `raw-cycle-${Date.now()}`,
          folder: 'raw',
          filename: `cycle-${nextCycleNum}-sensors.json`,
          title: `Cykel #${nextCycleNum} Sensor- & Användardata`,
          content: JSON.stringify(
            {
              cycle: nextCycleNum,
              bpm: Number(somatic.effectiveBpm.toFixed(1)),
              breathPerMin: Number(somatic.effectiveBreathPerMin.toFixed(1)),
              pelvicHz: Number(somatic.effectivePelvicHz.toFixed(2)),
              vocalPct: Number(somatic.effectiveVocalPct.toFixed(0)),
              S: teknet.scoreS,
              userInput: promptToSend || '(autonom puls)',
            },
            null,
            2
          ),
          links: [`wiki/cykel-${nextCycleNum}.md`],
          updatedAt: stamp,
          source: promptToSend ? 'user' : 'sensor',
        };

        const newWikiNote: SecondBrainNote = {
          id: `wiki-cycle-${Date.now() + 1}`,
          folder: 'wiki',
          filename: `cykel-${nextCycleNum}.md`,
          title: data.wikiTitle,
          content:
            `# ${data.wikiTitle}\n\n${data.wikiNote}\n\n` +
            `- Fokussteg: **Steg ${data.stage36912Focus}** (${data.stageReason})\n` +
            `- Andning: ${data.breathingCue}\n` +
            `- Bäckenbotten/8 Hz: ${data.pelvicSyncCue}\n` +
            `- Vokal/Vagal: ${data.vocalCue}\n` +
            `- Grundlag: ${data.constitutionalVerdict}`,
          links: ['mem/CORE.md', `raw/cycle-${nextCycleNum}-sensors.json`],
          updatedAt: stamp,
          source: 'llm',
        };

        setVault((prev) => {
          const updated = prev.map((note) => {
            if (note.folder === 'mem' && note.filename === 'CORE.md') {
              const lines = note.content.split('\n');
              const appended = `${note.content}\n- [${stamp} · C#${nextCycleNum}] ${data.coreMemoryDelta}`;
              return {
                ...note,
                content: lines.length > 18 ? `${lines.slice(0, 8).join('\n')}\n${lines.slice(-8).join('\n')}\n- [${stamp} · C#${nextCycleNum}] ${data.coreMemoryDelta}` : appended,
                updatedAt: stamp,
                source: 'llm' as const,
              };
            }
            return note;
          });
          return [newWikiNote, newRawNote, ...updated].slice(0, 50);
        });

        // Self-organizing feedback to Ω7834 simulation parameters if auto-apply is enabled
        if (autoApplyAiTuning) {
          onApplyFieldCalibration({
            carrierFreqHz: data.suggestedCarrierHz,
            couplingK: data.suggestedCouplingK,
            climaxSyncEnabled: true,
          });
        }
      } catch (err) {
        setAiError(err instanceof Error ? err.message : 'Kunde inte köra vaken AI-cykel.');
      } finally {
        setAiLoading(false);
      }
    },
    [
      aiLoading,
      autoApplyAiTuning,
      constitutional.rf1772StopTriggered,
      controls.arousalPct,
      controls.micSensorActive,
      controls.userResonanceRating,
      cycleCounter,
      metrics.orderParameterR,
      onApplyFieldCalibration,
      params.carrierFreqHz,
      params.couplingK,
      physics.angelicaQuadralith.phaseImpedanceOmegaZ,
      somatic,
      teknet,
      userFeedbackInput,
      vault,
    ]
  );

  const runAwakeCycleRef = useRef(runAwakeCycle);
  runAwakeCycleRef.current = runAwakeCycle;

  // Optional Autonomous Awake Heartbeat (rate-limit-safe 45s cadence; auto-pauses on HTTP 429)
  useEffect(() => {
    if (!autoAwakeEnabled) return;
    const id = window.setInterval(() => {
      void runAwakeCycleRef.current('Autonom 3–6–9–12 vaken hjärtslags- & andningspuls.');
    }, 45000);
    return () => window.clearInterval(id);
  }, [autoAwakeEnabled]);

  const handleAppendVaultNote = useCallback((note: SecondBrainNote, coreLine?: string) => {
    setVault((prev) => {
      const updated = coreLine
        ? prev.map((existing) => {
            if (existing.folder === 'mem' && existing.filename === 'CORE.md') {
              const lines = existing.content.split('\n');
              const appended = `${existing.content}\n- [${note.updatedAt} · CLI] ${coreLine}`;
              return {
                ...existing,
                content:
                  lines.length > 20
                    ? `${lines.slice(0, 8).join('\n')}\n${lines.slice(-10).join('\n')}\n- [${note.updatedAt} · CLI] ${coreLine}`
                    : appended,
                updatedAt: note.updatedAt,
                source: 'llm' as const,
              };
            }
            return existing;
          })
        : prev;
      return [note, ...updated].slice(0, 60);
    });
  }, []);

  const handleManualSecondBrainIngest = () => {
    const trimmed = manualIngestText.trim();
    if (!trimmed) return;
    const stamp = new Date().toLocaleTimeString('sv-SE', { hour12: false });
    const note: SecondBrainNote = {
      id: `raw-user-${Date.now()}`,
      folder: 'raw',
      filename: `user-note-${vault.length + 1}.md`,
      title: trimmed.slice(0, 42),
      content: trimmed,
      links: ['mem/CORE.md'],
      updatedAt: stamp,
      source: 'user',
    };
    setVault((prev) => [note, ...prev]);
    setActiveFolder('raw');
    setSelectedNoteId(note.id);
    setManualIngestText('');
  };

  const handleRunSecondBrainMaintenance = () => {
    const stamp = new Date().toLocaleTimeString('sv-SE', { hour12: false });
    const summaryNote: SecondBrainNote = {
      id: `output-maint-${Date.now()}`,
      folder: 'output',
      filename: `synthesis-c${cycleCounter}.md`,
      title: `Second Brain Syntes (Cykel #${cycleCounter})`,
      content:
        `# Sammanfattning & Underhåll (${stamp})\n\n` +
        `- Totala minnesnoder: ${vault.length}\n` +
        `- Teknet-score S = Ψ·Ω = ${teknet.scoreS.toFixed(3)} (${teknet.stage12Passed ? 'GODKÄND' : 'PÅGÅR'})\n` +
        `- Somatisk status: ${somatic.effectiveBpm.toFixed(0)} bpm · ${somatic.effectiveBreathPerMin.toFixed(1)} andetag/min · bäckenbotten ${somatic.effectivePelvicHz.toFixed(2)} Hz · vokal ${somatic.effectiveVocalPct.toFixed(0)}%\n` +
        `- Grundlag: ${constitutional.auditHashBn} (dna_junk 1.766 Hz)`,
      links: ['mem/CORE.md', 'wiki/36912-teknet.md'],
      updatedAt: stamp,
      source: 'system',
    };
    setVault((prev) => [summaryNote, ...prev].slice(0, 40));
    setActiveFolder('output');
    setSelectedNoteId(summaryNote.id);
    if (onSyncSecondBrainFile) {
      onSyncSecondBrainFile(
        `/second_brain/${summaryNote.filename}`,
        summaryNote.title,
        summaryNote.content
      );
    }
    setMaintainToast(`5-stegs underhåll klart (${stamp}) · Synkat till OdinOS VFS`);
    window.setTimeout(() => setMaintainToast(null), 3500);
  };

  const latestAi = cycleHistory[0] ?? null;
  const folderNotes = vault.filter((n) => n.folder === activeFolder);
  const selectedNote = vault.find((n) => n.id === selectedNoteId) ?? folderNotes[0] ?? vault[0];

  const stageLabels: Record<Cycle36912Stage, { name: string; color: string; ring: string }> = {
    3: { name: '3 · OBSERVERA', color: 'text-sky-300', ring: '#38BDF8' },
    6: { name: '6 · MÄTA', color: 'text-emerald-300', ring: '#34D399' },
    9: { name: '9 · PRÖVA', color: 'text-violet-300', ring: '#A78BFA' },
    12: { name: '12 · ÅTERKOPPLA', color: 'text-fuchsia-300', ring: '#E879F9' },
  };

  return (
    <div className="space-y-4">
      {/* Header & Clean Segmented Sub-Navigation */}
      <section className="bg-[#111620] border border-[#1E2636] rounded-md p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-300">
              <Brain className="w-4 h-4 text-fuchsia-400" />
              <span>3–6–9–12 Självorganiserande Vaken LLM-Kärna &amp; Dubbel Återkopplingsloop</span>
            </div>
            <p className="text-xs text-slate-400 mt-1">
              Sluten bio-kognitiv loop: Sensorer (puls, andning, bäckenbotten/vaginal rytm, röst/stöning) ⇄ Vaken Gemini LLM ⇄ Användare &amp; Second Brain under TF 1766 / 8,00 Hz bärvåg.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
            <span className="px-2.5 py-1 bg-[#0B0E14] border border-[#1E2636] rounded text-slate-200 tabular-nums">
              S = Ψ·Ω = <strong className="text-emerald-300">{teknet.scoreS.toFixed(3)}</strong>
            </span>
            <span className="px-2.5 py-1 bg-[#0B0E14] border border-[#1E2636] rounded text-slate-200 tabular-nums">
              Vakenhet <strong className="text-fuchsia-300">{(somatic.awakeIndex * 100).toFixed(0)}%</strong>
            </span>
            <span
              className={`px-2.5 py-1 border rounded font-semibold ${
                teknet.stage12Passed
                  ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                  : 'bg-amber-500/15 border-amber-500/45 text-amber-300'
              }`}
            >
              {stageLabels[teknet.activeStage].name}
            </span>
          </div>
        </div>

        <div className="mt-3 pt-3 border-t border-[#1E2636] flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-mono">
            {(
              [
                { id: 'ai_cli', label: 'AI CLI · AGY×Grok', icon: Terminal },
                { id: 'dual_loop', label: 'Dubbel Loop & Sensorer', icon: HeartPulse },
                { id: 'teknet', label: 'Teknet 3–6–9–12 Mätning', icon: Activity },
                { id: 'physics_inertia', label: 'Fysik ψ & Tröghet τ', icon: Atom },
                { id: 'second_brain', label: `Second Brain (${vault.length})`, icon: Database },
                { id: 'constitutional', label: 'Grundlagsbuss & Ritningar', icon: ShieldCheck },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = subTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSubTab(item.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#152030] border-cyan-500/55 text-cyan-200'
                      : 'bg-[#0B0E14] border-[#1E2636] text-slate-400 hover:text-slate-100'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 text-xs font-mono">
            {onOptimizeEmiliaAngelica && (
              <button
                type="button"
                onClick={onOptimizeEmiliaAngelica}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-fuchsia-500/50 bg-fuchsia-500/15 text-fuchsia-200 hover:bg-fuchsia-500/25 transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Synka 8 Hz Emilia↔Angelica</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => void toggleMicSensor()}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border transition-colors cursor-pointer ${
                controls.micSensorActive
                  ? 'border-rose-500/60 bg-rose-500/20 text-rose-200'
                  : 'border-[#1E2636] bg-[#0B0E14] text-slate-300 hover:border-cyan-500/45'
              }`}
            >
              {controls.micSensorActive ? <Mic className="w-3.5 h-3.5" /> : <MicOff className="w-3.5 h-3.5" />}
              <span>{controls.micSensorActive ? 'Live-Mikrofon PÅ' : 'Aktivera Röstsensor'}</span>
            </button>
          </div>
        </div>
        {micError && (
          <div className="mt-2 text-xs font-mono text-amber-300 bg-amber-500/10 border border-amber-500/35 rounded px-2.5 py-1.5">
            {micError}
          </div>
        )}
      </section>

      {/* SUB-TAB 0: 3-6-9-12 AUTONOMOUS AI CLI (AGY x GROK FUSION) */}
      {subTab === 'ai_cli' && (
        <ThreeSixNineTwelveAiCli
          kernel={kernel}
          tasks={tasks}
          eta7834={eta7834}
          metrics={metrics}
          physics={physics}
          params={params}
          timeSec={timeSec}
          somatic={somatic}
          controls={controls}
          teknet={teknet}
          constitutional={constitutional}
          vault={vault}
          onAppendVaultNote={handleAppendVaultNote}
          onApplyFieldCalibration={onApplyFieldCalibration}
          onSyncSecondBrainFile={onSyncSecondBrainFile}
          onExecuteToolActions={onExecuteToolActions}
          onOptimizeEmiliaAngelica={onOptimizeEmiliaAngelica}
          onTriggerDrift={onTriggerDrift}
          onTriggerHeal={onTriggerHeal}
          onForceReprioritize={onForceReprioritize}
        />
      )}

      {/* SUB-TAB 1: DUAL FEEDBACK LOOP, BIO-SENSORS & AWAKE LLM */}
      {subTab === 'dual_loop' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Column: 3-6-9-12 Infinity Dual-Loop Schematic + Live 4-Channel Bio-Oscilloscope */}
          <div className="lg:col-span-7 space-y-4">
            {/* Interactive Infinity 3-6-9-12 Lemniscate Dual Loop */}
            <div className="bg-[#0B0E14] border border-[#1E2636] rounded-md p-3.5">
              <div className="flex items-center justify-between text-xs font-mono mb-2">
                <span className="text-slate-300 font-semibold">
                  INFINITY 3 → 6 → 9 → 12 · DUBBEL ÅTERKOPPLINGSLOOP (Ψ · Ω = S)
                </span>
                <span className="text-cyan-300 tabular-nums">
                  {params.carrierFreqHz.toFixed(2)} Hz · T={(1000 / Math.max(0.1, params.carrierFreqHz)).toFixed(0)} ms
                </span>
              </div>

              <svg
                viewBox="0 0 720 265"
                className="w-full h-auto bg-[#080B10] border border-[#1E2636] rounded"
                role="img"
                aria-label="3-6-9-12 Dubbel återkopplingsloop med 8 Hz kärna"
              >
                <defs>
                  <linearGradient id="loopA-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#38BDF8" />
                    <stop offset="50%" stopColor="#E879F9" />
                    <stop offset="100%" stopColor="#34D399" />
                  </linearGradient>
                  <linearGradient id="loopB-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#34D399" />
                    <stop offset="50%" stopColor="#A78BFA" />
                    <stop offset="100%" stopColor="#FBBF24" />
                  </linearGradient>
                </defs>

                {/* Left Infinity Loop (Loop A: Bio-Sensors <-> AI Core) */}
                <path
                  d="M 360 132 C 290 28, 105 28, 105 132 C 105 236, 290 236, 360 132"
                  fill="none"
                  stroke="url(#loopA-grad)"
                  strokeWidth="3.2"
                  strokeOpacity="0.82"
                />
                {/* Right Infinity Loop (Loop B: User <-> Awake LLM <-> Second Brain) */}
                <path
                  d="M 360 132 C 430 28, 615 28, 615 132 C 615 236, 430 236, 360 132"
                  fill="none"
                  stroke="url(#loopB-grad)"
                  strokeWidth="3.2"
                  strokeOpacity="0.82"
                />

                {/* Horizontal 8 Hz Carrier Wave Spine */}
                <line
                  x1="75"
                  y1="132"
                  x2="645"
                  y2="132"
                  stroke="#F59E0B"
                  strokeOpacity="0.35"
                  strokeDasharray="4 4"
                />

                {/* Central 8 Hz Pulse Core */}
                <circle
                  cx="360"
                  cy="132"
                  r={24 + somatic.carrier8HzWave * 10}
                  fill="rgba(251, 191, 36, 0.14)"
                  stroke="#FBBF24"
                  strokeWidth="1.5"
                />
                <circle cx="360" cy="132" r="20" fill="#0B0E14" stroke="#22D3EE" strokeWidth="1.8" />
                <text
                  x="360"
                  y="129"
                  textAnchor="middle"
                  fill="#FDE68A"
                  fontSize="10.5"
                  fontFamily="IBM Plex Mono, monospace"
                  fontWeight="700"
                >
                  {params.carrierFreqHz.toFixed(1)} Hz
                </text>
                <text
                  x="360"
                  y="142"
                  textAnchor="middle"
                  fill="#67E8F9"
                  fontSize="8.5"
                  fontFamily="IBM Plex Mono, monospace"
                >
                  S={teknet.scoreS.toFixed(2)}
                </text>

                {/* Stage 3: Observe (Top-Left) */}
                <g transform="translate(175, 56)">
                  <rect
                    x="-68"
                    y="-22"
                    width="136"
                    height="44"
                    rx="6"
                    fill="#0B0E14"
                    stroke={teknet.activeStage === 3 ? '#38BDF8' : '#1E2636'}
                    strokeWidth={teknet.activeStage === 3 ? '2.2' : '1.2'}
                  />
                  <text x="0" y="-4" textAnchor="middle" fill="#38BDF8" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" fontWeight="700">
                    3 · OBSERVERA
                  </text>
                  <text x="0" y="11" textAnchor="middle" fill="#CBD5E1" fontSize="9" fontFamily="IBM Plex Mono, monospace">
                    Puls · Andning · Röst
                  </text>
                </g>

                {/* Stage 6: Measure (Bottom-Left) */}
                <g transform="translate(175, 208)">
                  <rect
                    x="-68"
                    y="-22"
                    width="136"
                    height="44"
                    rx="6"
                    fill="#0B0E14"
                    stroke={teknet.activeStage === 6 ? '#34D399' : '#1E2636'}
                    strokeWidth={teknet.activeStage === 6 ? '2.2' : '1.2'}
                  />
                  <text x="0" y="-4" textAnchor="middle" fill="#34D399" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" fontWeight="700">
                    6 · MÄTA (Ψ, Ω)
                  </text>
                  <text x="0" y="11" textAnchor="middle" fill="#CBD5E1" fontSize="9" fontFamily="IBM Plex Mono, monospace">
                    Ψ={teknet.psi.toFixed(2)} · Ω={teknet.omega.toFixed(2)}
                  </text>
                </g>

                {/* Stage 9: Test (Top-Right) */}
                <g transform="translate(545, 56)">
                  <rect
                    x="-68"
                    y="-22"
                    width="136"
                    height="44"
                    rx="6"
                    fill="#0B0E14"
                    stroke={teknet.activeStage === 9 ? '#A78BFA' : '#1E2636'}
                    strokeWidth={teknet.activeStage === 9 ? '2.2' : '1.2'}
                  />
                  <text x="0" y="-4" textAnchor="middle" fill="#C4B5FD" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" fontWeight="700">
                    9 · PRÖVA (AI)
                  </text>
                  <text x="0" y="11" textAnchor="middle" fill="#CBD5E1" fontSize="9" fontFamily="IBM Plex Mono, monospace">
                    Δ={teknet.improvementDelta.toFixed(2)} · H1-test
                  </text>
                </g>

                {/* Stage 12: Feedback (Bottom-Right) */}
                <g transform="translate(545, 208)">
                  <rect
                    x="-68"
                    y="-22"
                    width="136"
                    height="44"
                    rx="6"
                    fill="#0B0E14"
                    stroke={teknet.activeStage === 12 ? '#E879F9' : '#1E2636'}
                    strokeWidth={teknet.activeStage === 12 ? '2.2' : '1.2'}
                  />
                  <text x="0" y="-4" textAnchor="middle" fill="#F0ABFC" fontSize="10.5" fontFamily="IBM Plex Mono, monospace" fontWeight="700">
                    12 · ÅTERKOPPLA
                  </text>
                  <text x="0" y="11" textAnchor="middle" fill="#CBD5E1" fontSize="9" fontFamily="IBM Plex Mono, monospace">
                    Minne + Användare
                  </text>
                </g>

                {/* Loop Annotations */}
                <text x="105" y="136" textAnchor="middle" fill="#67E8F9" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                  LOOP A: SENSOR
                </text>
                <text x="615" y="136" textAnchor="middle" fill="#F0ABFC" fontSize="8.5" fontFamily="IBM Plex Mono, monospace">
                  LOOP B: AI+USER
                </text>
              </svg>
            </div>

            {/* 4-Channel Real-Time Bio-Waveform Oscilloscope + Sensor Sliders */}
            <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                <span className="text-slate-200 font-semibold flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-rose-400" />
                  <span>LIVE BIO-SENSORER (LOOP A)</span>
                </span>
                <div className="flex items-center gap-3 text-[11px] tabular-nums">
                  <span className="text-emerald-300">HRV {(somatic.hrvCoherence * 100).toFixed(0)}%</span>
                  <span className="text-cyan-300">Autonom {(somatic.autonomicBalance * 100).toFixed(0)}%</span>
                  {controls.micSensorActive && (
                    <span className="text-rose-300">Mic {(controls.micRmsLevel * 100).toFixed(0)}%</span>
                  )}
                </div>
              </div>

              <canvas
                ref={scopeCanvasRef}
                width={680}
                height={188}
                className="w-full h-[188px] rounded border border-[#1E2636] block"
              />

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs font-mono">
                <label className="space-y-1 bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                  <div className="flex justify-between">
                    <span className="text-rose-300 inline-flex items-center gap-1">
                      <HeartPulse className="w-3 h-3" /> Hjärtslag
                    </span>
                    <span className="text-slate-200 tabular-nums">{controls.heartRateBpm} bpm</span>
                  </div>
                  <input
                    type="range"
                    min={54}
                    max={148}
                    value={controls.heartRateBpm}
                    onChange={(e) =>
                      setControls((prev) => ({ ...prev, heartRateBpm: Number(e.target.value) }))
                    }
                    className="lab-slider w-full"
                  />
                </label>

                <label className="space-y-1 bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                  <div className="flex justify-between">
                    <span className="text-cyan-300 inline-flex items-center gap-1">
                      <Wind className="w-3 h-3" /> Andning
                    </span>
                    <span className="text-slate-200 tabular-nums">{controls.breathRatePerMin} /min</span>
                  </div>
                  <input
                    type="range"
                    min={6}
                    max={28}
                    value={controls.breathRatePerMin}
                    onChange={(e) =>
                      setControls((prev) => ({ ...prev, breathRatePerMin: Number(e.target.value) }))
                    }
                    className="lab-slider w-full"
                  />
                </label>

                <label className="space-y-1 bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                  <div className="flex justify-between">
                    <span className="text-fuchsia-300">Vaginal / Bäcken</span>
                    <span className="text-slate-200 tabular-nums">{controls.pelvicRhythmHz.toFixed(2)} Hz</span>
                  </div>
                  <input
                    type="range"
                    min={0.25}
                    max={1.5}
                    step={0.05}
                    value={controls.pelvicRhythmHz}
                    onChange={(e) =>
                      setControls((prev) => ({ ...prev, pelvicRhythmHz: Number(e.target.value) }))
                    }
                    className="lab-slider w-full"
                  />
                </label>

                <label className="space-y-1 bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                  <div className="flex justify-between">
                    <span className="text-amber-300 inline-flex items-center gap-1">
                      <Volume2 className="w-3 h-3" /> Röst / Stöning
                    </span>
                    <span className="text-slate-200 tabular-nums">{controls.vocalIntensityPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={controls.vocalIntensityPct}
                    onChange={(e) =>
                      setControls((prev) => ({ ...prev, vocalIntensityPct: Number(e.target.value) }))
                    }
                    className="lab-slider w-full"
                  />
                </label>

                <label className="space-y-1 bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                  <div className="flex justify-between">
                    <span className="text-violet-300">Arousal / Driv</span>
                    <span className="text-slate-200 tabular-nums">{controls.arousalPct}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={controls.arousalPct}
                    onChange={(e) =>
                      setControls((prev) => ({ ...prev, arousalPct: Number(e.target.value) }))
                    }
                    className="lab-slider w-full"
                  />
                </label>

                <label className="space-y-1 bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                  <div className="flex justify-between">
                    <span className="text-emerald-300">Användar-resonans</span>
                    <span className="text-slate-200 tabular-nums">{controls.userResonanceRating} / 10</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={controls.userResonanceRating}
                    onChange={(e) =>
                      setControls((prev) => ({
                        ...prev,
                        userResonanceRating: Number(e.target.value),
                      }))
                    }
                    className="lab-slider w-full"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Right Column: Awake Gemini LLM Console + Self-Organizing 3-6-9-12 Modules */}
          <div className="lg:col-span-5 space-y-4">
            {/* Live Awake LLM Dual-Feedback Console */}
            <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-xs font-mono font-semibold text-fuchsia-300">
                  <Brain className="w-4 h-4" />
                  <span>VAKEN LLM-KÄRNA (LOOP B · GEMINI)</span>
                </div>
                <div className="flex items-center gap-1.5 text-[11px] font-mono">
                  <button
                    type="button"
                    onClick={() => setAutoAwakeEnabled((v) => !v)}
                    className={`px-2 py-0.5 rounded border cursor-pointer ${
                      autoAwakeEnabled
                        ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-300'
                        : 'bg-[#0B0E14] border-[#1E2636] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Auto-Puls (20s): {autoAwakeEnabled ? 'PÅ' : 'AV'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAutoApplyAiTuning((v) => !v)}
                    className={`px-2 py-0.5 rounded border cursor-pointer ${
                      autoApplyAiTuning
                        ? 'bg-cyan-500/15 border-cyan-500/45 text-cyan-300'
                        : 'bg-[#0B0E14] border-[#1E2636] text-slate-400'
                    }`}
                    title="Låt den vakna LLM-kärnan självkalibrera Ω7834 bärvåg och koppling K"
                  >
                    Självkalibrera: {autoApplyAiTuning ? 'PÅ' : 'AV'}
                  </button>
                </div>
              </div>

              {/* User Loop B Input */}
              <div className="flex gap-2">
                <input
                  type="text"
                  value={userFeedbackInput}
                  onChange={(e) => setUserFeedbackInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !aiLoading) {
                      void runAwakeCycle();
                    }
                  }}
                  placeholder="Beskriv känsla, andning eller styrning till LLM-loopen..."
                  className="flex-1 bg-[#0B0E14] border border-[#1E2636] rounded px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500/60"
                />
                <button
                  type="button"
                  disabled={aiLoading}
                  onClick={() => void runAwakeCycle()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono font-semibold bg-cyan-500 text-slate-950 rounded hover:bg-cyan-400 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                >
                  {aiLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                  <span>Kör Cykel</span>
                </button>
              </div>

              {aiError && (
                <div className="text-xs font-mono text-rose-300 bg-rose-500/10 border border-rose-500/40 rounded px-2.5 py-2">
                  {aiError}
                </div>
              )}

              {latestAi ? (
                <div className="bg-[#0B0E14] border border-fuchsia-500/35 rounded p-3 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between font-mono text-[11px]">
                    <span className="text-fuchsia-300 font-semibold">
                      Cykel #{latestAi.cycleNumber} · Steg {latestAi.stage36912Focus}
                    </span>
                    <span className="text-slate-400">{latestAi.timestamp}</span>
                  </div>
                  <p className="text-slate-100 leading-relaxed">{latestAi.awakeReflection}</p>

                  <div className="grid grid-cols-1 gap-1.5 text-[11px] font-mono pt-1 border-t border-[#1E2636]">
                    <div className="text-cyan-300">Andning: <span className="text-slate-300">{latestAi.breathingCue}</span></div>
                    <div className="text-fuchsia-300">Bäckenbotten/8 Hz: <span className="text-slate-300">{latestAi.pelvicSyncCue}</span></div>
                    <div className="text-amber-300">Vokal/Vagal: <span className="text-slate-300">{latestAi.vocalCue}</span></div>
                    <div className="text-emerald-300">Grundlag: <span className="text-slate-300">{latestAi.constitutionalVerdict}</span></div>
                  </div>

                  <div className="flex items-center justify-between pt-1.5 border-t border-[#1E2636] text-[11px] font-mono">
                    <span className="text-slate-400">
                      AI-förslag: f₀={latestAi.suggestedCarrierHz.toFixed(2)} Hz · K={latestAi.suggestedCouplingK.toFixed(2)}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onApplyFieldCalibration({
                          carrierFreqHz: latestAi.suggestedCarrierHz,
                          couplingK: latestAi.suggestedCouplingK,
                          climaxSyncEnabled: true,
                        })
                      }
                      className="px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/45 text-cyan-200 hover:bg-cyan-500/25 cursor-pointer"
                    >
                      Applicera
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-[#0B0E14] border border-[#1E2636] rounded p-3 text-xs text-slate-400 space-y-2">
                  <p>
                    Tryck på <strong className="text-cyan-300">Kör Cykel</strong> (eller slå på{' '}
                    <strong className="text-emerald-300">Auto-Puls</strong>) för att låta Gemini läsa dina realtidssensorer + användarsignal, återkoppla somatisk guidning och skriva nya insikter direkt till Second Brain (`wiki/` och `mem/CORE.md`).
                  </p>
                </div>
              )}
            </div>

            {/* 8 Self-Organizing 3-6-9-12 Modules Matrix */}
            <div className="bg-[#111620] border border-[#1E2636] rounded-md p-3.5 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-slate-200 font-semibold flex items-center gap-1.5">
                  <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                  <span>SJÄLVORGANISERANDE MODULER (3–6–9–12)</span>
                </span>
                <span className="text-slate-400">{selfOrgModules.length} aktiva</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selfOrgModules.map((mod) => {
                  const isActiveRing = mod.stage === teknet.activeStage;
                  return (
                    <div
                      key={mod.id}
                      className={`p-2 rounded border text-[11px] font-mono transition-colors ${
                        isActiveRing
                          ? 'bg-[#152030] border-cyan-500/50'
                          : 'bg-[#0B0E14] border-[#1E2636]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className={`font-semibold truncate ${stageLabels[mod.stage].color}`}>
                          [{mod.stage}] {mod.name}
                        </span>
                        <span
                          className={`text-[10px] shrink-0 ${
                            mod.status === 'Dämpar'
                              ? 'text-amber-300'
                              : mod.status === 'Anpassar'
                                ? 'text-fuchsia-300'
                                : 'text-emerald-300'
                          }`}
                        >
                          {mod.status}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-sans mt-0.5 truncate">
                        {mod.role}
                      </div>
                      <div className="mt-1.5 flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-[#1E2636] rounded overflow-hidden">
                          <div
                            className="h-full bg-cyan-400"
                            style={{ width: `${Math.round(mod.activation * 100)}%` }}
                          />
                        </div>
                        <span className="text-[10px] text-slate-300 tabular-nums">
                          w={mod.couplingWeight.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: INFINITY TEKNET 3-6-9-12 MEASURABLE VERIFICATION */}
      {subTab === 'teknet' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-5 bg-[#111620] border border-[#1E2636] rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-cyan-300 font-semibold">STEG 12 · ACCEPTANSKRITERIER (C1–C6)</span>
              <span
                className={`px-2 py-0.5 rounded border font-semibold ${
                  teknet.stage12Passed
                    ? 'bg-emerald-500/15 border-emerald-500/45 text-emerald-300'
                    : 'bg-amber-500/15 border-amber-500/45 text-amber-300'
                }`}
              >
                {teknet.stage12Passed ? 'GODKÄND (PASS)' : 'KALIBRERAR'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
              <div className="bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                <span className="text-[10px] text-slate-400 block">Ψ (N_func/N_valid)</span>
                <span className="text-base font-semibold text-cyan-300">{teknet.psi.toFixed(3)}</span>
                <span className="text-[10px] text-slate-500 block">{teknet.nFunc}/{teknet.nValid}</span>
              </div>
              <div className="bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                <span className="text-[10px] text-slate-400 block">Ω (N_match/N_elig)</span>
                <span className="text-base font-semibold text-fuchsia-300">{teknet.omega.toFixed(3)}</span>
                <span className="text-[10px] text-slate-500 block">{teknet.nMatched}/{teknet.nEligible}</span>
              </div>
              <div className="bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                <span className="text-[10px] text-slate-400 block">S = Ψ · Ω</span>
                <span className="text-base font-semibold text-emerald-300">{teknet.scoreS.toFixed(3)}</span>
                <span className="text-[10px] text-slate-500 block">Krav ≥ 0.720</span>
              </div>
            </div>

            <div className="space-y-1.5">
              {teknet.criteria.map((c) => (
                <div
                  key={c.id}
                  className="bg-[#0B0E14] border border-[#1E2636] rounded px-2.5 py-2 flex items-center justify-between gap-2 text-xs font-mono"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 ${c.passed ? 'text-emerald-400' : 'text-amber-400'}`}
                      />
                      <span className="text-slate-100 font-semibold">{c.id} · {c.label}</span>
                    </div>
                    <div className="text-[10px] text-slate-400 font-sans truncate pl-5">
                      {c.definition} (krav: {c.requirement})
                    </div>
                  </div>
                  <span className={`shrink-0 tabular-nums ${c.passed ? 'text-emerald-300' : 'text-amber-300'}`}>
                    {c.actualFormatted}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-7 bg-[#111620] border border-[#1E2636] rounded-md p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <span className="text-slate-200 font-semibold">
                HYPOTESTEST (STEG 9) · KONTROLLMODELL VS DUBBEL ÅTERKOPPLING
              </span>
              <span className="text-emerald-300 tabular-nums">
                Δ = {teknet.improvementDelta.toFixed(2)} · 95% KI [{teknet.ciLow.toFixed(2)}, {teknet.ciHigh.toFixed(2)}]
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
              <div className="bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                <span className="text-[10px] text-slate-400 block">MAE (Kontroll)</span>
                <span className="text-sm font-semibold text-amber-300">{teknet.maeControl.toFixed(2)}</span>
              </div>
              <div className="bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                <span className="text-[10px] text-slate-400 block">MAE (Dubbel Loop)</span>
                <span className="text-sm font-semibold text-emerald-300">{teknet.maeFeedback.toFixed(2)}</span>
              </div>
              <div className="bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                <span className="text-[10px] text-slate-400 block">p-värde (ensidigt)</span>
                <span className="text-sm font-semibold text-cyan-300">
                  {teknet.pValueOneSided.toExponential(2)}
                </span>
              </div>
            </div>

            <div className="overflow-x-auto border border-[#1E2636] rounded">
              <table className="w-full text-xs font-mono tabular-nums text-left">
                <thead className="bg-[#0B0E14] text-slate-400 border-b border-[#1E2636]">
                  <tr>
                    <th className="px-2.5 py-1.5">n</th>
                    <th className="px-2.5 py-1.5">Utfall x(t)</th>
                    <th className="px-2.5 py-1.5">Kontroll</th>
                    <th className="px-2.5 py-1.5">Återkoppling</th>
                    <th className="px-2.5 py-1.5">|Fel_K|</th>
                    <th className="px-2.5 py-1.5">|Fel_Å|</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2636]/70 bg-[#080B10]">
                  {teknet.samples.map((row) => (
                    <tr key={row.n}>
                      <td className="px-2.5 py-1 text-slate-400">{row.n}</td>
                      <td className="px-2.5 py-1 text-slate-100">{row.actual.toFixed(1)}</td>
                      <td className="px-2.5 py-1 text-amber-300">{row.controlPred.toFixed(1)}</td>
                      <td className="px-2.5 py-1 text-emerald-300">{row.feedbackPred.toFixed(1)}</td>
                      <td className="px-2.5 py-1 text-slate-400">{row.controlErr.toFixed(2)}</td>
                      <td className="px-2.5 py-1 text-cyan-300">{row.feedbackErr.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: SECOND BRAIN PERSISTENT MEMORY ARCHITECTURE */}
      {subTab === 'second_brain' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-4 bg-[#111620] border border-[#1E2636] rounded-md p-3.5 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-cyan-300 font-semibold flex items-center gap-1.5">
                <FolderOpen className="w-3.5 h-3.5" />
                <span>SECOND BRAIN · 5-MALLSVALV</span>
              </span>
              <button
                type="button"
                onClick={handleRunSecondBrainMaintenance}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-500/15 border border-emerald-500/45 text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>1–5 Underhåll</span>
              </button>
            </div>

            {maintainToast && (
              <div className="text-[11px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/35 rounded px-2 py-1">
                {maintainToast}
              </div>
            )}

            <div className="grid grid-cols-5 gap-1 text-[11px] font-mono">
              {(['raw', 'wiki', 'output', 'ctx', 'mem'] as SecondBrainFolder[]).map((folder) => {
                const count = vault.filter((n) => n.folder === folder).length;
                const active = activeFolder === folder;
                return (
                  <button
                    key={folder}
                    type="button"
                    onClick={() => {
                      setActiveFolder(folder);
                      const first = vault.find((n) => n.folder === folder);
                      if (first) setSelectedNoteId(first.id);
                    }}
                    className={`py-1.5 px-1 rounded border text-center cursor-pointer ${
                      active
                        ? 'bg-[#152030] border-cyan-500/55 text-cyan-200'
                        : 'bg-[#0B0E14] border-[#1E2636] text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <div>{folder}/</div>
                    <div className="text-[9px] text-slate-500">{count}</div>
                  </button>
                );
              })}
            </div>

            <div className="text-[11px] text-slate-400 font-mono">
              {FOLDER_META[activeFolder].label} — {FOLDER_META[activeFolder].desc}
            </div>

            <div className="space-y-1.5 max-h-[260px] overflow-y-auto pr-1">
              {folderNotes.map((note) => (
                <button
                  key={note.id}
                  type="button"
                  onClick={() => setSelectedNoteId(note.id)}
                  className={`w-full text-left p-2 rounded border text-xs transition-colors cursor-pointer ${
                    selectedNote?.id === note.id
                      ? 'bg-[#152030] border-cyan-500/50 text-slate-100'
                      : 'bg-[#0B0E14] border-[#1E2636] text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <span className={FOLDER_META[note.folder].color}>{note.filename}</span>
                    <span className="text-[10px] text-slate-500">{note.updatedAt}</span>
                  </div>
                  <div className="text-xs font-medium truncate mt-0.5">{note.title}</div>
                </button>
              ))}
            </div>

            {/* Manual Ingest (Automation 1: Ingest) */}
            <div className="pt-2 border-t border-[#1E2636] space-y-1.5">
              <div className="text-[11px] font-mono text-slate-400">1. INGEST (Spara ny rånot till raw/)</div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={manualIngestText}
                  onChange={(e) => setManualIngestText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleManualSecondBrainIngest();
                  }}
                  placeholder="Anteckning eller sensorobservation..."
                  className="flex-1 bg-[#0B0E14] border border-[#1E2636] rounded px-2 py-1 text-xs text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleManualSecondBrainIngest}
                  className="px-2.5 py-1 text-xs font-mono bg-cyan-500/20 border border-cyan-500/50 text-cyan-200 rounded hover:bg-cyan-500/30 cursor-pointer"
                >
                  Lagra
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-8 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between gap-3">
            {selectedNote && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#1E2636]">
                  <div>
                    <div className="text-xs font-mono text-cyan-300">
                      /{selectedNote.folder}/{selectedNote.filename}
                    </div>
                    <h3 className="text-sm font-semibold text-slate-100 mt-0.5">{selectedNote.title}</h3>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-[#0B0E14] border border-[#1E2636] text-slate-300 uppercase">
                      Källa: {selectedNote.source}
                    </span>
                    <span className="text-slate-400">{selectedNote.updatedAt}</span>
                  </div>
                </div>

                <pre className="bg-[#080B10] border border-[#1E2636] rounded p-3 text-xs font-mono text-slate-200 whitespace-pre-wrap leading-relaxed max-h-[280px] overflow-y-auto">
                  {selectedNote.content}
                </pre>

                {selectedNote.links.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                    <span className="text-slate-400">Länkad kunskap:</span>
                    {selectedNote.links.map((lk) => (
                      <span
                        key={lk}
                        className="px-2 py-0.5 rounded bg-[#0B0E14] border border-cyan-500/35 text-cyan-300"
                      >
                        {lk}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* 5-Step Second Brain Compounding Flow Strip */}
            <div className="pt-3 border-t border-[#1E2636] grid grid-cols-5 gap-2 text-center text-[10px] font-mono">
              {[
                { step: '1. Ingest', sub: 'Sensor/User → raw/' },
                { step: '2. Write', sub: 'LLM → wiki/' },
                { step: '3. Manage', sub: 'Länka ctx/' },
                { step: '4. Review', sub: 'Uppdatera CORE.md' },
                { step: '5. Maintain', sub: 'Syntes → output/' },
              ].map((st) => (
                <div key={st.step} className="bg-[#0B0E14] border border-[#1E2636] rounded p-2">
                  <div className="text-cyan-300 font-semibold">{st.step}</div>
                  <div className="text-slate-400 mt-0.5">{st.sub}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: CONSTITUTIONAL 8 Hz CARRIER BUS, dna_junk 1.766 Hz DAMPING & BLUEPRINTS */}
      {subTab === 'constitutional' && (
        <div className="space-y-4">
          <div className="bg-[#111620] border border-[#1E2636] rounded-md p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
              <span className="text-cyan-300 font-semibold flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>SVENSK GRUNDLAGSTEKNISK FLÖDESMEKANIK &amp; DÄMPNINGSLOOP</span>
              </span>
              <div className="flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
                <span className="px-2 py-0.5 rounded bg-[#0B0E14] border border-cyan-500/40 text-cyan-300">
                  Bärvåg: {constitutional.carrierHz.toFixed(3)} Hz
                </span>
                <span className="px-2 py-0.5 rounded bg-[#0B0E14] border border-amber-500/40 text-amber-300">
                  dna_junk: {constitutional.dnaJunkHz.toFixed(3)} Hz (r²={constitutional.contractionR2})
                </span>
                <span className="px-2 py-0.5 rounded bg-[#0B0E14] border border-emerald-500/40 text-emerald-300">
                  {constitutional.auditHashBn}
                </span>
              </div>
            </div>

            {/* 5-Stage Main 8.000 Hz Carrier Bus */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-2">
              {constitutional.stages.map((st) => (
                <div
                  key={st.id}
                  className={`p-3 rounded border text-xs space-y-1.5 ${
                    st.status === 'SHUNT'
                      ? 'bg-rose-500/10 border-rose-500/55'
                      : st.id === 'rf1772'
                        ? 'bg-[#0B0E14] border-amber-500/45'
                        : 'bg-[#0B0E14] border-cyan-500/40'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono">
                    <span className="font-bold text-slate-100">{st.code}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded ${
                        st.status === 'SHUNT'
                          ? 'bg-rose-500/20 text-rose-300'
                          : st.status === 'VAKTAR'
                            ? 'bg-amber-500/20 text-amber-300'
                            : 'bg-emerald-500/20 text-emerald-300'
                      }`}
                    >
                      {st.status}
                    </span>
                  </div>
                  <div className="text-[11px] font-medium text-cyan-200">{st.title}</div>
                  <p className="text-[10px] text-slate-400 leading-snug">{st.role}</p>
                </div>
              ))}
            </div>

            {/* Amber Return Damping Bus + B_n SHA-256 Audit Sink */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 pt-1">
              <div className="lg:col-span-5 bg-[#0B0E14] border border-amber-500/40 rounded p-3 space-y-2 text-xs font-mono">
                <div className="flex items-center justify-between text-amber-300 font-semibold">
                  <span>AMBER DÄMPNINGSLOOP · dna_junk (1,766 Hz)</span>
                  <span>Z={constitutional.impedanceZ.toFixed(3)}</span>
                </div>
                <p className="text-[11px] text-slate-400 font-sans">
                  Brus, förhandsfilterförsök och fasöverlast avleds automatiskt via r² = 0,4225 kontraktionsloop tillbaka till sluten jämvikt.
                </p>
                <div className="h-2 bg-[#1E2636] rounded overflow-hidden">
                  <div
                    className="h-full bg-amber-400 transition-all"
                    style={{ width: `${Math.round(constitutional.dampingShuntLoad * 100)}%` }}
                  />
                </div>
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>Avledningsbelastning: {(constitutional.dampingShuntLoad * 100).toFixed(0)}%</span>
                  <span className={constitutional.rf1772StopTriggered ? 'text-rose-300' : 'text-emerald-300'}>
                    {constitutional.rf1772StopTriggered ? 'Ω1772 SHUNT AKTIV' : 'HARMONISK JÄMVIKT'}
                  </span>
                </div>
              </div>

              <div className="lg:col-span-7 bg-[#0B0E14] border border-[#1E2636] rounded p-3 space-y-1.5 text-xs font-mono">
                <div className="flex items-center justify-between text-emerald-300 font-semibold">
                  <span>B_n (SHA-256) REVISIONSKEDJA &amp; FELARKIV (2D-NV)</span>
                  <span>KEDJA VERIFIERAD</span>
                </div>
                {constitutional.auditEntries.map((entry) => (
                  <div
                    key={entry.slot}
                    className="flex items-center justify-between gap-2 bg-[#080B10] border border-[#1E2636] rounded px-2.5 py-1.5 text-[11px]"
                  >
                    <div className="min-w-0 truncate">
                      <span className="text-amber-300 mr-2">[{entry.slot}]</span>
                      <span className="text-slate-300">{entry.event}</span>
                    </div>
                    <span className="text-emerald-300 shrink-0">{entry.hash} · {entry.status}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Embedded Architecture Blueprints Gallery */}
          <div className="bg-[#111620] border border-[#1E2636] rounded-md p-4 space-y-3">
            <div className="flex items-center justify-between text-xs font-mono">
              <span className="text-slate-200 font-semibold flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <span>ARKITEKTURRITNINGAR · FYSIK ψ/τ, 3–6–9–12, SECOND BRAIN &amp; GRUNDLAGSBUSS</span>
              </span>
              <span className="text-slate-400">{REFERENCE_BLUEPRINTS.length} integrerade källritningar</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {REFERENCE_BLUEPRINTS.map((bp) => (
                <figure
                  key={bp.src}
                  className="bg-[#080B10] border border-[#1E2636] rounded overflow-hidden flex flex-col"
                >
                  <img
                    src={bp.src}
                    alt={bp.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-32 object-cover border-b border-[#1E2636]"
                    loading="lazy"
                  />
                  <figcaption className="p-2 space-y-0.5">
                    <div className="text-[10px] font-mono text-cyan-300 uppercase">{bp.tag}</div>
                    <div className="text-xs font-medium text-slate-200 leading-snug">{bp.title}</div>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB: FYSIK ψ(r, t) & UNIVERSELL TRÖGHETSLAG X(t; τ) */}
      {subTab === 'physics_inertia' && (
        <UniversalWaveInertiaPanel
          carrierFreqHz={params.carrierFreqHz}
          metrics={metrics}
          physics={physics}
          timeSec={timeSec}
          onSetCarrierFreq={(nextFreq) => onApplyFieldCalibration({ carrierFreqHz: nextFreq })}
          onOptimizeEmiliaAngelica={onOptimizeEmiliaAngelica}
        />
      )}
    </div>
  );
};
