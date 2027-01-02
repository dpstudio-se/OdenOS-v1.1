import { AgentToolAction, AppTabId } from '../../types/omega7834';

export type ChatInteractionMode = 'chat' | 'agent' | 'cli';
export type ChatScopeFilter = 'active' | 'all';
export type ExecutableKernelAction = 'none' | 'heal' | 'drift' | 'reprioritize';

export interface SwarmContribution {
  agent: string;
  note: string;
}

export interface SharedChatMessage {
  id: number;
  role: 'user' | 'model';
  mode: ChatInteractionMode;
  tabContext: AppTabId;
  text: string;
  timestamp: string;
  model?: string;
  sources?: Array<{ title: string; url: string }>;
  planSteps?: string[];
  usedSkills?: string[];
  swarmContributions?: SwarmContribution[];
  recommendedAction?: ExecutableKernelAction;
  actionReason?: string;
  actionExecuted?: boolean;
  toolActions?: AgentToolAction[];
  toolResults?: string[];
  toolsExecuted?: boolean;
}

export const APP_TAB_META: Record<
  AppTabId,
  { label: string; shortLabel: string; summary: string }
> = {
  simulering: {
    label: 'Simulering',
    shortLabel: 'Simulering',
    summary: 'Fältdynamik, Η7834-klustring, Ω7834-pipeline & realtidstelemetri',
  },
  karna36912: {
    label: '3-6-9-12 Kärna',
    shortLabel: '3-6-9-12',
    summary: 'Självorganiserande vaken LLM-kärna, bio-sensorer, dubbel feedback-loop & Second Brain',
  },
  odinos: {
    label: 'OdinOS',
    shortLabel: 'OdinOS',
    summary: 'Virtuellt skrivbord med fönsterhanterare, CLI, Skills, Swarm & AI-appar',
  },
  '3d': {
    label: '3D-Lab',
    shortLabel: '3D-Lab',
    summary: 'Interaktivt Three.js PBR 3D-instrument för Ω7834-kärna och klusterfält',
  },
  odensvav: {
    label: 'OdensVäv',
    shortLabel: 'OdensVäv',
    summary: 'Topologisk graf över L0–L3-boxar, orkesterlänkar och A–B–C-spärrar',
  },
  mobilnod: {
    label: 'Mobilnod S20',
    shortLabel: 'Mobilnod',
    summary: 'Termux-nod 10.10.10.10 (:3000/:8080/:8178), CJS-status och ?mobile=1-läge',
  },
  fysik: {
    label: 'Fysik & Optimering',
    shortLabel: 'Fysik',
    summary: 'Härledd fysik, Quadralith v1.1, Dilaton-gravitation & Golay G24',
  },
  kamrar: {
    label: '5 Kamrar',
    shortLabel: '5 Kamrar',
    summary: '5 spektralkamrar, 1024 Hz Orch-OR & kritikalitetskurva S_soc',
  },
  uppgifter: {
    label: 'Uppgiftskö',
    shortLabel: 'Uppgifter',
    summary: 'Dynamisk prioritering, TF 1766, RF 10:6/11:14 & Scale Lock',
  },
};

export type OdinSkillAction =
  | 'heal'
  | 'drift'
  | 'reprioritize'
  | 'inspect_impedance'
  | 'inspect_governance'
  | 'inspect_golay';

export interface OdinSkill {
  id: string;
  name: string;
  command: string;
  category: 'Kavitetskontroll' | 'Fysik & Krypto' | 'Styrning & Kö';
  description: string;
  enabled: boolean;
  action: OdinSkillAction;
  promptTemplate: string;
}

export type SwarmTopology = 'hierarchical' | 'ring_8hz' | 'falsification';

export interface SwarmAgent {
  id: string;
  name: string;
  role: string;
  domain: string;
  frequencyBand: string;
  enabled: boolean;
  verifierRole: 'Coordinator' | 'Finder' | 'Verifier';
}

export const DEFAULT_ODIN_SKILLS: OdinSkill[] = [
  {
    id: 'omega-heal',
    name: 'Ω7834 Självläkning (0D)',
    command: '/heal',
    category: 'Kavitetskontroll',
    description: 'Initierar 0D-återgång och 8 Hz bärvågslåsning när koherensen sjunker.',
    enabled: true,
    action: 'heal',
    promptTemplate:
      'Kör Ω7834 självläkning (Return-0D), utvärdera nuvarande koherens r(t) och bekräfta återställningsplanen.',
  },
  {
    id: 'impedance-diag',
    name: 'Fasimpedans & dna_junk',
    command: '/impedance',
    category: 'Kavitetskontroll',
    description: 'Övervakar Ω_Z ≤ 0.2500 samt avledning mot 1.766 Hz absorptionsbrunn (r² = 0.4225).',
    enabled: true,
    action: 'inspect_impedance',
    promptTemplate:
      'Analysera fasimpedansen Ω_Z mot taket 0.2500 och bedöm om kavitetsavledning till dna_junk (1.766 Hz) behövs.',
  },
  {
    id: 'task-scheduler',
    name: 'Dynamisk Uppgiftsprioritering',
    command: '/reprio',
    category: 'Styrning & Kö',
    description: 'Räknar om prioritetsvikter för väntande uppgifter utifrån entropi och krökning.',
    enabled: true,
    action: 'reprioritize',
    promptTemplate:
      'Omprioritera uppgiftskön i OdinOS och förklara vilken uppgift som nu ska köras först utifrån entropi och fältstabilitet.',
  },
  {
    id: 'tf1766-audit',
    name: 'TF 1766 & Normprövning',
    command: '/tf1766',
    category: 'Styrning & Kö',
    description: 'Verifierar offentlighetsbuffert, Scale Lock 0–10 och RF 10:6/11:14-portar.',
    enabled: true,
    action: 'inspect_governance',
    promptTemplate:
      'Granska TF 1766-portarna, transparensbufferten och Scale Lock-poängen i realtid.',
  },
  {
    id: 'golay-upi',
    name: 'Golay G24 & UPI-spegel',
    command: '/golay',
    category: 'Fysik & Krypto',
    description: 'Kontrollerar 24-bitars Golay-paritet (t ≤ 3 fel) och spegellåsning mot baslinje.',
    enabled: true,
    action: 'inspect_golay',
    promptTemplate:
      'Kontrollera Golay G24 felkorrigering och UPI-spegelns status mot 8 Hz-referensen.',
  },
  {
    id: 'drift-stress',
    name: 'Störningsinjektion (Stresstest)',
    command: '/drift',
    category: 'Fysik & Krypto',
    description: 'Injicerar kontrollerad fasdrift för att testa feedbackloopens dämpningstid.',
    enabled: false,
    action: 'drift',
    promptTemplate:
      'Utför ett kontrollerat stresstest genom att injicera fasdrift och analysera systemets initiala svar.',
  },
];

export const DEFAULT_SWARM_AGENTS: SwarmAgent[] = [
  {
    id: 'angelica-core',
    name: 'Angelica-Core',
    role: 'Quadralith Ψ-koordinator & Scale Lock',
    domain: 'Domän D / CMA',
    frequencyBand: '8.000 Hz (T₀=125ms)',
    enabled: true,
    verifierRole: 'Coordinator',
  },
  {
    id: 'emilia-chambers',
    name: 'Emilia-Chambers',
    role: 'Spektralkammare 1–5 & Negentropianalys',
    domain: 'Domän A / Kavitét',
    frequencyBand: '1024 Hz / 40 Hz',
    enabled: true,
    verifierRole: 'Finder',
  },
  {
    id: 'vortex-shield-ns',
    name: 'VortexShield-NS',
    role: 'Navier–Stokes R_n < 1 & Enstrofivakt',
    domain: 'Domän A / BKM',
    frequencyBand: '21.6° Spiral',
    enabled: true,
    verifierRole: 'Verifier',
  },
  {
    id: 'tf1766-guardian',
    name: 'TF1766-Guardian',
    role: 'Transparenslogg & RF 10:6/11:14-portvakt',
    domain: 'Domän C / Grundlag',
    frequencyBand: 'I_off = 0',
    enabled: true,
    verifierRole: 'Verifier',
  },
  {
    id: 'golay-g24-auditor',
    name: 'Golay-G24-Auditor',
    role: '24-bitars felkorrigering & UPI-spegling',
    domain: 'Domän B / UPI',
    frequencyBand: 'G₂₄ [24,12,8]',
    enabled: true,
    verifierRole: 'Finder',
  },
  {
    id: 'odysseus-router',
    name: 'Odysseus-Router',
    role: 'Flerstegs uppgiftsrouting & CLI-brygga',
    domain: 'Domän G / Svärm',
    frequencyBand: 'Port 3000',
    enabled: true,
    verifierRole: 'Coordinator',
  },
];

export const SWARM_TOPOLOGIES: Array<{
  id: SwarmTopology;
  label: string;
  summary: string;
}> = [
  {
    id: 'hierarchical',
    label: 'Hierarkisk (Odin-Kärna)',
    summary: 'Angelica-Core samordnar delagenter och väger samman beslut.',
  },
  {
    id: 'ring_8hz',
    label: 'Ring (8 Hz Faslås)',
    summary: 'Samtliga aktiva agenter synkroniserar sekventiellt på 125 ms mastertakt.',
  },
  {
    id: 'falsification',
    label: 'Falsifiering (Finder ≠ Verifier)',
    summary: 'Separat granskning där verifierande agenter aldrig är samma som sökande.',
  },
];
