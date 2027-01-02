import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  Bot,
  Compass,
  Cpu,
  Edit3,
  ExternalLink,
  FilePlus,
  FolderOpen,
  GitBranch,
  KeyRound,
  Grid2x2,
  Image as ImageIcon,
  Layers,
  Network,
  Orbit,
  Play,
  Plus,
  RotateCcw,
  Save,
  Smartphone,
  Terminal,
  Trash2,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  executeOdysseusCommand,
  OdinKernelState,
} from '../../engine/modules/odinOsKernelModule';
import {
  ChatInteractionMode,
  ChatScopeFilter,
  OdinSkill,
  SharedChatMessage,
  SWARM_TOPOLOGIES,
  SwarmAgent,
  SwarmTopology,
} from '../../engine/modules/odinOsSkillsSwarmModule';
import { DerivedPhysicsState } from '../../engine/physicsDerivations';
import { LlmSetupWindow } from './LlmSetupWindow';
import { SystemTask } from '../../engine/taskScheduler';
import {
  AgentToolAction,
  AppTabId,
  Eta7834FeedbackState,
  InvariantMetrics,
  OdinAppId,
  OdinCliMacro,
} from '../../types/omega7834';
import { AngelicaOdinChat, ChatDispatchRequest } from './AngelicaOdinChat';
import { CoreArchitectureOsPanel } from './CoreArchitectureOsPanel';
import { InsideOut36912Panel } from './InsideOut36912Panel';
import { OdinWindowFrame, OdinWindowState } from './OdinWindowFrame';

const VORTEX_DNA_WALLPAPER_URL =
  '/assets/aistudio/Vortex-DNA__Odens__ga_och_Freja_695866e6.png';
const DOUBLE_TORUS_IMAGE_URL =
  '/assets/aistudio/image_24445d0f_4eaecbd7.jpg';
const PHYSICS_ATLAS_IMAGE_URL =
  '/assets/aistudio/Futuristisk_atlas_f_r_kunskap_och_fysik__1__-_kopia_ce2a47f7.png';

export interface OdinWindowOpenRequest {
  id: number;
  windowId: OdinAppId;
}

export interface OdinCliMacroRequest {
  id: number;
  label?: string;
  commands: string[];
}

interface DesktopAppMeta {
  id: OdinAppId;
  shortLabel: string;
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  accentClass: string;
}

const DESKTOP_APPS: DesktopAppMeta[] = [
  {
    id: 'builder',
    shortLabel: '3-6-9-12 Bygge',
    title: 'OdenOS 3-6-9-12 Självbygge',
    subtitle: 'Inifrån & Ut · S20 LLM',
    icon: <GitBranch className="w-4 h-4" />,
    accentClass: 'text-amber-300',
  },
  {
    id: 'arch',
    shortLabel: 'Core Arch & OS',
    title: 'OdenOS Core Architecture & OS',
    subtitle: 'L0–L3 · S20 · Quadralith',
    icon: <Smartphone className="w-4 h-4" />,
    accentClass: 'text-cyan-300',
  },
  {
    id: 'angelica',
    shortLabel: 'Angelica AI',
    title: 'Angelica AI-konsol',
    subtitle: 'Chat · Agent · CLI',
    icon: <Bot className="w-4 h-4" />,
    accentClass: 'text-cyan-300',
  },
  {
    id: 'llm',
    shortLabel: 'LLM setup',
    title: 'LLM setup',
    subtitle: 'Grok · Gemini · ChatGPT · lokalt',
    icon: <KeyRound className="w-4 h-4" />,
    accentClass: 'text-amber-300',
  },
  {
    id: 'cli',
    shortLabel: 'Odysseus CLI',
    title: 'Odysseus · Människa–AI CLI',
    subtitle: 'Port 3000',
    icon: <Terminal className="w-4 h-4" />,
    accentClass: 'text-amber-300',
  },
  {
    id: 'kernel',
    shortLabel: 'Kärna & Proc',
    title: 'OdinOS Kärna & Processer',
    subtitle: '32,768 Hz → 8 Hz',
    icon: <Activity className="w-4 h-4" />,
    accentClass: 'text-emerald-300',
  },
  {
    id: 'fs',
    shortLabel: 'Filsystem',
    title: 'Virtuellt Filsystem (.dna_minne)',
    subtitle: '/odinOS',
    icon: <FolderOpen className="w-4 h-4" />,
    accentClass: 'text-cyan-300',
  },
  {
    id: 'skills',
    shortLabel: 'Skills-meny',
    title: 'OdinOS Skills-meny',
    subtitle: 'Färdigheter',
    icon: <Zap className="w-4 h-4" />,
    accentClass: 'text-emerald-300',
  },
  {
    id: 'swarm',
    shortLabel: 'Swarm-meny',
    title: 'OdinOS Swarm-meny',
    subtitle: 'Multi-agent',
    icon: <Network className="w-4 h-4" />,
    accentClass: 'text-cyan-300',
  },
  {
    id: 'torus',
    shortLabel: 'Double Torus',
    title: 'Double Torus Visual Thinker',
    subtitle: 'Ω¹² / Vortex-DNA',
    icon: <Orbit className="w-4 h-4" />,
    accentClass: 'text-amber-300',
  },
  {
    id: 'atlas',
    shortLabel: 'Physics Atlas',
    title: 'Visual Physics Knowledge Atlas',
    subtitle: 'UPI · VR-ASI-CO',
    icon: <Compass className="w-4 h-4" />,
    accentClass: 'text-emerald-300',
  },
];

export function createDefaultOdinWindows(): Record<OdinAppId, OdinWindowState> {
  return {
    builder: {
      id: 'builder',
      title: 'OdenOS 3-6-9-12 Självbygge',
      subtitle: 'Inifrån & Ut · S20 LLM',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      x: 148,
      y: 34,
      width: 620,
      height: 600,
      minWidth: 360,
      minHeight: 360,
      zIndex: 14,
    },
    arch: {
      id: 'arch',
      title: 'OdenOS Core Architecture & OS',
      subtitle: 'L0–L3 · S20 · Quadralith',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      x: 132,
      y: 28,
      width: 600,
      height: 580,
      minWidth: 360,
      minHeight: 360,
      zIndex: 13,
    },
    angelica: {
      id: 'angelica',
      title: 'Angelica AI-konsol',
      subtitle: 'Chat · Agent · CLI',
      isOpen: true,
      isMinimized: false,
      isMaximized: false,
      x: 560,
      y: 22,
      width: 620,
      height: 590,
      minWidth: 380,
      minHeight: 340,
      zIndex: 12,
    },
    kernel: {
      id: 'kernel',
      title: 'OdinOS Kärna & Processer',
      subtitle: '32,768 Hz → 8 Hz',
      isOpen: true,
      isMinimized: false,
      isMaximized: false,
      x: 124,
      y: 22,
      width: 420,
      height: 365,
      minWidth: 340,
      minHeight: 260,
      zIndex: 11,
    },
    cli: {
      id: 'cli',
      title: 'Odysseus · Människa–AI CLI',
      subtitle: 'Port 3000',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      x: 124,
      y: 400,
      width: 420,
      height: 280,
      minWidth: 320,
      minHeight: 220,
      zIndex: 10,
    },
    fs: {
      id: 'fs',
      title: 'Virtuellt Filsystem (.dna_minne)',
      subtitle: '/odinOS',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      x: 164,
      y: 56,
      width: 460,
      height: 410,
      minWidth: 340,
      minHeight: 260,
      zIndex: 9,
    },
    skills: {
      id: 'skills',
      title: 'OdinOS Skills-meny',
      subtitle: 'Agent & CLI',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      x: 204,
      y: 78,
      width: 540,
      height: 450,
      minWidth: 360,
      minHeight: 300,
      zIndex: 8,
    },
    swarm: {
      id: 'swarm',
      title: 'OdinOS Swarm-meny',
      subtitle: 'Multi-agent',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      x: 244,
      y: 96,
      width: 540,
      height: 450,
      minWidth: 360,
      minHeight: 300,
      zIndex: 7,
    },
    torus: {
      id: 'torus',
      title: 'Double Torus Visual Thinker',
      subtitle: 'Ω¹² / Vortex-DNA',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      x: 190,
      y: 36,
      width: 540,
      height: 600,
      minWidth: 360,
      minHeight: 340,
      zIndex: 6,
    },
    atlas: {
      id: 'atlas',
      title: 'Visual Physics Knowledge Atlas',
      subtitle: 'UPI · VR-ASI-CO',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      x: 160,
      y: 44,
      width: 780,
      height: 520,
      minWidth: 420,
      minHeight: 300,
      zIndex: 5,
    },
    llm: {
      id: 'llm',
      title: 'LLM setup',
      subtitle: 'Grok · Gemini · ChatGPT · lokalt',
      isOpen: false,
      isMinimized: false,
      isMaximized: false,
      x: 96,
      y: 48,
      width: 460,
      height: 560,
      minWidth: 320,
      minHeight: 280,
      zIndex: 16,
    },
  };
}

interface OdinOsWebOsPanelProps {
  activeTab: AppTabId;
  onNavigateTab: (tab: AppTabId) => void;
  kernel: OdinKernelState;
  metrics: InvariantMetrics;
  physics: DerivedPhysicsState;
  eta7834: Eta7834FeedbackState;
  tasks: SystemTask[];
  messages: SharedChatMessage[];
  onChangeMessages: React.Dispatch<React.SetStateAction<SharedChatMessage[]>>;
  scopeFilter: ChatScopeFilter;
  onChangeScopeFilter: (scope: ChatScopeFilter) => void;
  chatMode: ChatInteractionMode;
  onChangeChatMode: (mode: ChatInteractionMode) => void;
  skills: OdinSkill[];
  onToggleSkill: (skillId: string) => void;
  onRunSkill: (skill: OdinSkill) => void;
  swarmAgents: SwarmAgent[];
  swarmTopology: SwarmTopology;
  onToggleSwarmAgent: (agentId: string) => void;
  onChangeSwarmTopology: (topology: SwarmTopology) => void;
  onRunSwarmSync: () => void;
  externalTrigger: ChatDispatchRequest | null;
  fillScreen?: boolean;
  windows: Record<OdinAppId, OdinWindowState>;
  onChangeWindows: React.Dispatch<React.SetStateAction<Record<OdinAppId, OdinWindowState>>>;
  wallpaperMode: 'discreet' | 'full';
  onChangeWallpaperMode: React.Dispatch<React.SetStateAction<'discreet' | 'full'>>;
  onSaveVfsFile: (path: string, content: string, description?: string) => void;
  onDeleteVfsFile: (path: string) => void;
  cliMacros: OdinCliMacro[];
  onAddCliMacro: (name: string, description: string, commands: string[]) => void;
  onDeleteCliMacro: (macroId: string) => void;
  windowOpenRequest: OdinWindowOpenRequest | null;
  cliMacroRequest: OdinCliMacroRequest | null;
  onExecuteToolActions: (actions: AgentToolAction[]) => string[];
  onResetSavedWorkspace: () => void;
  onTriggerDrift: () => void;
  onTriggerHeal: () => void;
  onForceReprioritize: () => void;
}

export const OdinOsWebOsPanel: React.FC<OdinOsWebOsPanelProps> = ({
  activeTab,
  onNavigateTab,
  kernel,
  metrics,
  physics,
  eta7834,
  tasks,
  messages,
  onChangeMessages,
  scopeFilter,
  onChangeScopeFilter,
  chatMode,
  onChangeChatMode,
  skills,
  onToggleSkill,
  onRunSkill,
  swarmAgents,
  swarmTopology,
  onToggleSwarmAgent,
  onChangeSwarmTopology,
  onRunSwarmSync,
  externalTrigger,
  fillScreen = false,
  windows,
  onChangeWindows: setWindows,
  wallpaperMode,
  onChangeWallpaperMode: setWallpaperMode,
  onSaveVfsFile,
  onDeleteVfsFile,
  cliMacros,
  onAddCliMacro,
  onDeleteCliMacro,
  windowOpenRequest,
  cliMacroRequest,
  onExecuteToolActions,
  onResetSavedWorkspace,
  onTriggerDrift,
  onTriggerHeal,
  onForceReprioritize,
}) => {
  const desktopRef = useRef<HTMLDivElement | null>(null);
  const topZRef = useRef<number>(
    Math.max(
      20,
      ...(Object.values(windows) as OdinWindowState[]).map((w) => w.zIndex)
    )
  );
  const lastWindowReqIdRef = useRef<number>(0);
  const lastMacroReqIdRef = useRef<number>(0);

  const [wallpaperFailed, setWallpaperFailed] = useState<boolean>(false);
  const [mobileActiveApp, setMobileActiveApp] = useState<OdinAppId | null>(() => {
    if (typeof window === 'undefined') return 'arch';
    const sp = new URLSearchParams(window.location.search);
    const appParam = sp.get('app') as OdinAppId | null;
    if (appParam && DESKTOP_APPS.some((a) => a.id === appParam)) return appParam;
    return sp.get('mobile') === '1' ? 'arch' : null;
  });
  const [torusZoom, setTorusZoom] = useState<boolean>(false);
  const [atlasZoom, setAtlasZoom] = useState<boolean>(false);
  const [confirmClearProfile, setConfirmClearProfile] = useState<boolean>(false);

  // VFS editor state
  const [selectedFilePath, setSelectedFilePath] = useState<string>('/dna_minne/operator.log');
  const [isEditingFile, setIsEditingFile] = useState<boolean>(false);
  const [editDraftContent, setEditDraftContent] = useState<string>('');
  const [isCreatingFile, setIsCreatingFile] = useState<boolean>(false);
  const [newFilePath, setNewFilePath] = useState<string>('/dna_minne/anteckning.md');
  const [newFileDesc, setNewFileDesc] = useState<string>('');
  const [newFileContent, setNewFileContent] = useState<string>('');

  // Odysseus CLI & Macro builder state
  const [cliInput, setCliInput] = useState<string>('');
  const [terminalLog, setTerminalLog] = useState<string[]>([
    'Odysseus CLI (port 3000) · OdinOS Virtuellt Skrivbord redo.',
    'Skriv "help", "ps", "ls", "write /dna_minne/fil.txt text" eller kör ett makro nedan.',
  ]);
  const [showNewMacroForm, setShowNewMacroForm] = useState<boolean>(false);
  const [macroName, setMacroName] = useState<string>('');
  const [macroCommandsText, setMacroCommandsText] = useState<string>('');

  const [skillCategoryFilter, setSkillCategoryFilter] = useState<
    'Alla' | OdinSkill['category']
  >('Alla');

  const activeFile =
    kernel.files.find((f) => f.path === selectedFilePath) ?? kernel.files[0];

  const activeWindowId = useMemo(() => {
    let bestId: string | null = null;
    let maxZ = -1;
    (Object.values(windows) as OdinWindowState[]).forEach((w) => {
      if (w.isOpen && !w.isMinimized && w.zIndex > maxZ) {
        maxZ = w.zIndex;
        bestId = w.id;
      }
    });
    return bestId;
  }, [windows]);

  const bringToFront = (id: string) => {
    const appId = id as OdinAppId;
    topZRef.current += 1;
    const nextZ = topZRef.current;
    setWindows((prev) => ({
      ...prev,
      [appId]: {
        ...prev[appId],
        zIndex: nextZ,
      },
    }));
  };

  const openOrFocusApp = useCallback(
    (appId: OdinAppId) => {
      setMobileActiveApp(appId);
      topZRef.current += 1;
      const nextZ = topZRef.current;
      setWindows((prev) => {
        const target = prev[appId];
        if (!target) return prev;
        const desktopW = desktopRef.current?.clientWidth ?? 1240;
        const desktopH = desktopRef.current?.clientHeight ?? 700;
        const clampedW = Math.min(target.width, Math.max(target.minWidth, desktopW - 140));
        const clampedH = Math.min(target.height, Math.max(target.minHeight, desktopH - 36));
        const clampedX = Math.max(
          112,
          Math.min(target.x, Math.max(112, desktopW - clampedW - 12))
        );
        const clampedY = Math.max(
          12,
          Math.min(target.y, Math.max(12, desktopH - clampedH - 12))
        );
        return {
          ...prev,
          [appId]: {
            ...target,
            isOpen: true,
            isMinimized: false,
            x: clampedX,
            y: clampedY,
            width: clampedW,
            height: clampedH,
            zIndex: nextZ,
          },
        };
      });
    },
    [setWindows]
  );

  const handleCloseWindow = (id: string) => {
    const appId = id as OdinAppId;
    setWindows((prev) => ({
      ...prev,
      [appId]: { ...prev[appId], isOpen: false, isMinimized: false, isMaximized: false },
    }));
  };

  const handleMinimizeWindow = (id: string) => {
    const appId = id as OdinAppId;
    setWindows((prev) => ({
      ...prev,
      [appId]: { ...prev[appId], isMinimized: true },
    }));
  };

  const handleToggleMaximize = (id: string) => {
    const appId = id as OdinAppId;
    topZRef.current += 1;
    const nextZ = topZRef.current;
    setWindows((prev) => ({
      ...prev,
      [appId]: {
        ...prev[appId],
        isMaximized: !prev[appId].isMaximized,
        zIndex: nextZ,
      },
    }));
  };

  const handleMoveWindow = (id: string, x: number, y: number) => {
    const appId = id as OdinAppId;
    setWindows((prev) => ({
      ...prev,
      [appId]: { ...prev[appId], x, y },
    }));
  };

  const handleResizeWindow = (id: string, width: number, height: number) => {
    const appId = id as OdinAppId;
    setWindows((prev) => ({
      ...prev,
      [appId]: { ...prev[appId], width, height },
    }));
  };

  const handleCascadeWindows = () => {
    const desktopW = desktopRef.current?.clientWidth ?? 1240;
    const desktopH = desktopRef.current?.clientHeight ?? 700;
    setWindows((prev) => {
      const next = { ...prev };
      const openIds = (Object.keys(next) as OdinAppId[]).filter((id) => next[id].isOpen);
      openIds.forEach((id, idx) => {
        topZRef.current += 1;
        const w = Math.min(next[id].width, Math.max(next[id].minWidth, desktopW - 180));
        const h = Math.min(next[id].height, Math.max(next[id].minHeight, desktopH - 90));
        next[id] = {
          ...next[id],
          isMinimized: false,
          isMaximized: false,
          x: Math.min(desktopW - w - 12, 122 + idx * 34),
          y: Math.min(desktopH - h - 12, 18 + idx * 30),
          width: w,
          height: h,
          zIndex: topZRef.current,
        };
      });
      return next;
    });
  };

  const handleTileWindows = () => {
    const desktopW = desktopRef.current?.clientWidth ?? 1240;
    const desktopH = desktopRef.current?.clientHeight ?? 700;
    const leftOffset = 116;
    const availW = Math.max(360, desktopW - leftOffset - 12);
    const availH = Math.max(320, desktopH - 20);

    setWindows((prev) => {
      const next = { ...prev };
      const openIds = (Object.keys(next) as OdinAppId[]).filter((id) => next[id].isOpen);
      const count = openIds.length;
      if (count === 0) return next;
      const cols = count === 1 ? 1 : 2;
      const rows = Math.ceil(count / cols);
      const cellW = Math.floor((availW - (cols - 1) * 10) / cols);
      const cellH = Math.floor((availH - (rows - 1) * 10) / rows);

      openIds.forEach((id, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        topZRef.current += 1;
        next[id] = {
          ...next[id],
          isMinimized: false,
          isMaximized: false,
          x: leftOffset + col * (cellW + 10),
          y: 10 + row * (cellH + 10),
          width: Math.max(next[id].minWidth, cellW),
          height: Math.max(next[id].minHeight, cellH),
          zIndex: topZRef.current,
        };
      });
      return next;
    });
  };

  const handleResetDesktop = () => {
    topZRef.current = 20;
    const fresh = createDefaultOdinWindows();
    const desktopW = desktopRef.current?.clientWidth ?? 1240;
    if (desktopW < 1180) {
      fresh.kernel.x = 114;
      fresh.kernel.width = Math.max(340, Math.floor((desktopW - 134) * 0.43));
      fresh.angelica.x = fresh.kernel.x + fresh.kernel.width + 10;
      fresh.angelica.width = Math.max(380, desktopW - fresh.angelica.x - 10);
    }
    setWindows(fresh);
  };

  const handleTaskbarClick = (appId: OdinAppId) => {
    const win = windows[appId];
    if (!win.isOpen) {
      openOrFocusApp(appId);
      return;
    }
    if (win.isMinimized) {
      openOrFocusApp(appId);
    } else if (activeWindowId === appId) {
      handleMinimizeWindow(appId);
    } else {
      bringToFront(appId);
    }
  };

  const handleRunSkillAndFocusChat = (skill: OdinSkill) => {
    onRunSkill(skill);
    openOrFocusApp('angelica');
  };

  const handleRunSwarmAndFocusChat = () => {
    onRunSwarmSync();
    openOrFocusApp('angelica');
  };

  const runCliCommand = useCallback(
    (commandText: string) => {
      const trimmed = commandText.trim();
      if (!trimmed) return;
      const res = executeOdysseusCommand(trimmed, kernel, metrics, physics, tasks);

      if (res.action === 'clear') {
        setTerminalLog([]);
      } else {
        setTerminalLog((prev) =>
          [...prev, `odysseus> ${trimmed}`, ...res.lines].slice(-80)
        );
      }

      if (res.action === 'drift') onTriggerDrift();
      if (res.action === 'heal') onTriggerHeal();
      if (res.action === 'reprioritize') onForceReprioritize();
      if (res.action === 'write_file' && res.writePayload) {
        onSaveVfsFile(
          res.writePayload.path,
          res.writePayload.content,
          'Skapad via Odysseus CLI'
        );
        setSelectedFilePath(res.writePayload.path);
      }
    },
    [
      kernel,
      metrics,
      onForceReprioritize,
      onSaveVfsFile,
      onTriggerDrift,
      onTriggerHeal,
      physics,
      tasks,
    ]
  );

  const runCliMacroSequence = useCallback(
    (label: string, commands: string[]) => {
      setTerminalLog((prev) =>
        [...prev, `--- Makro: ${label} (${commands.length} kommandon) ---`].slice(-80)
      );
      commands.forEach((cmd) => runCliCommand(cmd));
    },
    [runCliCommand]
  );

  useEffect(() => {
    if (!windowOpenRequest || windowOpenRequest.id === lastWindowReqIdRef.current) return;
    lastWindowReqIdRef.current = windowOpenRequest.id;
    openOrFocusApp(windowOpenRequest.windowId);
  }, [openOrFocusApp, windowOpenRequest]);

  useEffect(() => {
    if (!cliMacroRequest || cliMacroRequest.id === lastMacroReqIdRef.current) return;
    lastMacroReqIdRef.current = cliMacroRequest.id;
    openOrFocusApp('cli');
    runCliMacroSequence(
      cliMacroRequest.label || 'Angelica Agent-makro',
      cliMacroRequest.commands
    );
  }, [cliMacroRequest, openOrFocusApp, runCliMacroSequence]);

  const handleStartEditFile = () => {
    setIsCreatingFile(false);
    setEditDraftContent(activeFile.content);
    setIsEditingFile(true);
  };

  const handleSaveEditedFile = () => {
    onSaveVfsFile(activeFile.path, editDraftContent, activeFile.description);
    setIsEditingFile(false);
  };

  const handleCreateNewFile = (e: React.FormEvent) => {
    e.preventDefault();
    const rawPath = newFilePath.trim();
    if (!rawPath) return;
    const normalized = rawPath.startsWith('/') ? rawPath : `/dna_minne/${rawPath}`;
    onSaveVfsFile(
      normalized,
      newFileContent.trim() || '# Ny fil i .dna_minne\n',
      newFileDesc.trim() || 'Användarskapad fil i .dna_minne'
    );
    setSelectedFilePath(normalized);
    setIsCreatingFile(false);
    setIsEditingFile(false);
    setNewFilePath('/dna_minne/anteckning.md');
    setNewFileDesc('');
    setNewFileContent('');
  };

  const handleCreateMacro = (e: React.FormEvent) => {
    e.preventDefault();
    const name = macroName.trim();
    const cmds = macroCommandsText
      .split(/[;\n]/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!name || cmds.length === 0) return;
    onAddCliMacro(name, `Eget makro (${cmds.join(' → ')})`, cmds);
    setMacroName('');
    setMacroCommandsText('');
    setShowNewMacroForm(false);
  };

  const openTaskbarWindows = (Object.values(windows) as OdinWindowState[]).filter(
    (w) => w.isOpen
  );

  const visibleSkills =
    skillCategoryFilter === 'Alla'
      ? skills
      : skills.filter((s) => s.category === skillCategoryFilter);
  const enabledSwarmCount = swarmAgents.filter((a) => a.enabled).length;
  const activeTopologySpec =
    SWARM_TOPOLOGIES.find((t) => t.id === swarmTopology) ?? SWARM_TOPOLOGIES[0];

  const renderWindowContent = (appId: OdinAppId) => {
    switch (appId) {
      case 'builder':
        return (
          <InsideOut36912Panel
            kernel={kernel}
            metrics={metrics}
            physics={physics}
            eta7834={eta7834}
            onOpenApp={openOrFocusApp}
            onTriggerDrift={onTriggerDrift}
            onTriggerHeal={onTriggerHeal}
            onForceReprioritize={onForceReprioritize}
          />
        );

      case 'arch':
        return (
          <CoreArchitectureOsPanel
            kernel={kernel}
            metrics={metrics}
            physics={physics}
            eta7834={eta7834}
            tasks={tasks}
            enabledSkillCount={skills.filter((s) => s.enabled).length}
            totalSkillCount={skills.length}
            enabledSwarmCount={enabledSwarmCount}
            totalSwarmCount={swarmAgents.length}
            onOpenApp={openOrFocusApp}
            onTriggerDrift={onTriggerDrift}
            onTriggerHeal={onTriggerHeal}
            onForceReprioritize={onForceReprioritize}
          />
        );

      case 'llm':
        return <LlmSetupWindow />;

      case 'angelica':
        return (
          <AngelicaOdinChat
            variant="window"
            activeTab={activeTab}
            messages={messages}
            onChangeMessages={onChangeMessages}
            scopeFilter={scopeFilter}
            onChangeScopeFilter={onChangeScopeFilter}
            kernel={kernel}
            metrics={metrics}
            physics={physics}
            eta7834={eta7834}
            tasks={tasks}
            schedulerPulseHz={kernel.schedulerPulseHz}
            chatMode={chatMode}
            onChangeChatMode={onChangeChatMode}
            skills={skills}
            swarmAgents={swarmAgents}
            swarmTopology={swarmTopology}
            externalTrigger={externalTrigger}
            onTriggerDrift={onTriggerDrift}
            onTriggerHeal={onTriggerHeal}
            onForceReprioritize={onForceReprioritize}
            onExecuteToolActions={onExecuteToolActions}
            onWriteVfsFile={onSaveVfsFile}
          />
        );

      case 'kernel':
        return (
          <div className="flex flex-col h-full gap-3">
            <div className="grid grid-cols-4 gap-1.5 text-[11px] font-mono tabular-nums shrink-0">
              <div className="p-2 bg-[#080B10] border border-[#1E2636] rounded">
                <div className="text-[10px] text-slate-500">KRISTALL</div>
                <div className="text-slate-200 font-semibold">32,768 Hz</div>
              </div>
              <div className="p-2 bg-[#080B10] border border-[#1E2636] rounded">
                <div className="text-[10px] text-slate-500">NATIV OP.</div>
                <div className="text-slate-200 font-semibold">1024 Hz</div>
              </div>
              <div className="p-2 bg-[#080B10] border border-[#1E2636] rounded">
                <div className="text-[10px] text-slate-500">PULS</div>
                <div className="text-cyan-300 font-semibold">
                  {kernel.schedulerPulseHz.toFixed(2)} Hz
                </div>
              </div>
              <div className="p-2 bg-[#080B10] border border-[#1E2636] rounded">
                <div className="text-[10px] text-slate-500">Η7834</div>
                <div className="text-emerald-400 font-semibold">
                  k={eta7834.targetClusterCount} · u={eta7834.controlOutputU.toFixed(1)}
                </div>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-auto border border-[#1E2636] rounded bg-[#080B10]">
              <table className="w-full text-left border-collapse text-[11px] font-mono tabular-nums">
                <thead className="bg-[#0F141D] text-slate-400 border-b border-[#1E2636] sticky top-0">
                  <tr>
                    <th className="py-1.5 px-2 font-medium">PID</th>
                    <th className="py-1.5 px-2 font-medium">Process</th>
                    <th className="py-1.5 px-2 font-medium text-right">CPU</th>
                    <th className="py-1.5 px-2 font-medium text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E2636]">
                  {kernel.processes.map((proc) => (
                    <tr key={proc.pid} className="text-slate-200">
                      <td className="py-1.5 px-2 text-slate-400">{proc.pid}</td>
                      <td className="py-1.5 px-2">
                        <div className="font-semibold text-slate-100">{proc.name}</div>
                        <div className="text-[10px] font-sans text-slate-400 truncate max-w-[150px]">
                          {proc.subsystem}
                        </div>
                      </td>
                      <td className="py-1.5 px-2 text-right text-cyan-300">
                        {proc.cpuPct.toFixed(1)}%
                      </td>
                      <td
                        className={`py-1.5 px-2 text-right whitespace-nowrap ${
                          proc.status === 'Aktiv' ? 'text-emerald-400' : 'text-amber-300'
                        }`}
                      >
                        {proc.status === 'Aktiv' ? '● Aktiv' : `▲ ${proc.status}`}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'cli':
        return (
          <div className="flex flex-col h-full gap-2">
            {/* Built-in Quick Commands */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 shrink-0">
              <div className="flex flex-wrap gap-1">
                {['ps', 'ls', 'physics', 'tasks', 'drift', 'heal', 'clear'].map((cmd) => (
                  <button
                    key={cmd}
                    type="button"
                    onClick={() => runCliCommand(cmd)}
                    className="px-2 py-0.5 text-[11px] font-mono bg-[#080B10] text-slate-300 border border-[#1E2636] rounded hover:border-cyan-500/50 hover:text-cyan-300 transition-colors cursor-pointer"
                  >
                    {cmd}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => setShowNewMacroForm((v) => !v)}
                className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-mono bg-[#080B10] text-amber-300 border border-amber-500/40 rounded hover:bg-amber-500/15 transition-colors cursor-pointer"
              >
                <Plus className="w-3 h-3" />
                <span>Makro</span>
              </button>
            </div>

            {/* Persisted CLI Macros Bar */}
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {cliMacros.map((macro) => {
                const isCustom = !macro.id.startsWith('macro-');
                return (
                  <div
                    key={macro.id}
                    className="inline-flex items-center rounded border border-[#1E2636] bg-[#0B1018] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => runCliMacroSequence(macro.name, macro.commands)}
                      title={`${macro.description} (${macro.commands.join(' ; ')})`}
                      className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono text-emerald-300 hover:bg-emerald-500/15 transition-colors cursor-pointer"
                    >
                      <Play className="w-2.5 h-2.5" />
                      <span>{macro.name}</span>
                    </button>
                    {isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCliMacro(macro.id)}
                        title="Ta bort makro"
                        className="px-1 py-0.5 text-slate-500 hover:text-rose-300 border-l border-[#1E2636] cursor-pointer"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {showNewMacroForm && (
              <form
                onSubmit={handleCreateMacro}
                className="p-2 bg-[#080B10] border border-[#1E2636] rounded space-y-1.5 shrink-0"
              >
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={macroName}
                    onChange={(e) => setMacroName(e.target.value)}
                    placeholder="Makronamn (t.ex. Snabbkoll)"
                    className="w-36 px-2 py-1 text-[11px] font-mono bg-[#0B0E14] border border-[#1E2636] rounded text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                  <input
                    type="text"
                    value={macroCommandsText}
                    onChange={(e) => setMacroCommandsText(e.target.value)}
                    placeholder="Kommandon separerade med ; (t.ex. physics; heal; ps)"
                    className="flex-1 px-2 py-1 text-[11px] font-mono bg-[#0B0E14] border border-[#1E2636] rounded text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    type="submit"
                    className="px-2.5 py-1 text-[11px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded hover:bg-emerald-500/30 cursor-pointer"
                  >
                    Spara
                  </button>
                </div>
              </form>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto bg-[#080B10] border border-[#1E2636] rounded p-2.5 font-mono text-[11px] text-slate-200 space-y-1 select-text">
              {terminalLog.length === 0 ? (
                <div className="text-slate-500">Terminal rensad.</div>
              ) : (
                terminalLog.map((line, idx) => (
                  <div
                    key={idx}
                    className={
                      line.startsWith('odysseus>')
                        ? 'text-cyan-300 font-semibold'
                        : line.startsWith('--- Makro:')
                          ? 'text-emerald-300 font-semibold pt-1'
                          : 'text-slate-300'
                    }
                  >
                    {line}
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                runCliCommand(cliInput);
                setCliInput('');
              }}
              className="flex gap-2 shrink-0"
            >
              <input
                type="text"
                value={cliInput}
                onChange={(e) => setCliInput(e.target.value)}
                placeholder="odysseus$ ps, ls, write /dna_minne/log.txt Text..."
                className="flex-1 px-2.5 py-1.5 text-xs font-mono bg-[#080B10] border border-[#1E2636] rounded text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium bg-cyan-500 text-slate-950 rounded hover:bg-cyan-400 transition-colors cursor-pointer"
              >
                Kör
              </button>
            </form>
          </div>
        );

      case 'fs':
        return (
          <div className="flex flex-col h-full gap-2.5">
            <div className="flex items-center justify-between gap-2 shrink-0 text-[11px] font-mono">
              <span className="text-slate-400">
                {kernel.files.length} filer · sparas lokalt i webbläsaren
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsCreatingFile((v) => !v);
                  setIsEditingFile(false);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 hover:bg-cyan-500/25 transition-colors cursor-pointer"
              >
                <FilePlus className="w-3 h-3" />
                <span>{isCreatingFile ? 'Avbryt' : 'Ny fil'}</span>
              </button>
            </div>

            {isCreatingFile ? (
              <form
                onSubmit={handleCreateNewFile}
                className="flex-1 min-h-0 flex flex-col gap-2 bg-[#080B10] border border-[#1E2636] rounded p-2.5"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 shrink-0">
                  <input
                    type="text"
                    value={newFilePath}
                    onChange={(e) => setNewFilePath(e.target.value)}
                    placeholder="/dna_minne/anteckning.md"
                    className="px-2.5 py-1.5 text-xs font-mono bg-[#0B0E14] border border-[#1E2636] rounded text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                  <input
                    type="text"
                    value={newFileDesc}
                    onChange={(e) => setNewFileDesc(e.target.value)}
                    placeholder="Kort beskrivning (valfritt)"
                    className="px-2.5 py-1.5 text-xs bg-[#0B0E14] border border-[#1E2636] rounded text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <textarea
                  value={newFileContent}
                  onChange={(e) => setNewFileContent(e.target.value)}
                  placeholder="Skriv filinnehåll här..."
                  className="flex-1 min-h-0 p-2 text-xs font-mono bg-[#0B0E14] border border-[#1E2636] rounded text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 resize-none select-text"
                />
                <div className="flex justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsCreatingFile(false)}
                    className="px-2.5 py-1 text-xs font-mono text-slate-400 bg-[#111620] border border-[#1E2636] rounded hover:text-slate-200 cursor-pointer"
                  >
                    Avbryt
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium bg-cyan-500 text-slate-950 rounded hover:bg-cyan-400 cursor-pointer"
                  >
                    <Save className="w-3 h-3" />
                    <span>Skapa &amp; spara</span>
                  </button>
                </div>
              </form>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 shrink-0 max-h-[120px] overflow-y-auto pr-0.5">
                  {kernel.files.map((file) => {
                    const isSelected = file.path === activeFile.path;
                    return (
                      <button
                        key={file.path}
                        type="button"
                        onClick={() => {
                          setSelectedFilePath(file.path);
                          setIsEditingFile(false);
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded border text-[11px] font-mono transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                          isSelected
                            ? 'bg-cyan-500/15 border-cyan-500/50 text-cyan-200'
                            : 'bg-[#080B10] border-[#1E2636] text-slate-300 hover:border-slate-600'
                        }`}
                      >
                        <span className="truncate">{file.path}</span>
                        {file.isUserCreated ? (
                          <span className="text-[9px] text-emerald-400 shrink-0">● sparad</span>
                        ) : file.isModified ? (
                          <span className="text-[9px] text-amber-300 shrink-0">◆ ändrad</span>
                        ) : null}
                      </button>
                    );
                  })}
                </div>

                <div className="flex-1 min-h-0 flex flex-col bg-[#080B10] border border-[#1E2636] rounded p-2.5">
                  <div className="flex items-center justify-between gap-2 pb-1.5 mb-1.5 border-b border-[#1E2636] shrink-0">
                    <div className="text-[10px] font-mono text-slate-400 truncate">
                      {activeFile.description}
                      {activeFile.updatedAt && (
                        <span className="text-slate-500"> · {activeFile.updatedAt}</span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {isEditingFile ? (
                        <>
                          <button
                            type="button"
                            onClick={() => setIsEditingFile(false)}
                            className="px-2 py-0.5 text-[10px] font-mono text-slate-400 bg-[#111620] border border-[#1E2636] rounded hover:text-slate-200 cursor-pointer"
                          >
                            Avbryt
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveEditedFile}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded hover:bg-emerald-500/30 cursor-pointer"
                          >
                            <Save className="w-3 h-3" />
                            <span>Spara</span>
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={handleStartEditFile}
                            className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono text-cyan-300 bg-[#111620] border border-[#1E2636] rounded hover:border-cyan-500/50 cursor-pointer"
                          >
                            <Edit3 className="w-3 h-3" />
                            <span>Redigera</span>
                          </button>
                          {(activeFile.isUserCreated || activeFile.isModified) && (
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteVfsFile(activeFile.path);
                                if (activeFile.isUserCreated) {
                                  setSelectedFilePath('/boot/clock.cfg');
                                }
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono text-rose-300 bg-[#111620] border border-rose-500/35 rounded hover:bg-rose-500/15 cursor-pointer"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>{activeFile.isUserCreated ? 'Ta bort' : 'Återställ'}</span>
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {isEditingFile ? (
                    <textarea
                      value={editDraftContent}
                      onChange={(e) => setEditDraftContent(e.target.value)}
                      className="flex-1 min-h-0 p-2 text-[11px] font-mono bg-[#0B0E14] border border-cyan-500/40 rounded text-slate-100 focus:outline-none resize-none select-text leading-relaxed"
                    />
                  ) : (
                    <pre className="flex-1 min-h-0 text-[11px] font-mono text-slate-200 overflow-auto leading-relaxed whitespace-pre-wrap break-all select-text">
                      {activeFile.content}
                    </pre>
                  )}
                </div>
              </>
            )}
          </div>
        );

      case 'skills':
        return (
          <div className="flex flex-col h-full gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] font-mono text-slate-400">
                {skills.filter((s) => s.enabled).length}/{skills.length} aktiva färdigheter
              </span>
              <div className="flex flex-wrap items-center gap-1 p-0.5 bg-[#080B10] border border-[#1E2636] rounded text-[11px] font-mono">
                {(['Alla', 'Kavitetskontroll', 'Fysik & Krypto', 'Styrning & Kö'] as const).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSkillCategoryFilter(cat)}
                      className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                        skillCategoryFilter === cat
                          ? 'bg-[#1B2434] text-cyan-300'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {cat}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 overflow-y-auto pr-0.5">
              {visibleSkills.map((skill) => (
                <div
                  key={skill.id}
                  className={`p-2.5 rounded border bg-[#080B10] flex flex-col justify-between gap-2 ${
                    skill.enabled ? 'border-[#1E2636]' : 'border-[#1E2636]/60 opacity-75'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="text-cyan-300 font-semibold">{skill.command}</span>
                      <span className={skill.enabled ? 'text-emerald-400' : 'text-slate-500'}>
                        {skill.enabled ? '● Aktiv' : '○ Av'}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-slate-100 mt-1">{skill.name}</div>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                      {skill.description}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#1E2636]">
                    <button
                      type="button"
                      aria-pressed={skill.enabled}
                      onClick={() => onToggleSkill(skill.id)}
                      className={`px-2 py-1 text-[11px] font-mono rounded border transition-colors cursor-pointer ${
                        skill.enabled
                          ? 'bg-emerald-500/12 text-emerald-300 border-emerald-500/40'
                          : 'bg-[#111620] text-slate-400 border-[#1E2636] hover:text-slate-200'
                      }`}
                    >
                      {skill.enabled ? 'Inaktivera' : 'Aktivera'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRunSkillAndFocusChat(skill)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 rounded hover:bg-cyan-500/25 transition-colors cursor-pointer"
                    >
                      <Play className="w-3 h-3" />
                      <span>Kör</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 'swarm':
        return (
          <div className="flex flex-col h-full gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
              <span className="text-[11px] font-mono text-slate-400">
                {enabledSwarmCount}/{swarmAgents.length} agenter · {activeTopologySpec.label}
              </span>
              <button
                type="button"
                disabled={enabledSwarmCount === 0}
                onClick={handleRunSwarmAndFocusChat}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-cyan-500 text-slate-950 rounded hover:bg-cyan-400 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <Cpu className="w-3.5 h-3.5" />
                <span>Kör Swarm-synk</span>
              </button>
            </div>

            <div className="space-y-1 shrink-0">
              <div className="flex flex-wrap items-center gap-1 p-1 bg-[#080B10] border border-[#1E2636] rounded text-[11px] font-mono">
                {SWARM_TOPOLOGIES.map((topo) => (
                  <button
                    key={topo.id}
                    type="button"
                    onClick={() => onChangeSwarmTopology(topo.id)}
                    className={`px-2 py-1 rounded transition-colors cursor-pointer ${
                      swarmTopology === topo.id
                        ? 'bg-[#1B2434] text-cyan-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {topo.label}
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-slate-400">{activeTopologySpec.summary}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 overflow-y-auto pr-0.5">
              {swarmAgents.map((agent) => {
                const roleTone =
                  agent.verifierRole === 'Verifier'
                    ? 'text-emerald-400'
                    : agent.verifierRole === 'Finder'
                      ? 'text-amber-300'
                      : 'text-cyan-300';
                return (
                  <button
                    key={agent.id}
                    type="button"
                    aria-pressed={agent.enabled}
                    onClick={() => onToggleSwarmAgent(agent.id)}
                    className={`text-left p-2.5 rounded border transition-colors flex flex-col justify-between gap-1.5 cursor-pointer ${
                      agent.enabled
                        ? 'bg-[#080B10] border-cyan-500/35 hover:border-cyan-400/60'
                        : 'bg-[#080B10]/60 border-[#1E2636] opacity-65 hover:opacity-90'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                      <span className="font-semibold text-slate-100 truncate">{agent.name}</span>
                      <span className={agent.enabled ? 'text-emerald-400' : 'text-slate-500'}>
                        {agent.enabled ? '● Aktiv' : '○ Vilande'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 leading-snug">{agent.role}</div>
                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#1E2636] text-[10px] font-mono">
                      <span className={roleTone}>{agent.verifierRole}</span>
                      <span className="text-slate-400">{agent.frequencyBand}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 'torus':
        return (
          <div className="flex flex-col h-full gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono bg-[#080B10] border border-[#1E2636] rounded px-2.5 py-1.5 shrink-0 tabular-nums">
              <div className="flex flex-wrap items-center gap-3 text-slate-300">
                <span>
                  r=<strong className="text-emerald-400">{(metrics.orderParameterR * 100).toFixed(1)}%</strong>
                </span>
                <span>
                  f₀=<strong className="text-cyan-300">{kernel.schedulerPulseHz.toFixed(2)} Hz</strong>
                </span>
                <span>
                  Ω_Z=<strong className="text-slate-100">{physics.angelicaQuadralith.phaseImpedanceOmegaZ.toFixed(3)}</strong>
                </span>
                <span>
                  Η7834=<strong className="text-emerald-300">k={eta7834.targetClusterCount}</strong>
                </span>
              </div>
              <button
                type="button"
                onClick={() => setTorusZoom((z) => !z)}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#111620] border border-[#1E2636] text-slate-200 hover:border-cyan-500/50 cursor-pointer"
              >
                {torusZoom ? <ZoomOut className="w-3 h-3" /> : <ZoomIn className="w-3 h-3" />}
                <span>{torusZoom ? 'Passa in' : 'Zooma 1:1'}</span>
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-auto bg-[#06090F] border border-[#1E2636] rounded p-2 flex items-start justify-center">
              <img
                src={DOUBLE_TORUS_IMAGE_URL}
                alt="OdinOS Double Torus Visual Thinker"
                referrerPolicy="no-referrer"
                className={
                  torusZoom
                    ? 'max-w-none w-[760px] h-auto rounded'
                    : 'max-w-full max-h-full object-contain rounded'
                }
              />
            </div>
          </div>
        );

      case 'atlas':
        return (
          <div className="flex flex-col h-full gap-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono bg-[#080B10] border border-[#1E2636] rounded px-2.5 py-1.5 shrink-0">
              <span className="text-slate-300">
                VR-ASI-CO · Visual Physics Knowledge Atlas (8 Hz · Vortex-DNA)
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setAtlasZoom((z) => !z)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#111620] border border-[#1E2636] text-slate-200 hover:border-cyan-500/50 cursor-pointer"
                >
                  {atlasZoom ? <ZoomOut className="w-3 h-3" /> : <ZoomIn className="w-3 h-3" />}
                  <span>{atlasZoom ? 'Passa in' : 'Zooma 1:1'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('fysik')}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25 cursor-pointer"
                >
                  <ExternalLink className="w-3 h-3" />
                  <span>Öppna Fysik-fliken</span>
                </button>
              </div>
            </div>

            <div className="flex-1 min-h-0 overflow-auto bg-[#06090F] border border-[#1E2636] rounded p-2 flex items-start justify-center">
              <img
                src={PHYSICS_ATLAS_IMAGE_URL}
                alt="VR-ASI-CO Visual Physics Knowledge Atlas"
                referrerPolicy="no-referrer"
                className={
                  atlasZoom
                    ? 'max-w-none w-[1240px] h-auto rounded'
                    : 'max-w-full max-h-full object-contain rounded'
                }
              />
            </div>
          </div>
        );
    }
  };

  const mobileAppMeta = mobileActiveApp
    ? DESKTOP_APPS.find((a) => a.id === mobileActiveApp) ?? DESKTOP_APPS[0]
    : null;

  return (
    <>
      {/* MOBILE OS SHELL (< 768px — Samsung S20 Touch-First Launcher & Full-Screen Modules) */}
      <section
        id="odinos-mobile-os"
        aria-label="OdenOS Mobil Operativsystem"
        className="md:hidden relative rounded-xl border border-[#1E2636] overflow-hidden bg-[#080B10] flex flex-col min-h-[calc(100dvh-152px)]"
      >
        {/* Vortex-DNA Mobile Wallpaper + High-Contrast Scrim */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {!wallpaperFailed && (
            <img
              src={VORTEX_DNA_WALLPAPER_URL}
              alt=""
              aria-hidden="true"
              referrerPolicy="no-referrer"
              onError={() => setWallpaperFailed(true)}
              className="w-full h-full object-cover object-center opacity-55"
            />
          )}
          <div className="absolute inset-0 bg-[#070A10]/86 backdrop-blur-[2px]" />
        </div>

        {/* Mobile OS Top Status Bar */}
        <div className="relative z-10 px-3 py-2 bg-[#0B0F17]/95 border-b border-[#1E2636] flex items-center justify-between gap-2">
          {mobileAppMeta ? (
            <button
              type="button"
              onClick={() => setMobileActiveApp(null)}
              className="mobile-touch-target inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#131C2B] border border-cyan-500/40 text-xs font-mono text-cyan-200 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Hem</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2">
              <span className="px-2 py-1 rounded bg-[#131C2B] border border-cyan-500/40 text-[11px] font-mono font-semibold text-cyan-300">
                OdenOS v1.1
              </span>
              <span className="text-[11px] font-mono text-slate-300">Mobil OS</span>
            </div>
          )}

          <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums">
            <span className="text-emerald-400">r={(metrics.orderParameterR * 100).toFixed(0)}%</span>
            <span className="text-cyan-300">{kernel.schedulerPulseHz.toFixed(1)} Hz</span>
            <span className="text-amber-300">k={eta7834.targetClusterCount}</span>
          </div>
        </div>

        {/* Mobile OS Body: Full-Screen Active App OR App Launcher Grid */}
        <div className="relative z-10 flex-1 min-h-0 flex flex-col p-3">
          {mobileAppMeta ? (
            <div className="flex flex-col flex-1 min-h-0 gap-2.5">
              <div className="flex items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`p-1.5 rounded-md bg-[#111620] border border-[#1E2636] ${mobileAppMeta.accentClass}`}>
                    {mobileAppMeta.icon}
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-slate-100">{mobileAppMeta.title}</h2>
                    <p className="text-[10px] font-mono text-slate-400">{mobileAppMeta.subtitle}</p>
                  </div>
                </div>
                {mobileAppMeta.id !== 'builder' ? (
                  <button
                    type="button"
                    onClick={() => setMobileActiveApp('builder')}
                    className="mobile-touch-target px-2.5 py-1 rounded-md bg-amber-500/15 border border-amber-400/50 text-[11px] font-mono text-amber-200 cursor-pointer shrink-0"
                  >
                    3-6-9-12
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setMobileActiveApp('arch')}
                    className="mobile-touch-target px-2.5 py-1 rounded-md bg-[#111620] border border-[#263247] text-[11px] font-mono text-cyan-300 cursor-pointer shrink-0"
                  >
                    Core Arch
                  </button>
                )}
              </div>
              <div className="flex-1 min-h-[540px] flex flex-col">
                {renderWindowContent(mobileAppMeta.id)}
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {/* Featured Core Architecture Hero Card */}
              <button
                type="button"
                onClick={() => setMobileActiveApp('arch')}
                className="w-full text-left rounded-xl border border-cyan-500/45 bg-gradient-to-br from-[#121C2C]/95 to-[#0B0F17]/95 p-3.5 space-y-2 cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-cyan-300 font-semibold">
                    <Smartphone className="w-4 h-4" />
                    <span>Core Architecture &amp; OS</span>
                  </span>
                  <span className="text-[10px] font-mono text-emerald-400">● S20 LIVE</span>
                </div>
                <p className="text-xs text-slate-300">
                  Inspektera L0–L3 OS-stacken, kärnprocesser, 5-Gate, MEMRAM och lokal AI-fabric.
                </p>
                <div className="flex flex-wrap gap-1.5 text-[10px] font-mono text-slate-300">
                  <span className="px-2 py-0.5 rounded bg-[#080B10] border border-[#1E2636]">
                    {kernel.processes.length} PIDs
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#080B10] border border-[#1E2636]">
                    {kernel.files.length} .dna_minne
                  </span>
                  <span className="px-2 py-0.5 rounded bg-[#080B10] border border-[#1E2636]">
                    Scale {physics.governanceScaleLock.totalScaleLockScore}/10
                  </span>
                </div>
              </button>

              {/* 3x3 OdenOS Mobile App Launcher Grid */}
              <div className="grid grid-cols-3 gap-2.5" aria-label="OdenOS Mobilappar">
                {DESKTOP_APPS.map((app) => (
                  <button
                    key={app.id}
                    type="button"
                    onClick={() => openOrFocusApp(app.id)}
                    className="mobile-touch-target flex flex-col items-center justify-center gap-1.5 p-3 rounded-xl bg-[#0D1320]/90 border border-[#1E2636] hover:border-cyan-500/55 text-center transition-colors cursor-pointer"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl bg-[#080B10] border border-[#243045] flex items-center justify-center ${app.accentClass}`}
                    >
                      {app.icon}
                    </div>
                    <span className="text-[11px] font-medium text-slate-100 leading-tight">
                      {app.shortLabel}
                    </span>
                    <span className="text-[9px] font-mono text-slate-400 leading-tight">
                      {app.subtitle.split('·')[0].trim()}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* DESKTOP VIRTUAL OS (>= 768px — Preserved Full Floating Window Manager) */}
      <section
        id="odinos-webos"
        aria-label="OdinOS Virtuellt Operativsystem"
        className={fillScreen ? "hidden md:flex relative overflow-hidden bg-[#080B10] flex-col flex-1 min-h-0 select-none" : "hidden md:flex relative rounded-md border border-[#1E2636] overflow-hidden bg-[#080B10] flex-col h-[760px] lg:h-[800px] select-none"}
      >
      {/* Vortex-DNA Desktop Wallpaper + Contrast Scrim */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {!wallpaperFailed && (
          <img
            src={VORTEX_DNA_WALLPAPER_URL}
            alt=""
            aria-hidden="true"
            referrerPolicy="no-referrer"
            onError={() => setWallpaperFailed(true)}
            className="w-full h-full object-cover object-center"
          />
        )}
        <div
          className={`absolute inset-0 transition-colors duration-200 ${
            wallpaperMode === 'discreet'
              ? 'bg-[#070A10]/82 backdrop-blur-[1px]'
              : 'bg-[#070A10]/45'
          }`}
        />
      </div>

      {/* Desktop Surface (Icons + Movable/Resizable Windows) */}
      <div ref={desktopRef} className="relative flex-1 min-h-0 overflow-hidden">
        {/* Left Desktop Icons Column */}
        <div
          className="absolute top-3 left-3 bottom-3 w-[98px] flex flex-col gap-1.5 overflow-y-auto z-[1]"
          aria-label="OdinOS Skrivbordsikoner"
        >
          {DESKTOP_APPS.map((app) => {
            const win = windows[app.id];
            const isActive = activeWindowId === app.id;
            return (
              <button
                key={app.id}
                type="button"
                onClick={() => openOrFocusApp(app.id)}
                className={`group flex flex-col items-center justify-center gap-1.5 px-1.5 py-2 rounded border text-center transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-cyan-500/18 border-cyan-500/60 text-slate-100'
                    : win.isOpen
                      ? 'bg-[#0E1420]/85 border-[#29354B] text-slate-200 hover:border-cyan-500/50'
                      : 'bg-[#0B0E14]/72 border-[#1E2636]/80 text-slate-300 hover:bg-[#111827]/90 hover:border-slate-500'
                }`}
                title={`Öppna ${app.title}`}
              >
                <div
                  className={`w-8 h-8 rounded bg-[#0B0E14]/90 border border-[#1E2636] flex items-center justify-center ${app.accentClass}`}
                >
                  {app.icon}
                </div>
                <span className="text-[10px] font-medium leading-tight line-clamp-2">
                  {app.shortLabel}
                </span>
                {win.isOpen && (
                  <span className="text-[9px] font-mono text-cyan-300">
                    {win.isMinimized ? '— min' : '● öppen'}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Empty Desktop Hint if user closes all windows */}
        {openTaskbarWindows.every((w) => w.isMinimized) && (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center pl-24">
            <div className="bg-[#0B0E14]/88 border border-[#1E2636] rounded-md px-5 py-4 text-center max-w-sm">
              <div className="text-xs font-mono text-cyan-300">ODINOS DESKTOP · REDO</div>
              <p className="text-xs text-slate-300 mt-1">
                Klicka på en skrivbordsikon till vänster eller i aktivitetsfältet nedan för att
                öppna en modul.
              </p>
            </div>
          </div>
        )}

        {/* Open Windows */}
        {DESKTOP_APPS.map((app) => (
          <OdinWindowFrame
            key={app.id}
            win={windows[app.id]}
            isActive={activeWindowId === app.id}
            icon={app.icon}
            containerRef={desktopRef}
            onFocus={bringToFront}
            onClose={handleCloseWindow}
            onMinimize={handleMinimizeWindow}
            onToggleMaximize={handleToggleMaximize}
            onMove={handleMoveWindow}
            onResize={handleResizeWindow}
          >
            {renderWindowContent(app.id)}
          </OdinWindowFrame>
        ))}
      </div>

      {/* Bottom OS Taskbar / Dock */}
      <footer className="relative z-30 h-11 px-3 bg-[#0B0F17]/95 border-t border-[#1E2636] flex items-center justify-between gap-3 shrink-0">
        {/* Left: OS Brand + Running / Minimized Window Tabs */}
        <div className="flex items-center gap-2 min-w-0 overflow-x-auto">
          <div className="px-2 py-1 rounded bg-[#131C2B] border border-cyan-500/35 text-[11px] font-mono font-semibold text-cyan-300 whitespace-nowrap shrink-0">
            OdinOS v1.1
          </div>

          <div className="flex items-center gap-1.5 min-w-0">
            {openTaskbarWindows.length === 0 ? (
              <span className="text-[11px] font-mono text-slate-500 whitespace-nowrap">
                Inga öppna fönster
              </span>
            ) : (
              openTaskbarWindows.map((w) => {
                const appMeta = DESKTOP_APPS.find((a) => a.id === w.id);
                const isActive = activeWindowId === w.id && !w.isMinimized;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => handleTaskbarClick(w.id as OdinAppId)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded border text-[11px] font-mono transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'bg-cyan-500/18 border-cyan-500/60 text-cyan-200'
                        : w.isMinimized
                          ? 'bg-[#080B10] border-[#1E2636] text-slate-400 hover:text-slate-200'
                          : 'bg-[#111620] border-[#263247] text-slate-200 hover:border-cyan-500/40'
                    }`}
                  >
                    <span className="opacity-85">{appMeta?.icon}</span>
                    <span>{appMeta?.shortLabel ?? w.title}</span>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right: Window Arrangement + Wallpaper Toggle + 8 Hz Clock */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={handleCascadeWindows}
            title="Kaskadplacera öppna fönster"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono text-slate-300 bg-[#111620] border border-[#1E2636] rounded hover:border-cyan-500/50 hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <Layers className="w-3 h-3" />
            <span>Kaskad</span>
          </button>
          <button
            type="button"
            onClick={handleTileWindows}
            title="Ordna öppna fönster i rutnät"
            className="hidden sm:inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono text-slate-300 bg-[#111620] border border-[#1E2636] rounded hover:border-cyan-500/50 hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <Grid2x2 className="w-3 h-3" />
            <span>Rutnät</span>
          </button>
          <button
            type="button"
            onClick={handleResetDesktop}
            title="Återställ standardfönster"
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono text-slate-300 bg-[#111620] border border-[#1E2636] rounded hover:border-cyan-500/50 hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span className="hidden md:inline">Återställ</span>
          </button>
          <button
            type="button"
            onClick={() =>
              setWallpaperMode((m) => (m === 'discreet' ? 'full' : 'discreet'))
            }
            title="Växla synlighet för Vortex-DNA skrivbordsbakgrund"
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono text-slate-300 bg-[#111620] border border-[#1E2636] rounded hover:border-cyan-500/50 hover:text-cyan-300 transition-colors cursor-pointer"
          >
            <ImageIcon className="w-3 h-3" />
            <span className="hidden lg:inline">
              {wallpaperMode === 'discreet' ? 'Bakgrund: Diskret' : 'Bakgrund: Full'}
            </span>
          </button>

          {confirmClearProfile ? (
            <button
              type="button"
              onClick={() => {
                setConfirmClearProfile(false);
                onResetSavedWorkspace();
              }}
              onMouseLeave={() => setConfirmClearProfile(false)}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono text-rose-300 bg-rose-500/15 border border-rose-500/50 rounded hover:bg-rose-500/25 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Bekräfta rensning</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmClearProfile(true)}
              title="Rensa sparad layout, chatt, filer och makron från webbläsaren"
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono text-slate-400 bg-[#111620] border border-[#1E2636] rounded hover:border-rose-500/45 hover:text-rose-300 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span className="hidden xl:inline">Rensa profil</span>
            </button>
          )}

          <div className="pl-2 ml-1 border-l border-[#1E2636] text-[11px] font-mono text-cyan-300 tabular-nums whitespace-nowrap">
            {kernel.schedulerPulseHz.toFixed(2)} Hz · k={eta7834.targetClusterCount}
          </div>
        </div>
      </footer>
      </section>
    </>
  );
};
