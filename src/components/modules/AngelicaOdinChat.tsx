import React, { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  Bot,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Play,
  Send,
  Terminal,
  Trash2,
} from 'lucide-react';
import {
  executeOdysseusCommand,
  OdinKernelState,
} from '../../engine/modules/odinOsKernelModule';
import {
  APP_TAB_META,
  ChatInteractionMode,
  ChatScopeFilter,
  ExecutableKernelAction,
  OdinSkill,
  SharedChatMessage,
  SwarmAgent,
  SwarmContribution,
  SwarmTopology,
} from '../../engine/modules/odinOsSkillsSwarmModule';
import {
  LLM_ENGINES,
  LLM_PERSONAS,
  LLM_SELECTION_EVENT,
  LlmEngine,
  LlmPersona,
  applyAjaxTrial,
  readLlmSelection,
  writeLlmSelection,
} from '../../engine/llmSelection';
import { DerivedPhysicsState } from '../../engine/physicsDerivations';
import { SystemTask } from '../../engine/taskScheduler';
import {
  AgentToolAction,
  AppTabId,
  Eta7834FeedbackState,
  InvariantMetrics,
} from '../../types/omega7834';

const ANGELICA_AVATAR_URL =
  '/src/assets/images/angelica_odinos_avatar_1796532752513.jpg';

export interface ChatDispatchRequest {
  id: number;
  mode: ChatInteractionMode;
  prompt: string;
  tabContext?: AppTabId;
}

interface AngelicaOdinChatProps {
  variant?: 'window' | 'dock';
  activeTab: AppTabId;
  messages: SharedChatMessage[];
  onChangeMessages: React.Dispatch<React.SetStateAction<SharedChatMessage[]>>;
  scopeFilter: ChatScopeFilter;
  onChangeScopeFilter: (scope: ChatScopeFilter) => void;
  kernel: OdinKernelState;
  metrics: InvariantMetrics;
  physics: DerivedPhysicsState;
  eta7834: Eta7834FeedbackState;
  tasks: SystemTask[];
  schedulerPulseHz: number;
  chatMode: ChatInteractionMode;
  onChangeChatMode: (mode: ChatInteractionMode) => void;
  skills: OdinSkill[];
  swarmAgents: SwarmAgent[];
  swarmTopology: SwarmTopology;
  externalTrigger: ChatDispatchRequest | null;
  onTriggerDrift: () => void;
  onTriggerHeal: () => void;
  onForceReprioritize: () => void;
  onExecuteToolActions?: (actions: AgentToolAction[]) => string[];
  onWriteVfsFile?: (path: string, content: string, description?: string) => void;
}

function getQuickPromptsForTab(
  tab: AppTabId,
  mode: ChatInteractionMode
): string[] {
  if (mode === 'cli') {
    if (tab === 'simulering') return ['physics', 'heal', 'drift', '/eta7834', 'ps'];
    if (tab === 'mobilnod') return ['ps', 'physics', '/eta7834', 'heal', 'tasks'];
    if (tab === 'fysik') return ['physics', '/impedance', '/golay', 'skills'];
    if (tab === 'kamrar') return ['physics', '/impedance', 'ps'];
    if (tab === 'uppgifter') return ['tasks', '/tf1766', 'reprio'];
    return ['help', 'ps', 'physics', 'skills', 'swarm', '/eta7834', 'heal'];
  }

  if (mode === 'agent') {
    switch (tab) {
      case 'simulering':
        return [
          'Lås Η7834 till Triad k=3 och höj koppling K till 2.2',
          'Återgå till Auto-klustring och spara en lägeslogg i /dna_minne/sim-status.md',
        ];
      case 'fysik':
        return [
          'Granska Ω_Z och exportera Fysik & SI Markdown-rapport',
          'Analysera Dilaton-koppling och skriv slutsats i /dna_minne/fysik.log',
        ];
      case 'kamrar':
        return [
          'Analysera de 5 spektralkamrarna och öppna Physics Atlas i OdinOS',
          'Bedöm kritikalitetskurvan S_soc och exportera fysikrapport',
        ];
      case 'uppgifter':
        return [
          'Omprioritera uppgiftskön och exportera TF 1766 JSON-rapport',
          'Kontrollera RF 11:14-status och skriv revisionsnot i /dna_minne/tf1766-audit.log',
        ];
      case 'mobilnod':
        return [
          'Kontrollera status på Samsung S20-noden 10.10.10.10:8080 och föreslå nästa 3-6-9-12-ring',
          'Öppna Core Arch & OS och sammanfatta aktiva PID-processer',
        ];
      case 'odinos':
      default:
        return [
          'Öppna Filsystem och skriv en ny systemlogg i /dna_minne/angelica.log',
          'Kör CLI-makrot [physics, heal, ps] och sammanfatta resultatet',
          'Exportera TF 1766-rapport och öppna Double Torus-fönstret',
        ];
    }
  }

  switch (tab) {
    case 'simulering':
      return [
        'Hur omstrukturerar Η7834 nodklustren just nu?',
        'Analysera fältstabiliteten och koherens r(t)',
      ];
    case 'fysik':
      return [
        'Hur ligger fasimpedansen Ω_Z mot taket 0.25?',
        'Sammanfatta UPI-spegeln och Golay G24-status',
      ];
    case 'kamrar':
      return [
        'Vilken spektralkammare bär högst energi just nu?',
        'Hur utvecklas 1024 Hz Orch-OR-tillståndet?',
      ];
    case 'uppgifter':
      return [
        'Vilken uppgift prioriteras högst just nu och varför?',
        'Hur ligger Scale Lock och TF 1766-portarna till?',
      ];
    case 'mobilnod':
      return [
        'Hur mår Samsung S20 LLM-noden 10.10.10.10:8080 just nu?',
        'Vilken yta bör vi odla härnäst med 3-6-9-12 inifrån kärnan?',
      ];
    case 'odinos':
    default:
      return [
        'Ge en kort statusrapport för OdinOS-kärnan',
        'Hur samverkar aktiva Skills och Swarm-agenter?',
      ];
  }
}

export const AngelicaOdinChat: React.FC<AngelicaOdinChatProps> = ({
  variant = 'window',
  activeTab,
  messages,
  onChangeMessages,
  scopeFilter,
  onChangeScopeFilter,
  kernel,
  metrics,
  physics,
  eta7834,
  tasks,
  schedulerPulseHz,
  chatMode,
  onChangeChatMode,
  skills,
  swarmAgents,
  swarmTopology,
  externalTrigger,
  onTriggerDrift,
  onTriggerHeal,
  onForceReprioritize,
  onExecuteToolActions,
  onWriteVfsFile,
}) => {
  const [input, setInput] = useState<string>('');
  const [isSending, setIsSending] = useState<boolean>(false);
  const [autoExecuteAgentActions, setAutoExecuteAgentActions] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [llmChoice, setLlmChoice] = useState(readLlmSelection);
  const [lastRoute, setLastRoute] = useState('');
  const engineFieldId = useId();
  const personaFieldId = useId();

  useEffect(() => {
    const sync = () => setLlmChoice(readLlmSelection());
    window.addEventListener(LLM_SELECTION_EVENT, sync);
    return () => window.removeEventListener(LLM_SELECTION_EVENT, sync);
  }, []);

  useEffect(() => {
    const ctrl = new AbortController();
    fetch('/api/odinos/llm-setup', { signal: ctrl.signal, cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as { defaultEngine?: unknown };
        applyAjaxTrial(data.defaultEngine);
      })
      .catch(() => undefined);
    return () => ctrl.abort();
  }, []);

  const chooseLlm = (engine: LlmEngine, persona: LlmPersona) => {
    const next = { engine, persona };
    setLlmChoice(next);
    writeLlmSelection(next);
  };
  const [avatarFailed, setAvatarFailed] = useState<boolean>(false);
  const [dockExpanded, setDockExpanded] = useState<boolean>(false);

  const lastExternalIdRef = useRef<number>(0);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const visibleMessages = useMemo(() => {
    if (scopeFilter === 'all') return messages;
    return messages.filter((m) => m.tabContext === activeTab);
  }, [activeTab, messages, scopeFilter]);

  const activeTabCount = useMemo(
    () => messages.filter((m) => m.tabContext === activeTab).length,
    [activeTab, messages]
  );

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [visibleMessages, isSending, dockExpanded]);

  const nextId = () => Date.now() + Math.floor(Math.random() * 10000);

  const executeKernelAction = useCallback(
    (action: ExecutableKernelAction) => {
      if (action === 'heal') onTriggerHeal();
      if (action === 'drift') onTriggerDrift();
      if (action === 'reprioritize') onForceReprioritize();
    },
    [onForceReprioritize, onTriggerDrift, onTriggerHeal]
  );

  const runLocalCliCommand = useCallback(
    (rawText: string): { handled: boolean; output: string; cleared?: boolean } => {
      const trimmed = rawText.trim();
      const lower = trimmed.toLowerCase();
      const firstToken = lower.split(/\s+/)[0] ?? '';

      if (firstToken === 'clear') {
        return { handled: true, output: '', cleared: true };
      }

      if (firstToken === '/eta7834' || firstToken === 'eta7834' || firstToken === 'clusters') {
        const lines = [
          `Η7834 FEEDBACK LOOP : ${eta7834.enabled ? 'AKTIV' : 'AV'} | AUTO-KLUSTER: ${eta7834.autoTopology ? 'PÅ' : 'AV'}`,
          `TOPOLOGI            : ${eta7834.topologyLabel} (${eta7834.restructureCount} omstruktureringar)`,
          `STYRUTSIGNAL u_η    : ${eta7834.controlOutputU.toFixed(3)} | K_eff=${eta7834.effectiveCouplingK.toFixed(2)} | Korr.noder=${eta7834.correctedNodeCount}`,
          ...eta7834.clusters.map(
            (c) =>
              `  ${c.label.padEnd(14)} n=${String(c.nodeCount).padStart(2)} · r=${(c.coherence * 100).toFixed(0)}% · korr=${(c.correctionLoad * 100).toFixed(0)}%`
          ),
        ];
        return { handled: true, output: lines.join('\n') };
      }

      if (firstToken === 'skills' || firstToken === '/skills') {
        const lines = [
          `AKTIVA ODINOS SKILLS (${skills.filter((s) => s.enabled).length}/${skills.length}):`,
          ...skills.map(
            (s) => `  ${s.enabled ? '[ON ]' : '[OFF]'} ${s.command.padEnd(11)} ${s.name}`
          ),
        ];
        return { handled: true, output: lines.join('\n') };
      }

      if (firstToken === 'swarm' || firstToken === '/swarm') {
        const active = swarmAgents.filter((a) => a.enabled);
        const lines = [
          `ODINOS SWARM · TOPOLOGI: ${swarmTopology} (${active.length}/${swarmAgents.length} aktiva):`,
          ...swarmAgents.map(
            (a) =>
              `  ${a.enabled ? '[ON ]' : '[OFF]'} ${a.name.padEnd(19)} ${a.verifierRole.padEnd(12)} ${a.frequencyBand}`
          ),
        ];
        return { handled: true, output: lines.join('\n') };
      }

      if (firstToken === '/impedance') {
        const a = physics.angelicaQuadralith;
        return {
          handled: true,
          output: [
            `OMEGA_Z = ${a.phaseImpedanceOmegaZ.toFixed(4)} (tak <= ${a.impedanceCeiling.toFixed(4)})`,
            `FLÖDE   = ${a.laminarFlowActive ? 'LAMINÄRT' : 'AVLEDNING -> dna_junk (1.766 Hz)'}`,
            `DÄMPNING= r=${a.cavityDampingR.toFixed(4)}, r^2=${a.cavityDampingRSq.toFixed(4)}`,
          ].join('\n'),
        };
      }

      if (firstToken === '/tf1766') {
        const g = physics.governanceScaleLock;
        return {
          handled: true,
          output: [
            `TF1766 PORTAR = ${g.allGatesPassed ? 'ALLA ÖPPNA' : 'BEGRÄNSNING AKTIV'}`,
            `SCALE LOCK    = ${g.totalScaleLockScore}/10`,
            `UTSLAG        = ${g.censorshipReview.finalVerdict}`,
            `RF 11:14      = ${g.censorshipReview.rf1114Activated ? 'AKTIVERAD' : 'EJ UTLÖST'}`,
          ].join('\n'),
        };
      }

      if (firstToken === '/golay') {
        const u = physics.upiMirror;
        return {
          handled: true,
          output: [
            `UPI SPEGEL   = N₈=${u.n8Index.toFixed(4)} · residual=${(u.mirrorResidual * 100).toFixed(2)}%`,
            `DNA STATUS   = ${u.dnaStatus}`,
            `TF1766 SHIELD= ${u.shieldStatus} (${u.shieldReason})`,
          ].join('\n'),
        };
      }

      const normalizedCmd =
        firstToken === '/heal'
          ? 'heal'
          : firstToken === '/drift'
            ? 'drift'
            : firstToken === '/reprio' || firstToken === 'reprio'
              ? 'tasks'
              : trimmed;

      const builtInCmds = [
        'help',
        '?',
        'ps',
        'ls',
        'cat',
        'write',
        'physics',
        'tasks',
        'drift',
        'heal',
      ];
      const cmdKey = normalizedCmd.toLowerCase().split(/\s+/)[0] ?? '';

      if (builtInCmds.includes(cmdKey)) {
        const res = executeOdysseusCommand(normalizedCmd, kernel, metrics, physics, tasks);
        if (res.action === 'drift') onTriggerDrift();
        if (res.action === 'heal') onTriggerHeal();
        if (res.action === 'reprioritize') onForceReprioritize();
        if (res.action === 'write_file' && res.writePayload && onWriteVfsFile) {
          onWriteVfsFile(
            res.writePayload.path,
            res.writePayload.content,
            'Skapad via Angelica CLI Mode'
          );
        }
        const extraHelp =
          cmdKey === 'help' || cmdKey === '?'
            ? [
                '  /eta7834        Visa Η7834 återkoppling & dynamiska nodkluster',
                '  skills          Lista och visa status för OdinOS Skills',
                '  swarm           Lista aktiva Swarm-agenter och topologi',
                '  /impedance      Visa Ω_Z och dna_junk-dämpning',
                '  /tf1766         Visa TF1766/RF 11:14-status',
                '  /golay          Visa Golay G24 & UPI-spegelstatus',
              ]
            : [];
        return {
          handled: true,
          output: [...res.lines, ...extraHelp].join('\n'),
        };
      }

      return { handled: false, output: '' };
    },
    [
      eta7834,
      kernel,
      metrics,
      onForceReprioritize,
      onTriggerDrift,
      onTriggerHeal,
      onWriteVfsFile,
      physics,
      skills,
      swarmAgents,
      swarmTopology,
      tasks,
    ]
  );

  const sendMessage = useCallback(
    async (
      rawText: string,
      overrideMode?: ChatInteractionMode,
      overrideTab?: AppTabId
    ) => {
      const trimmed = rawText.trim();
      const activeMode = overrideMode ?? chatMode;
      const targetTab = overrideTab ?? activeTab;
      if (!trimmed || isSending) return;

      if (variant === 'dock') {
        setDockExpanded(true);
      }

      setErrorMsg(null);
      const now = new Date().toLocaleTimeString('sv-SE', { hour12: false });

      if (activeMode === 'cli') {
        const localRes = runLocalCliCommand(trimmed);
        if (localRes.handled) {
          setInput('');
          if (localRes.cleared) {
            onChangeMessages((prev) => [
              ...prev.filter((m) => m.tabContext !== targetTab),
              {
                id: nextId(),
                role: 'model',
                mode: 'cli',
                tabContext: targetTab,
                text: `CLI-buffert rensad för ${APP_TAB_META[targetTab].label}. Skriv "help" eller "/eta7834".`,
                timestamp: now,
              },
            ]);
            return;
          }
          onChangeMessages((prev) => [
            ...prev,
            {
              id: nextId(),
              role: 'user',
              mode: 'cli',
              tabContext: targetTab,
              text: trimmed,
              timestamp: now,
            },
            {
              id: nextId() + 1,
              role: 'model',
              mode: 'cli',
              tabContext: targetTab,
              text: localRes.output,
              timestamp: new Date().toLocaleTimeString('sv-SE', { hour12: false }),
            },
          ]);
          return;
        }
      }

      const userMsg: SharedChatMessage = {
        id: nextId(),
        role: 'user',
        mode: activeMode,
        tabContext: targetTab,
        text: trimmed,
        timestamp: now,
      };

      const historyForApi = messages
        .filter((m) => scopeFilter === 'all' || m.tabContext === targetTab)
        .slice(-12)
        .map((m) => ({
          role: m.role,
          text: m.text,
        }));

      onChangeMessages((prev) => [...prev, userMsg]);
      setInput('');
      setIsSending(true);

      try {
        const enabledSkills = skills
          .filter((s) => s.enabled)
          .map((s) => `${s.name} (${s.command})`);
        const enabledSwarm = swarmAgents
          .filter((a) => a.enabled)
          .map((a) => ({
            name: a.name,
            role: a.role,
            verifierRole: a.verifierRole,
          }));

        const response = await fetch('/api/odinos/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            message: trimmed,
            mode: activeMode,
            engine: llmChoice.engine,
            persona: llmChoice.persona,
            activeTab: targetTab,
            history: historyForApi,
            activeSkills: enabledSkills,
            vfsFiles: kernel.files.map((f) => ({
              path: f.path,
              preview: f.content.slice(0, 120),
            })),
            swarmConfig: {
              topology: swarmTopology,
              agents: enabledSwarm,
            },
            telemetry: {
              coherenceR: metrics.orderParameterR,
              stage: physics.angelicaQuadralith.holdWriteMasterSeal
                ? 'Master Seal / Coherent'
                : physics.angelicaQuadralith.laminarFlowActive
                  ? 'Laminär'
                  : 'Avledning mot dna_junk',
              carrierFreqHz: schedulerPulseHz,
              organizationIndex: physics.organizationIndex,
              omegaZ: physics.angelicaQuadralith.phaseImpedanceOmegaZ,
              laminarFlow: physics.angelicaQuadralith.laminarFlowActive,
              scaleLockScore: physics.governanceScaleLock.totalScaleLockScore,
              eta7834Topology: eta7834.topologyLabel,
              eta7834ControlU: eta7834.controlOutputU,
              eta7834Clusters: eta7834.targetClusterCount,
              activeTasks: tasks
                .slice(0, 4)
                .map((t) => `${t.title} (${t.priorityScore.toFixed(0)}p)`),
            },
          }),
        });

        const data = (await response.json()) as {
          reply?: string;
          error?: string;
          provider?: string;
          model?: string;
          endpoint?: string;
          persona?: string;
          planSteps?: string[];
          recommendedAction?: ExecutableKernelAction;
          actionReason?: string;
          usedSkills?: string[];
          swarmContributions?: SwarmContribution[];
          toolActions?: AgentToolAction[];
        };
        if (data.provider || data.model) {
          setLastRoute(
            [data.persona, data.provider, data.model, data.endpoint].filter(Boolean).join(' · '),
          );
        }

        if (!response.ok || !data.reply) {
          throw new Error(data.error || `Serverfel (${response.status})`);
        }

        const recAction: ExecutableKernelAction =
          data.recommendedAction === 'heal' ||
          data.recommendedAction === 'drift' ||
          data.recommendedAction === 'reprioritize'
            ? data.recommendedAction
            : 'none';

        const toolActions = Array.isArray(data.toolActions) ? data.toolActions : [];

        let executedNow = false;
        if (activeMode === 'agent' && autoExecuteAgentActions && recAction !== 'none') {
          executeKernelAction(recAction);
          executedNow = true;
        }

        let toolsExecutedNow = false;
        let toolResults: string[] | undefined;
        if (
          activeMode === 'agent' &&
          autoExecuteAgentActions &&
          toolActions.length > 0 &&
          onExecuteToolActions
        ) {
          toolResults = onExecuteToolActions(toolActions);
          toolsExecutedNow = true;
        }

        const replyMsg: SharedChatMessage = {
          id: nextId() + 2,
          role: 'model',
          mode: activeMode,
          tabContext: targetTab,
          text: data.reply,
          timestamp: new Date().toLocaleTimeString('sv-SE', { hour12: false }),
          planSteps: data.planSteps,
          usedSkills: data.usedSkills,
          swarmContributions: data.swarmContributions,
          recommendedAction: recAction,
          actionReason: data.actionReason,
          actionExecuted: executedNow,
          toolActions: toolActions.length > 0 ? toolActions : undefined,
          toolResults,
          toolsExecuted: toolsExecutedNow,
        };
        onChangeMessages((prev) => [...prev, replyMsg]);
      } catch (err: unknown) {
        setErrorMsg(
          err instanceof Error
            ? err.message
            : activeTab === 'mobilnod'
              ? 'Kunde inte hämta svar från Mobilnod S20.'
              : 'Kunde inte hämta svar från Angelica AI i OdinOS.'
        );
      } finally {
        setIsSending(false);
      }
    },
    [
      activeTab,
      autoExecuteAgentActions,
      chatMode,
      eta7834.controlOutputU,
      eta7834.targetClusterCount,
      eta7834.topologyLabel,
      executeKernelAction,
      isSending,
      kernel.files,
      llmChoice,
      messages,
      metrics.orderParameterR,
      onChangeMessages,
      onExecuteToolActions,
      physics.angelicaQuadralith.holdWriteMasterSeal,
      physics.angelicaQuadralith.laminarFlowActive,
      physics.angelicaQuadralith.phaseImpedanceOmegaZ,
      physics.governanceScaleLock.totalScaleLockScore,
      physics.organizationIndex,
      runLocalCliCommand,
      schedulerPulseHz,
      scopeFilter,
      skills,
      swarmAgents,
      swarmTopology,
      tasks,
      variant,
    ]
  );

  useEffect(() => {
    if (!externalTrigger || externalTrigger.id === lastExternalIdRef.current) return;
    lastExternalIdRef.current = externalTrigger.id;
    void sendMessage(
      externalTrigger.prompt,
      externalTrigger.mode,
      externalTrigger.tabContext ?? activeTab
    );
  }, [activeTab, externalTrigger, sendMessage]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage(input);
  };

  const handleManualExecuteAction = (msgId: number, action: ExecutableKernelAction) => {
    executeKernelAction(action);
    onChangeMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, actionExecuted: true } : m))
    );
  };

  const handleManualExecuteTools = (msgId: number, actions: AgentToolAction[]) => {
    if (!onExecuteToolActions || actions.length === 0) return;
    const results = onExecuteToolActions(actions);
    onChangeMessages((prev) =>
      prev.map((m) =>
        m.id === msgId ? { ...m, toolsExecuted: true, toolResults: results } : m
      )
    );
  };

  const handleClearActiveTab = () => {
    setErrorMsg(null);
    onChangeMessages((prev) => [
      ...prev.filter((m) => scopeFilter === 'all' ? false : m.tabContext !== activeTab),
      {
        id: nextId(),
        role: 'model',
        mode: chatMode,
        tabContext: activeTab,
        text: `Flödet rensat för ${APP_TAB_META[activeTab].label}. ${
          activeTab === 'mobilnod' ? 'Mobilnod S20' : 'Angelica'
        } är redo i ${
          chatMode === 'cli' ? 'CLI Mode' : chatMode === 'agent' ? 'Agent Mode' : 'Chat Mode'
        }.`,
        timestamp: new Date().toLocaleTimeString('sv-SE', { hour12: false }),
      },
    ]);
  };

  const quickPrompts = getQuickPromptsForTab(activeTab, chatMode);
  const angelica = physics.angelicaQuadralith;
  const activeSkillCount = skills.filter((s) => s.enabled).length;
  const activeSwarmCount = swarmAgents.filter((a) => a.enabled).length;
  const tabMeta = APP_TAB_META[activeTab];
  const voiceName = activeTab === 'mobilnod' ? 'Mobilnod S20' : 'Angelica';

  const actionLabel = (action: ExecutableKernelAction) => {
    if (action === 'heal') return 'Kör 0D-läkning (heal)';
    if (action === 'drift') return 'Injicera fasdrift (drift)';
    if (action === 'reprioritize') return 'Omprioritera uppgiftskö';
    return '';
  };

  const renderMessageThread = (heightClass: string) => (
    <div
      ref={scrollRef}
      className={`${heightClass} overflow-y-auto bg-[#080B10] border border-[#1E2636] rounded p-3 space-y-2.5`}
    >
      {visibleMessages.length === 0 ? (
        <div className="h-full min-h-[120px] flex flex-col items-center justify-center text-center px-4 text-xs text-slate-400 space-y-1.5">
          <div className="font-mono text-cyan-300">
            Flikfilter aktivt · {tabMeta.label}
          </div>
          <p className="max-w-md text-[11px] text-slate-400">
            Inga meddelanden i fliken <span className="text-slate-200">{tabMeta.label}</span> än.
            Ställ en fråga nedan eller växla till <span className="font-mono text-slate-300">Alla flikar</span>.
          </p>
        </div>
      ) : (
        visibleMessages.map((msg) => {
          const msgTabLabel = APP_TAB_META[msg.tabContext]?.shortLabel ?? msg.tabContext;
          const modelName = msg.tabContext === 'mobilnod' ? 'Mobilnod S20' : 'Angelica';
          if (msg.mode === 'cli') {
            return (
              <div key={msg.id} className="font-mono text-[11px] space-y-1">
                {msg.role === 'user' ? (
                  <div className="text-amber-300 font-semibold">
                    odinos-cli [{msgTabLabel} · {msg.timestamp}] $ {msg.text}
                  </div>
                ) : (
                  <pre className="text-slate-200 whitespace-pre-wrap leading-relaxed pl-2 border-l border-[#1E2636]">
                    {msg.text}
                  </pre>
                )}
              </div>
            );
          }

          return (
            <div
              key={msg.id}
              className={`flex items-start gap-2.5 ${
                msg.role === 'user' ? 'justify-end' : 'justify-start'
              }`}
            >
              {msg.role === 'model' && (
                <div className="w-7 h-7 rounded-full overflow-hidden border border-cyan-500/40 bg-[#111620] shrink-0 mt-0.5">
                  {msg.tabContext === 'mobilnod' ? (
                    <div className="w-full h-full flex items-center justify-center text-[9px] font-mono text-amber-300">
                      S20
                    </div>
                  ) : !avatarFailed ? (
                    <img
                      src={ANGELICA_AVATAR_URL}
                      alt="Angelica"
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarFailed(true)}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[11px] font-mono text-cyan-300">
                      Ψ
                    </div>
                  )}
                </div>
              )}

              <div
                className={`max-w-[88%] rounded px-3 py-2 text-xs leading-relaxed border space-y-2 ${
                  msg.role === 'user'
                    ? 'bg-cyan-500/12 border-cyan-500/40 text-slate-100'
                    : 'bg-[#111620] border-[#1E2636] text-slate-200'
                }`}
              >
                <div className="flex items-center justify-between gap-3 text-[10px] font-mono text-slate-400">
                  <span
                    className={
                      msg.role === 'model'
                        ? msg.mode === 'agent'
                          ? 'text-emerald-300 font-semibold'
                          : 'text-cyan-300 font-semibold'
                        : 'text-slate-300'
                    }
                  >
                    {msg.role === 'model'
                      ? msg.mode === 'agent'
                        ? `${modelName} · Agent`
                        : modelName
                      : msg.mode === 'agent'
                        ? 'Operatör · Agent'
                        : 'Operatör'}
                    {scopeFilter === 'all' && (
                      <span className="text-slate-500 font-normal"> · {msgTabLabel}</span>
                    )}
                  </span>
                  <span>{msg.timestamp}</span>
                </div>

                <div className="whitespace-pre-wrap">{msg.text}</div>

                {msg.planSteps && msg.planSteps.length > 0 && (
                  <div className="pt-2 border-t border-[#1E2636] space-y-1 font-mono text-[11px]">
                    <div className="text-[10px] text-slate-400">EXEKVERINGSPLAN</div>
                    {msg.planSteps.map((step, i) => (
                      <div key={i} className="text-slate-300">
                        <span className="text-emerald-400 mr-1.5">{i + 1}.</span>
                        {step}
                      </div>
                    ))}
                  </div>
                )}

                {msg.swarmContributions && msg.swarmContributions.length > 0 && (
                  <div className="pt-2 border-t border-[#1E2636] space-y-1 font-mono text-[11px]">
                    <div className="text-[10px] text-slate-400">SWARM-SYNTES</div>
                    {msg.swarmContributions.map((sc, i) => (
                      <div key={i} className="text-slate-300">
                        <span className="text-cyan-300 font-semibold">{sc.agent}:</span>{' '}
                        <span>{sc.note}</span>
                      </div>
                    ))}
                  </div>
                )}

                {msg.toolActions && msg.toolActions.length > 0 && (
                  <div className="pt-2 border-t border-[#1E2636] space-y-1.5 font-mono text-[11px]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] text-slate-400">
                        AGENTVERKTYG ({msg.toolActions.length})
                      </span>
                      {!msg.toolsExecuted && onExecuteToolActions && (
                        <button
                          type="button"
                          onClick={() =>
                            handleManualExecuteTools(msg.id, msg.toolActions!)
                          }
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/25 transition-colors cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                          <span>Kör verktyg ({msg.toolActions.length})</span>
                        </button>
                      )}
                    </div>
                    {msg.toolsExecuted && msg.toolResults && msg.toolResults.length > 0 ? (
                      <div className="space-y-0.5">
                        {msg.toolResults.map((res, idx) => (
                          <div key={idx} className="text-emerald-300">
                            ● {res}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-0.5">
                        {msg.toolActions.map((act, idx) => (
                          <div key={idx} className="text-cyan-300">
                            ◆ {act.label || act.type}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {((msg.usedSkills && msg.usedSkills.length > 0) ||
                  (msg.recommendedAction && msg.recommendedAction !== 'none')) && (
                  <div className="pt-2 border-t border-[#1E2636] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
                    {msg.usedSkills && msg.usedSkills.length > 0 && (
                      <span className="text-slate-400">
                        Skills: {msg.usedSkills.join(' · ')}
                      </span>
                    )}

                    {msg.recommendedAction &&
                      msg.recommendedAction !== 'none' &&
                      (msg.actionExecuted ? (
                        <span className="text-emerald-400 font-semibold">
                          ● Utförd: {actionLabel(msg.recommendedAction)}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            handleManualExecuteAction(msg.id, msg.recommendedAction!)
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/25 transition-colors cursor-pointer"
                        >
                          <Play className="w-3 h-3" />
                          <span>{actionLabel(msg.recommendedAction)}</span>
                        </button>
                      ))}
                  </div>
                )}
              </div>
            </div>
          );
        })
      )}

      {isSending && (
        <div className="flex items-center gap-2 text-xs font-mono text-cyan-300 pl-2">
          <span>
            {chatMode === 'agent'
              ? `◆ Agent Mode analyserar ${tabMeta.label} med Skills & Swarm...`
              : chatMode === 'cli'
                ? '◆ Exekverar CLI-fråga mot OdinOS...'
                : `◆ ${voiceName} bearbetar ${tabMeta.label}-telemetri...`}
          </span>
        </div>
      )}
    </div>
  );

  // Compact collapsible contextual dock for the 4 focused non-OdinOS tabs
  if (variant === 'dock') {
    return (
      <section
        aria-label={`Kontextuell ${voiceName}-chatt`}
        className="bg-[#111620] border border-[#1E2636] rounded-md overflow-hidden"
      >
        <div className="px-4 py-2.5 bg-[#0F141D] flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setDockExpanded((v) => !v)}
            className="flex items-center gap-3 text-left cursor-pointer"
          >
            <div className="w-8 h-8 rounded-full overflow-hidden border border-cyan-500/50 bg-[#080B10] shrink-0">
              {activeTab === 'mobilnod' ? (
                <div className="w-full h-full flex items-center justify-center text-[10px] font-mono text-amber-300">
                  S20
                </div>
              ) : !avatarFailed ? (
                <img
                  src={ANGELICA_AVATAR_URL}
                  alt="Angelica"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarFailed(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-xs font-mono text-cyan-300">
                  Ψ
                </div>
              )}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-100">
                  {voiceName} · Kontextflöde ({tabMeta.label})
                </span>
                <span className="text-[11px] font-mono text-emerald-400">
                  {isSending ? '◆ Bearbetar' : '● Synkad'}
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                {scopeFilter === 'active'
                  ? `Visar ${activeTabCount} inlägg för ${tabMeta.label}`
                  : `Visar alla ${messages.length} inlägg över alla flikar`}{' '}
                · {chatMode === 'agent' ? 'Agent Mode' : chatMode === 'cli' ? 'CLI Mode' : 'Chat'}
              </div>
            </div>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {/* Scope Filter */}
            <div className="flex items-center gap-0.5 p-0.5 bg-[#0B0E14] border border-[#1E2636] rounded text-[11px] font-mono">
              <button
                type="button"
                onClick={() => onChangeScopeFilter('active')}
                className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                  scopeFilter === 'active'
                    ? 'bg-[#1B2434] text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Aktiv flik ({activeTabCount})
              </button>
              <button
                type="button"
                onClick={() => onChangeScopeFilter('all')}
                className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                  scopeFilter === 'all'
                    ? 'bg-[#1B2434] text-cyan-300'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Alla ({messages.length})
              </button>
            </div>

            {/* Mode Switcher */}
            <div className="flex items-center gap-0.5 p-0.5 bg-[#0B0E14] border border-[#1E2636] rounded text-[11px] font-mono">
              {(['chat', 'agent', 'cli'] as ChatInteractionMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    onChangeChatMode(m);
                    setDockExpanded(true);
                  }}
                  className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
                    chatMode === m
                      ? m === 'agent'
                        ? 'bg-emerald-500/15 text-emerald-300'
                        : m === 'cli'
                          ? 'bg-amber-500/15 text-amber-300'
                          : 'bg-[#1B2434] text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m === 'chat' ? 'Chat' : m === 'agent' ? 'Agent' : 'CLI'}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setDockExpanded((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono text-slate-200 bg-[#0B0E14] border border-[#1E2636] rounded hover:border-cyan-500/50 transition-colors cursor-pointer"
            >
              {dockExpanded ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Fäll in</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Öppna chatt</span>
                </>
              )}
            </button>
          </div>
        </div>

        {dockExpanded && (
          <div className="p-3.5 border-t border-[#1E2636] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {quickPrompts.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    disabled={isSending}
                    onClick={() => void sendMessage(prompt)}
                    className="px-2.5 py-1 text-[11px] font-mono bg-[#0B0E14] text-slate-300 border border-[#1E2636] rounded hover:border-cyan-500/50 hover:text-cyan-300 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    {chatMode === 'cli' ? `$ ${prompt}` : prompt}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={handleClearActiveTab}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono text-slate-400 bg-[#0B0E14] border border-[#1E2636] rounded hover:text-slate-200 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Rensa flik</span>
              </button>
            </div>

            {renderMessageThread('min-h-[160px] max-h-[240px]')}

            {errorMsg && (
              <div className="px-3 py-1.5 rounded border border-rose-500/50 bg-rose-500/10 text-xs font-mono text-rose-300">
                ✖ {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="flex gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                disabled={isSending}
                placeholder={
                  chatMode === 'cli'
                    ? `odinos-cli [${tabMeta.shortLabel}]$ skriv kommando (t.ex. /eta7834, physics, heal)...`
                    : `Fråga ${voiceName} om ${tabMeta.label.toLowerCase()}...`
                }
                className={`flex-1 px-3 py-2 text-xs bg-[#0B0E14] border border-[#1E2636] rounded text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 disabled:opacity-60 ${
                  chatMode === 'cli' ? 'font-mono' : ''
                }`}
              />
              <button
                type="submit"
                disabled={isSending || !input.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-cyan-500 text-slate-950 rounded hover:bg-cyan-400 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {chatMode === 'cli' ? (
                  <Terminal className="w-3.5 h-3.5" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>{chatMode === 'cli' ? 'Kör' : chatMode === 'agent' ? 'Utför' : 'Skicka'}</span>
              </button>
            </form>
          </div>
        )}
      </section>
    );
  }

  // Full window layout inside OdinOS Virtual Desktop
  return (
    <div className="flex flex-col h-full min-h-0 gap-2.5">
      {/* Compact Angelica Portrait & Mode Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2.5 border-b border-[#1E2636] shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-md overflow-hidden border border-cyan-500/45 bg-[#080B10] shrink-0">
            {!avatarFailed ? (
              <img
                src={ANGELICA_AVATAR_URL}
                alt="AI-genererat porträtt av Angelica i OdinOS"
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="w-full h-full object-cover object-top"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center font-mono text-sm text-cyan-300">
                Ψ
              </div>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-100 truncate">
                {llmChoice.persona === 'odins_eye'
                  ? 'Odens öga'
                  : llmChoice.persona === 'emilia'
                    ? 'Emilia'
                    : activeTab === 'mobilnod'
                      ? 'Mobilnod S20 · 10.10.10.10'
                      : 'Angelica · Quadralith AI'}
              </span>
              <span
                className={`text-[10px] font-mono font-semibold whitespace-nowrap ${
                  isSending
                    ? 'text-cyan-300'
                    : angelica.laminarFlowActive
                      ? 'text-emerald-400'
                      : 'text-amber-400'
                }`}
              >
                {isSending
                  ? '◆ Kör'
                  : angelica.laminarFlowActive
                    ? '● Laminär'
                    : '▲ Avleder'}
              </span>
            </div>
            <div className="text-[10px] font-mono text-slate-400 tabular-nums truncate">
              r={(metrics.orderParameterR * 100).toFixed(0)}% · Ω_Z=
              {angelica.phaseImpedanceOmegaZ.toFixed(3)} · {activeSkillCount} skills ·{' '}
              {activeSwarmCount} svärm · k={eta7834.targetClusterCount}
              {lastRoute ? ` · ${lastRoute}` : ''}
            </div>
          </div>
        </div>

        {/* Mode Switcher */}
        <div className="flex flex-wrap items-center gap-1.5">
          <label htmlFor={engineFieldId} className="sr-only">
            Motor
          </label>
          <select
            id={engineFieldId}
            value={llmChoice.engine}
            onChange={(event) => chooseLlm(event.target.value as LlmEngine, llmChoice.persona)}
            className="rounded border border-[#1E2636] bg-[#0B0E14] px-1.5 py-1 text-[11px] font-mono text-slate-200"
          >
            {LLM_ENGINES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <label htmlFor={personaFieldId} className="sr-only">
            Röst
          </label>
          <select
            id={personaFieldId}
            value={llmChoice.persona}
            onChange={(event) => chooseLlm(llmChoice.engine, event.target.value as LlmPersona)}
            className="rounded border border-[#1E2636] bg-[#0B0E14] px-1.5 py-1 text-[11px] font-mono text-slate-200"
          >
            {LLM_PERSONAS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
          <div
            className="flex items-center gap-0.5 p-0.5 bg-[#0B0E14] border border-[#1E2636] rounded"
            role="group"
            aria-label="Chattläge"
          >
            <button
              type="button"
              aria-pressed={chatMode === 'chat'}
              onClick={() => onChangeChatMode('chat')}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono rounded transition-colors cursor-pointer ${
                chatMode === 'chat'
                  ? 'bg-[#1B2434] text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <MessageSquare className="w-3 h-3" />
              <span>Chat</span>
            </button>
            <button
              type="button"
              aria-pressed={chatMode === 'agent'}
              onClick={() => onChangeChatMode('agent')}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono rounded transition-colors cursor-pointer ${
                chatMode === 'agent'
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Bot className="w-3 h-3" />
              <span>Agent</span>
            </button>
            <button
              type="button"
              aria-pressed={chatMode === 'cli'}
              onClick={() => onChangeChatMode('cli')}
              className={`inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono rounded transition-colors cursor-pointer ${
                chatMode === 'cli'
                  ? 'bg-amber-500/15 text-amber-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Terminal className="w-3 h-3" />
              <span>CLI</span>
            </button>
          </div>
        </div>
      </div>

      {/* Scope Filter + Agent Auto-Action + Clear */}
      <div className="flex flex-wrap items-center justify-between gap-2 shrink-0 text-[11px] font-mono">
        <div className="flex items-center gap-1 p-0.5 bg-[#0B0E14] border border-[#1E2636] rounded">
          <button
            type="button"
            onClick={() => onChangeScopeFilter('active')}
            className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
              scopeFilter === 'active'
                ? 'bg-[#1B2434] text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            OdinOS ({activeTabCount})
          </button>
          <button
            type="button"
            onClick={() => onChangeScopeFilter('all')}
            className={`px-2 py-0.5 rounded transition-colors cursor-pointer ${
              scopeFilter === 'all'
                ? 'bg-[#1B2434] text-cyan-300'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Alla flikar ({messages.length})
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          {chatMode === 'agent' && (
            <button
              type="button"
              aria-pressed={autoExecuteAgentActions}
              onClick={() => setAutoExecuteAgentActions((v) => !v)}
              className={`px-2 py-0.5 rounded border transition-colors cursor-pointer ${
                autoExecuteAgentActions
                  ? 'bg-emerald-500/12 text-emerald-300 border-emerald-500/40'
                  : 'bg-[#0B0E14] text-slate-400 border-[#1E2636]'
              }`}
            >
              Auto: {autoExecuteAgentActions ? 'PÅ' : 'AV'}
            </button>
          )}
          <button
            type="button"
            onClick={handleClearActiveTab}
            className="inline-flex items-center gap-1 px-2 py-0.5 text-slate-300 bg-[#0B0E14] border border-[#1E2636] rounded hover:border-slate-600 transition-colors cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            <span>Rensa</span>
          </button>
        </div>
      </div>

      {/* Quick Prompts */}
      <div className="flex flex-wrap gap-1.5 shrink-0">
        {quickPrompts.map((prompt) => (
          <button
            key={prompt}
            type="button"
            disabled={isSending}
            onClick={() => void sendMessage(prompt)}
            className="px-2 py-1 text-[10px] font-mono bg-[#0B0E14] text-slate-300 border border-[#1E2636] rounded hover:border-cyan-500/50 hover:text-cyan-300 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {chatMode === 'cli' ? `$ ${prompt}` : prompt}
          </button>
        ))}
      </div>

      {/* Flexible Thread Container */}
      {renderMessageThread('flex-1 min-h-[140px]')}

      {errorMsg && (
        <div className="px-2.5 py-1.5 rounded border border-rose-500/50 bg-rose-500/10 text-[11px] font-mono text-rose-300 shrink-0">
          ✖ {errorMsg}
        </div>
      )}

      {/* Input Bar */}
      <form onSubmit={handleSubmit} className="flex gap-2 shrink-0">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={isSending}
          placeholder={
            chatMode === 'cli'
              ? 'odinos-cli$ help, ps, /eta7834, skills, swarm, heal...'
              : chatMode === 'agent'
                ? `Ge ${voiceName} ett agentuppdrag...`
                : `Skriv till ${voiceName} i OdenOS...`
          }
          className={`flex-1 px-3 py-1.5 text-xs bg-[#0B0E14] border border-[#1E2636] rounded text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500 disabled:opacity-60 ${
            chatMode === 'cli' ? 'font-mono' : ''
          }`}
        />
        <button
          type="submit"
          disabled={isSending || !input.trim()}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-cyan-500 text-slate-950 rounded hover:bg-cyan-400 disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {chatMode === 'cli' ? (
            <Terminal className="w-3.5 h-3.5" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
          <span>{chatMode === 'cli' ? 'Kör' : chatMode === 'agent' ? 'Utför' : 'Skicka'}</span>
        </button>
      </form>
    </div>
  );
};
