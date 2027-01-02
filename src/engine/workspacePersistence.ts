import {
  AppTabId,
  CanvasLayers,
  OdinAppId,
  OdinCliMacro,
  OdinCustomFile,
  SimulationParams,
} from '../types/omega7834';
import {
  ChatInteractionMode,
  ChatScopeFilter,
  OdinSkill,
  SharedChatMessage,
  SwarmAgent,
  SwarmTopology,
} from './modules/odinOsSkillsSwarmModule';
import { OdinWindowState } from '../components/modules/OdinWindowFrame';
import { SystemTask } from './taskScheduler';

export const WORKSPACE_STORAGE_KEY = 'omega7834_odinos_workspace_v2';

export const DEFAULT_CUSTOM_FILES: Record<string, OdinCustomFile> = {
  '/dna_minne/operator.log': {
    path: '/dna_minne/operator.log',
    description: 'Lokal operatörslogg i .dna_minne (sparas i webbläsaren)',
    content: [
      '# .dna_minne · Operatörsanteckningar',
      'F0_SYNC=8.000 Hz (T0=125 ms)',
      'ETA7834_FEEDBACK=ACTIVE',
      'STATUS=Redo för lokala anteckningar, makron och Agent-skrivningar.',
    ].join('\n'),
    updatedAt: new Date().toLocaleTimeString('sv-SE', { hour12: false }),
    isUserCreated: true,
  },
};

export const DEFAULT_CLI_MACROS: OdinCliMacro[] = [
  {
    id: 'macro-stabilize',
    name: 'Stabilize 8Hz',
    description: 'Kontrollera fysik, kör 0D-läkning och lista processer',
    commands: ['physics', 'heal', 'ps'],
  },
  {
    id: 'macro-audit',
    name: 'Full Audit',
    description: 'Granska filsystem, invarianter och prioriteringskö',
    commands: ['ls', 'cat /tf1766/invariants.json', 'tasks'],
  },
  {
    id: 'macro-stress',
    name: 'Stress & Inspect',
    description: 'Injicera fasdrift och läs av fältets omedelbara svar',
    commands: ['drift', 'physics', 'ps'],
  },
];

export interface PersistedWorkspaceState {
  version: 2;
  savedAt: string;
  activeTab: AppTabId;
  params: SimulationParams;
  layers: CanvasLayers;
  chatMessages: SharedChatMessage[];
  chatMode: ChatInteractionMode;
  chatScopeFilter: ChatScopeFilter;
  enabledSkillIds: string[];
  enabledSwarmIds: string[];
  swarmTopology: SwarmTopology;
  tasks: SystemTask[];
  customFiles: Record<string, OdinCustomFile>;
  cliMacros: OdinCliMacro[];
  odinWindows?: Record<OdinAppId, OdinWindowState>;
  wallpaperMode?: 'discreet' | 'full';
  swarmSyncRevision?: number;
}

export function loadPersistedWorkspace(): Partial<PersistedWorkspaceState> | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedWorkspaceState>;
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed;
  } catch {
    return null;
  }
}

export function savePersistedWorkspace(state: PersistedWorkspaceState): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const compact: PersistedWorkspaceState = {
      ...state,
      chatMessages: state.chatMessages.slice(-80),
    };
    window.localStorage.setItem(WORKSPACE_STORAGE_KEY, JSON.stringify(compact));
  } catch {
    // Quota or private-browsing errors ignored gracefully
  }
}

export function clearPersistedWorkspace(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(WORKSPACE_STORAGE_KEY);
  } catch {
    // Ignore
  }
}

export function applySavedSkills(
  defaults: OdinSkill[],
  enabledIds?: string[]
): OdinSkill[] {
  if (!Array.isArray(enabledIds)) return defaults;
  const set = new Set(enabledIds);
  return defaults.map((s) => ({ ...s, enabled: set.has(s.id) }));
}

export function applySavedSwarmAgents(
  defaults: SwarmAgent[],
  enabledIds?: string[]
): SwarmAgent[] {
  if (!Array.isArray(enabledIds)) return defaults;
  const set = new Set(enabledIds);
  return defaults.map((a) => ({ ...a, enabled: set.has(a.id) }));
}
