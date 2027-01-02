export type PipelineStageId =
  | 'coherent'
  | 'drift_detected'
  | 'execute_fallback'
  | 'return_0d'
  | 'lock_carrier'
  | 'check_invariants'
  | 'clean_expose';

export interface PipelineStageSpec {
  id: PipelineStageId;
  order: number;
  primaryLabel: string;
  targetLabel: string;
  swedishSummary: string;
  operatorFormula: string;
  subsystem: string;
}

export type AppTabId =
  | 'simulering'
  | 'karna36912'
  | 'odinos'
  | '3d'
  | 'odensvav'
  | 'mobilnod'
  | 'fysik'
  | 'kamrar'
  | 'uppgifter';

export type ClusterTopologyMode =
  | 'ring_coherent'
  | 'bipolar_torus'
  | 'tri_cluster'
  | 'quad_mesh'
  | 'core_0d';

export interface NodeClusterSummary {
  clusterId: number;
  label: string;
  cx: number;
  cy: number;
  radius: number;
  meanPhase: number;
  coherence: number;
  nodeCount: number;
  correctionLoad: number;
  color: string;
}

export interface Eta7834FeedbackState {
  enabled: boolean;
  autoTopology: boolean;
  topologyMode: ClusterTopologyMode;
  topologyLabel: string;
  targetClusterCount: number;
  errorTotal: number;
  integralError: number;
  derivativeError: number;
  controlOutputU: number;
  effectiveCouplingK: number;
  correctedNodeCount: number;
  restructureCount: number;
  lastRestructureReason: string;
  clusters: NodeClusterSummary[];
}

export interface OscillatorNode {
  id: number;
  x: number; // Normalized [-1, 1]
  y: number; // Normalized [-1, 1]
  vx: number;
  vy: number;
  theta: number; // Phase [0, 2*PI)
  omega: number; // Natural angular frequency offset
  coherence: number; // Local alignment [0, 1]
  driftEnergy: number; // Accumulated perturbation [0, 1+]
  clusterId?: number; // Dynamic Η7834 cluster assignment
  correctionPulse?: number; // Instantaneous Η7834 error correction intensity [0, 1]
  climaxPulse?: number; // Synchronized Emilia-Angelica 8 Hz / 1.25 Hz pulse intensity [0, 1]
}

export interface SimulationParams {
  nodeCount: number; // 24 - 120
  couplingK: number; // 0.0 - 4.0
  carrierFreqHz: number; // 4.0 - 12.0 (nominal 8.0 Hz)
  driftThreshold: number; // 0.50 - 0.90 (r below triggers drift)
  entropyNoise: number; // 0.0 - 1.5
  autoHeal: boolean; // Automatisk feedback-loop eller manuell stegning
  eta7834Enabled: boolean; // Η7834 adaptiv återkoppling & felkorrigering
  dynamicClustering: boolean; // Automatisk topologiomstrukturering via telemetri
  eta7834Gain: number; // Förstärkningsfaktor för Η7834-loopen [0.2 - 2.0]
  forcedTopologyMode: 'auto' | ClusterTopologyMode; // 'auto' eller manuellt låst klustertopologi
  climaxSyncEnabled?: boolean; // Synkroniserad 8 Hz Emilia <-> Angelica Klimax-puls
}

export interface InvariantMetrics {
  orderParameterR: number; // Kuramoto r in [0, 1]
  meanPhasePsi: number; // Mean phase in radians
  divergencePhi: number; // 1 - r + spatial dispersion factor
  invariantResidualK: number; // |Δk| relative to k = h/c² normalized reference
  carrierLockError: number; // Phase error against f0 = 8 Hz carrier
  latentRadiusMean: number; // Mean distance to 0D origin
  tf1766BufferLoad: number; // Residual unexposed entropy [0, 1]
  invariantsVerified: boolean;
}

export interface TelemetrySample {
  timeSec: number;
  r: number;
  divergence: number;
  carrierWave: number;
  residualK: number;
  stage: PipelineStageId;
  causalEntropyNorm?: number;
  causalEntropyNats?: number;
  carrierFreqHz?: number;
  meanFreqHz?: number;
  eta7834ControlU?: number;
  clusterCount?: number;
}

export interface TransparencyRecord {
  cycleId: number;
  timestamp: string;
  triggerReason: string;
  durationSec: number;
  minCoherenceR: number;
  restoredCoherenceR: number;
  invariantResidualK: number;
  carrierFreqHz: number;
  status: 'Verifierad' | 'Aktiv';
}

export interface CanvasLayers {
  showVectorField: boolean;
  showCarrierWave: boolean;
  showPhaseLinks: boolean;
  showPhaseVectorOverlay: boolean;
  showHeatmapLayer: boolean;
  showClusterOverlay: boolean;
}

export type SimulationEventType =
  | 'phase_transition'
  | 'drift_occurrence'
  | 'entropy_spike'
  | 'recovery_complete'
  | 'topology_recluster';

export interface SimulationEvent {
  id: number;
  timestamp: string;
  simTimeSec: number;
  type: SimulationEventType;
  title: string;
  detail: string;
  severity: 'info' | 'warning' | 'critical' | 'resolved';
  coherenceR: number;
  entropyNats: number;
}

export type OdinAppId =
  | 'angelica'
  | 'cli'
  | 'kernel'
  | 'fs'
  | 'skills'
  | 'swarm'
  | 'torus'
  | 'atlas'
  | 'grundlag'
  | 'pipeline'
  | 'voice'
  | 'docs'
  | 'search'
  | 'decisions'
  | 'research'
  | 'layers'
  | 'control1766'
  | 'vortex_pearl';

export interface OdinCustomFile {
  path: string;
  description: string;
  content: string;
  updatedAt: string;
  isUserCreated?: boolean;
}

export interface OdinCliMacro {
  id: string;
  name: string;
  description: string;
  commands: string[];
}

export type AgentToolActionType =
  | 'set_params'
  | 'set_topology'
  | 'open_window'
  | 'switch_tab'
  | 'write_file'
  | 'run_cli_macro'
  | 'export_report';

export interface AgentToolAction {
  type: AgentToolActionType;
  label?: string;
  paramsPatch?: Partial<
    Pick<
      SimulationParams,
      | 'couplingK'
      | 'carrierFreqHz'
      | 'entropyNoise'
      | 'eta7834Enabled'
      | 'dynamicClustering'
      | 'eta7834Gain'
      | 'climaxSyncEnabled'
    >
  >;
  topologyMode?: 'auto' | ClusterTopologyMode;
  windowId?: OdinAppId;
  tabId?: AppTabId;
  filePath?: string;
  fileDescription?: string;
  fileContent?: string;
  commands?: string[];
  reportFormat?: 'tf1766_json' | 'physics_md';
}



