import { InvariantMetrics, OdinCustomFile, PipelineStageId } from '../../types/omega7834';
import { DerivedPhysicsState } from '../physicsDerivations';
import { SystemTask } from '../taskScheduler';

export interface OdinProcess {
  pid: number;
  name: string;
  subsystem: string;
  freqDomain: string;
  cpuPct: number;
  memMb: number;
  status: 'Aktiv' | 'Återställer' | 'Vilande';
}

export interface OdinVfsFile {
  path: string;
  name: string;
  directory: string;
  description: string;
  content: string;
  isUserCreated?: boolean;
  isModified?: boolean;
  updatedAt?: string;
}

export interface OdinKernelState {
  architecture: string;
  webOsBase: string;
  clockCrystalHz: number;
  nativeOperatorHz: number;
  schedulerPulseHz: number;
  gridSyncHz: number;
  processes: OdinProcess[];
  files: OdinVfsFile[];
}

export function buildOdinKernelState(
  metrics: InvariantMetrics,
  physics: DerivedPhysicsState,
  stage: PipelineStageId,
  carrierFreqHz: number,
  tasks: SystemTask[],
  customFiles: Record<string, OdinCustomFile> = {}
): OdinKernelState {
  const isRecovering = stage !== 'coherent';
  const activeTask = tasks.find((t) => t.status === 'Aktiv') ?? tasks[0];

  const processes: OdinProcess[] = [
    {
      pid: 1000,
      name: 'odinos-kernel',
      subsystem: 'HeyPuter/puter WebOS-grund',
      freqDomain: '32,768 → 1024 Hz',
      cpuPct: 3.2 + metrics.divergencePhi * 2.1,
      memMb: 128,
      status: 'Aktiv',
    },
    {
      pid: 8201,
      name: 'emilia-core',
      subsystem: 'Emilia Core (Kammare 1–5)',
      freqDomain: `${carrierFreqHz.toFixed(2)} Hz`,
      cpuPct: 12.4 + (1 - physics.negentropyRatio) * 18.0,
      memMb: 512,
      status: isRecovering ? 'Återställer' : 'Aktiv',
    },
    {
      pid: 8202,
      name: 'angelica-core',
      subsystem: 'Angelica Core (Scale Lock & Dilaton)',
      freqDomain: `${physics.meanFreqHz.toFixed(2)} Hz`,
      cpuPct: 11.8 + Math.abs(physics.scaleDeviationChi) * 42.0,
      memMb: 512,
      status: isRecovering ? 'Återställer' : 'Aktiv',
    },
    {
      pid: 8203,
      name: 'nb2-virtual-thinker',
      subsystem: 'H-ASI Omprioritering & Kognition',
      freqDomain: '40 Hz / 1024 Hz',
      cpuPct: 8.5 + (activeTask ? activeTask.priorityScore * 0.14 : 4),
      memMb: 384,
      status: 'Aktiv',
    },
    {
      pid: 8200,
      name: 'vortex-shield',
      subsystem: 'TF1766 & Navier–Stokes R_n-vakt',
      freqDomain: '125 ms / 8.0 Hz',
      cpuPct: 4.1 + physics.enstrophyE * 9.5,
      memMb: 192,
      status: physics.navierStokesSpiral.allShellsRegular ? 'Aktiv' : 'Återställer',
    },
    {
      pid: 3000,
      name: 'odysseus-bridge',
      subsystem: 'Människa–AI-gränssnitt',
      freqDomain: 'Event-driven',
      cpuPct: 2.4,
      memMb: 256,
      status: 'Aktiv',
    },
  ];

  const files: OdinVfsFile[] = [
    {
      path: '/boot/clock.cfg',
      name: 'clock.cfg',
      directory: '/boot',
      description: 'Kristalloscillator och frekvensdelare',
      content: [
        '# OdinOS Klockhierarki',
        'WEBOS_BASE=HeyPuter/puter (Virtual Desktop Kernel)',
        'CRYSTAL_OSC_HZ=32768',
        'NATIVE_OPERATOR_HZ=1024',
        `SCHEDULER_PULSE_HZ=${carrierFreqHz.toFixed(4)}`,
        `CASCADE_TICK_MS=${(1000 / Math.max(0.1, carrierFreqHz)).toFixed(2)}`,
        'GRID_SYNC_HZ=50.0',
      ].join('\n'),
    },
    {
      path: '/core/emilia.mod',
      name: 'emilia.mod',
      directory: '/core',
      description: 'Emilia Core · Spektralkammare & Negentropi',
      content: [
        '[EMILIA_CORE]',
        `COHERENCE_R=${metrics.orderParameterR.toFixed(4)}`,
        `ORGANIZATION_INDEX=${physics.organizationIndex.toFixed(4)}`,
        `CAUSAL_ENTROPY_NATS=${physics.causalEntropyNats.toFixed(4)}`,
        `DOMINANT_CHAMBER=${physics.dominantChamberId}`,
        `TOTAL_ENERGY_DENSITY=${physics.totalEnergyDensityJPerM3.toExponential(3)} J/m^3`,
      ].join('\n'),
    },
    {
      path: '/core/angelica.mod',
      name: 'angelica.mod',
      directory: '/core',
      description: 'Angelica Core · Dilaton & Scale Lock',
      content: [
        '[ANGELICA_CORE]',
        `SCALE_LOCK_SCORE=${physics.governanceScaleLock.totalScaleLockScore}/10`,
        `SCALE_DEVIATION_CHI=${physics.scaleDeviationChi.toFixed(5)}`,
        `DILATON_PHI=${physics.dilatonGravity.dilatonPhi.toFixed(4)}`,
        `THIN_SHELL_RATIO=${physics.dilatonGravity.thinShellRatio.toFixed(5)}`,
        `CASSINI_GAMMA_ERR=${physics.dilatonGravity.cassiniDeltaGamma.toExponential(3)}`,
      ].join('\n'),
    },
    {
      path: '/sys/vortex-shield.pid',
      name: 'vortex-shield.pid',
      directory: '/sys',
      description: 'VortexShield PID 8200 & Regularitet',
      content: [
        'PID=8200',
        `ACTIVE_STAGE=${stage}`,
        `ENSTROPHY_E=${physics.enstrophyE.toFixed(4)}`,
        `MAX_SPIRAL_RN=${physics.navierStokesSpiral.maxRatioRn.toFixed(4)}`,
        `REGULARITY_PASS=${physics.navierStokesSpiral.allShellsRegular}`,
        `LUHN_PARITY_DELTA=${physics.dnaParity.luhnParityDelta}`,
      ].join('\n'),
    },
    {
      path: '/tf1766/invariants.json',
      name: 'invariants.json',
      directory: '/tf1766',
      description: 'TF1766 realtidsinvarianter & DNA-sträng',
      content: JSON.stringify(
        {
          allGatesPassed: physics.governanceScaleLock.allGatesPassed,
          orderParameterR: Number(metrics.orderParameterR.toFixed(4)),
          invariantResidualK: Number(metrics.invariantResidualK.toFixed(5)),
          orchOrTauMs: Number((physics.orchOrEvolution.orchOrTauSec * 1000).toFixed(5)),
          canonicalDna: physics.dnaParity.canonicalStrand,
          liveDnaForward: physics.dnaParity.liveStrandForward,
          luhnDelta: physics.dnaParity.luhnParityDelta,
        },
        null,
        2
      ),
    },
  ];

  const mergedFiles: OdinVfsFile[] = files.map((sysFile) => {
    const override = customFiles[sysFile.path];
    if (!override) return sysFile;
    return {
      ...sysFile,
      description: override.description || sysFile.description,
      content: override.content,
      isModified: true,
      updatedAt: override.updatedAt,
    };
  });

  const existingPaths = new Set(mergedFiles.map((f) => f.path));
  Object.values(customFiles).forEach((cf) => {
    if (existingPaths.has(cf.path)) return;
    const normalized = cf.path.startsWith('/') ? cf.path : `/${cf.path}`;
    const segments = normalized.split('/').filter(Boolean);
    const name = segments[segments.length - 1] ?? 'note.txt';
    const directory =
      segments.length > 1 ? `/${segments.slice(0, -1).join('/')}` : '/dna_minne';
    mergedFiles.push({
      path: normalized,
      name,
      directory,
      description: cf.description || 'Användarfil i .dna_minne',
      content: cf.content,
      isUserCreated: true,
      isModified: true,
      updatedAt: cf.updatedAt,
    });
  });

  return {
    architecture: 'OdinOS · H-ASI Co-Workspace',
    webOsBase: 'HeyPuter/puter WebOS-modell',
    clockCrystalHz: 32768,
    nativeOperatorHz: 1024,
    schedulerPulseHz: carrierFreqHz,
    gridSyncHz: 50.0,
    processes,
    files: mergedFiles,
  };
}

export interface OdysseusCommandResult {
  lines: string[];
  action?: 'drift' | 'heal' | 'reprioritize' | 'clear' | 'write_file';
  writePayload?: { path: string; content: string };
}

export function executeOdysseusCommand(
  rawInput: string,
  kernel: OdinKernelState,
  metrics: InvariantMetrics,
  physics: DerivedPhysicsState,
  tasks: SystemTask[]
): OdysseusCommandResult {
  const trimmed = rawInput.trim();
  const [cmd, arg] = trimmed.split(/\s+/);
  const lower = (cmd || '').toLowerCase();

  if (lower === 'clear') {
    return { lines: [], action: 'clear' };
  }

  if (lower === 'help' || lower === '?') {
    return {
      lines: [
        'Tillgängliga kommandon i Odysseus (port 3000):',
        '  ps                     Lista aktiva OdinOS-processer',
        '  ls                     Lista virtuellt filsystem (.dna_minne)',
        '  cat <sökväg>           Visa filinnehåll (t.ex. cat /dna_minne/operator.log)',
        '  write <sökväg> <text>  Skriv/skapa fil i OdinOS filsystem',
        '  physics                Beräknade värden (m_eq, χ, Φ_dilaton, R_n, 𝒪)',
        '  tasks                  Visa topp-3 prioriterade uppgifter',
        '  drift                  Injicera global fasdrift i Ω7834-loopen',
        '  heal                   Starta 0D/8 Hz-återställning',
        '  clear                  Rensa terminalen',
      ],
    };
  }

  if (lower === 'write') {
    const rest = trimmed.slice(cmd.length).trim();
    const firstSpace = rest.indexOf(' ');
    if (firstSpace <= 0) {
      return { lines: ['Användning: write /dna_minne/fil.txt Ditt textinnehåll här'] };
    }
    const targetPath = rest.slice(0, firstSpace).trim();
    const textContent = rest.slice(firstSpace + 1).trim();
    const normalizedPath = targetPath.startsWith('/') ? targetPath : `/dna_minne/${targetPath}`;
    return {
      lines: [`Sparade ${textContent.length} tecken till ${normalizedPath} (lokalt sparad).`],
      action: 'write_file',
      writePayload: { path: normalizedPath, content: textContent },
    };
  }

  if (lower === 'ps') {
    const rows = kernel.processes.map(
      (p) =>
        `${String(p.pid).padEnd(6)} ${p.name.padEnd(21)} ${p.freqDomain.padEnd(16)} ${p.cpuPct.toFixed(1).padStart(5)}%  ${p.status}`
    );
    return {
      lines: ['PID    PROCESS               FREKVENS         CPU    STATUS', ...rows],
    };
  }

  if (lower === 'ls') {
    return {
      lines: kernel.files.map((f) => `${f.path.padEnd(26)} — ${f.description}`),
    };
  }

  if (lower === 'cat') {
    if (!arg) {
      return { lines: ['Ange filväg, t.ex.: cat /boot/clock.cfg'] };
    }
    const found = kernel.files.find((f) => f.path === arg || f.name === arg);
    if (!found) {
      return { lines: [`Filen hittades inte: ${arg}`] };
    }
    return { lines: [`--- ${found.path} ---`, ...found.content.split('\n')] };
  }

  if (lower === 'physics') {
    return {
      lines: [
        `Koherens r(t)         = ${metrics.orderParameterR.toFixed(4)}`,
        `Organisation 𝒪(t)     = ${(physics.organizationIndex * 100).toFixed(2)}%`,
        `m_eq = h·f̄/c²         = ${physics.meanMassEqKg.toExponential(3)} kg`,
        `Skalavvikelse χ       = ${physics.scaleDeviationChi.toFixed(5)}`,
        `Dilatonfält Φ/Φ₀      = ${physics.dilatonGravity.dilatonPhi.toFixed(4)}`,
        `Max spiral-kvot R_n   = ${physics.navierStokesSpiral.maxRatioRn.toFixed(4)} (< 1: ${physics.navierStokesSpiral.allShellsRegular})`,
        `Luhn Mod-10 Δ         = ${physics.dnaParity.luhnParityDelta}`,
      ],
    };
  }

  if (lower === 'tasks') {
    const top = tasks.slice(0, 4).map(
      (t) => `#${t.currentRank} [${t.priorityScore.toFixed(1)}] ${t.title} (${t.rationale})`
    );
    return {
      lines: ['Aktuell Ω7834-prioriteringskö:', ...top],
      action: 'reprioritize',
    };
  }

  if (lower === 'drift') {
    return {
      lines: ['Injicerar global fasdrift i Ω7834-fältet...'],
      action: 'drift',
    };
  }

  if (lower === 'heal') {
    return {
      lines: ['Aktiverar 0D-återgång och bärvågssynkronisering...'],
      action: 'heal',
    };
  }

  return {
    lines: [`Okänt kommando: "${trimmed}". Skriv "help" för kommandolista.`],
  };
}
