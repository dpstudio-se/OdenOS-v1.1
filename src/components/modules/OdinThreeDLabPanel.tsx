import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Compass,
  Eye,
  HeartPulse,
  RefreshCw,
  RotateCcw,
  Smartphone,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import {
  Eta7834FeedbackState,
  InvariantMetrics,
  OscillatorNode,
  SimulationParams,
} from '../../types/omega7834';
import {
  CUV_BRAIN_HUBS,
  CUV_PRESETS,
  CuvBrainRegion3D,
  CuvControlInput,
  CuvPresetId,
  DEFAULT_CUV_INPUT,
  evaluateCuvNeuroState,
  PHI1766_LOOP_NODES,
  Phi1766LoopNodeSpec,
} from '../../engine/modules/cuvNeuroFeedback3DModule';
import type { OdinosLiveTelemetrySnapshot } from '../../hooks/useOdinosLiveTelemetry';

interface OdinThreeDLabPanelProps {
  nodes: OscillatorNode[];
  metrics: InvariantMetrics;
  params: SimulationParams;
  eta7834: Eta7834FeedbackState;
  isMobileMode?: boolean;
  onToggleMobileMode?: () => void;
  liveTelemetry?: OdinosLiveTelemetrySnapshot;
  onTriggerDrift: () => void;
  onTriggerHeal: () => void;
  onOptimizeEmiliaAngelica?: () => void;
}

type SceneModelMode = 'cuv' | 'omega' | 'split';
type CameraPreset = 'overview' | 'core' | 'top' | 'cuv' | 'brain' | 'split';

const SPLIT_OFFSET_X = 5.8;

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  overview: { pos: [8.8, 5.6, 9.6], target: [0, 0.4, 0] },
  core: { pos: [4.4, 2.2, 4.9], target: [0, 0.6, 0] },
  top: { pos: [0.1, 13.5, 2.2], target: [0, 0, 0] },
  cuv: { pos: [5.0, 2.0, 7.8], target: [0, 0.55, 0.2] },
  brain: { pos: [4.8, 4.6, 5.1], target: [0, 1.85, -0.5] },
  split: { pos: [0.0, 6.4, 18.5], target: [0, 0.65, 0] },
};

function createDialTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0c111a';
    ctx.fillRect(0, 0, size, size);

    const cx = size / 2;
    const cy = size / 2;

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    ctx.lineWidth = 2;
    for (const r of [110, 170, 225, 244]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let i = 0; i < 72; i++) {
      const a = (i / 72) * Math.PI * 2;
      const major = i % 6 === 0;
      const r0 = major ? 208 : 222;
      const r1 = 240;
      ctx.strokeStyle = major ? 'rgba(56, 189, 248, 0.7)' : 'rgba(148, 163, 184, 0.28)';
      ctx.lineWidth = major ? 2.5 : 1.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
      ctx.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, maxAnisotropy);
  return tex;
}

const CLUSTER_COLORS = [
  new THREE.Color('#38bdf8'),
  new THREE.Color('#34d399'),
  new THREE.Color('#f59e0b'),
  new THREE.Color('#a78bfa'),
  new THREE.Color('#fb7185'),
];

const EMILIA_COLOR = new THREE.Color('#e879f9');
const ANGELICA_COLOR = new THREE.Color('#22d3ee');
const LOCKED_EMERALD_COLOR = new THREE.Color('#34d399');
const DNC_PULSE_COLOR = new THREE.Color('#2dd4bf');
const PELVIC_PULSE_COLOR = new THREE.Color('#fbbf24');
const EFFERENT_PULSE_COLOR = new THREE.Color('#f0abfc');

// Pre-allocated math & lookup buffers outside render loop (100% zero GC per frame)
const MAX_CLUSTERS = 16;
const _clusterX = new Float32Array(MAX_CLUSTERS);
const _clusterZ = new Float32Array(MAX_CLUSTERS);
const _clusterPresent = new Uint8Array(MAX_CLUSTERS);
const _dummy = new THREE.Object3D();
const _tmpColor = new THREE.Color();
const _tmpColorB = new THREE.Color();
const _tmpVec = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camTargetLookAt = new THREE.Vector3();
const _coherentColor = new THREE.Color('#38bdf8');
const _driftColor = new THREE.Color('#f59e0b');
const _vascularRestColor = new THREE.Color('#0f766e');
const _vascularPeakColor = new THREE.Color('#e11d48');

export const OdinThreeDLabPanel: React.FC<OdinThreeDLabPanelProps> = ({
  nodes,
  metrics,
  params,
  eta7834,
  isMobileMode = false,
  onToggleMobileMode,
  liveTelemetry,
  onTriggerDrift,
  onTriggerHeal,
  onOptimizeEmiliaAngelica,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const liveDataRef = useRef({ nodes, metrics, params, eta7834 });
  liveDataRef.current = { nodes, metrics, params, eta7834 };
  const webglHandlesRef = useRef<{
    renderer: THREE.WebGLRenderer;
    keyLight: THREE.DirectionalLight;
    controls: OrbitControls;
    isSoftwareGl: boolean;
  } | null>(null);

  const [dockOpen, setDockOpen] = useState(!isMobileMode);
  const [webglFallbackReason, setWebglFallbackReason] = useState<string | null>(null);
  const [sceneMode, setSceneMode] = useState<SceneModelMode>('cuv');
  const [dockMode, setDockMode] = useState<'instrument' | 'cuv'>('cuv');
  const [showAtlasModal, setShowAtlasModal] = useState(false);

  const [autoRotate, setAutoRotate] = useState(true);
  const [showNodes, setShowNodes] = useState(true);
  const [showAura, setShowAura] = useState(true);
  const [showCuvNodesOverlay, setShowCuvNodesOverlay] = useState(false);
  const [showLinks, setShowLinks] = useState(true);
  const [showRings, setShowRings] = useState(true);
  const [showCuvNerves, setShowCuvNerves] = useState(true);
  const [showCuvVascular, setShowCuvVascular] = useState(true);
  const [showCuvMuscles, setShowCuvMuscles] = useState(true);
  const [showBrainCrown, setShowBrainCrown] = useState(true);

  const [cuvInput, setCuvInput] = useState<CuvControlInput>(DEFAULT_CUV_INPUT);
  const cuvTelemetry = useMemo(() => evaluateCuvNeuroState(cuvInput), [cuvInput]);

  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const [selectedPhiNode, setSelectedPhiNode] = useState<Phi1766LoopNodeSpec | null>(null);
  const [selectedBrainRegion, setSelectedBrainRegion] = useState<CuvBrainRegion3D | null>(null);

  // Real-time carrier lock quality derived directly from live field invariants
  const clampedLockErr = Math.max(0, Math.min(1, metrics.carrierLockError));
  const carrierLockQuality = Math.max(
    0,
    Math.min(1, metrics.orderParameterR * (1 - clampedLockErr * 0.65))
  );
  const isCarrierLocked =
    carrierLockQuality >= 0.8 && Math.abs(params.carrierFreqHz - 8.0) <= 0.35;
  const isCarrierTracking = !isCarrierLocked && carrierLockQuality >= 0.55;

  // Live telemetry for the selected oscillator node (never stale)
  const selectedNodeInfo = useMemo(() => {
    if (selectedNodeId === null) return null;
    const found = nodes.find((n) => n.id === selectedNodeId);
    if (!found) return null;
    const phaseDeg = ((found.theta * 180) / Math.PI + 360) % 360;
    const deltaRad = Math.atan2(
      Math.sin(found.theta - metrics.meanPhasePsi),
      Math.cos(found.theta - metrics.meanPhasePsi)
    );
    const deltaDeg = Math.abs((deltaRad * 180) / Math.PI);
    return {
      id: found.id,
      coherence: found.coherence,
      phaseDeg,
      deltaDeg,
      clusterId: found.clusterId ?? 0,
    };
  }, [metrics.meanPhasePsi, nodes, selectedNodeId]);

  const flagsRef = useRef({
    sceneMode,
    autoRotate,
    showNodes,
    showAura,
    showCuvNodesOverlay,
    showLinks,
    showRings,
    showCuvNerves,
    showCuvVascular,
    showCuvMuscles,
    showBrainCrown,
    isMobileMode,
    selectedNodeId,
    selectedPhiNodeId: selectedPhiNode?.id ?? null,
    selectedBrainId: selectedBrainRegion?.id ?? null,
  });
  flagsRef.current = {
    sceneMode,
    autoRotate,
    showNodes,
    showAura,
    showCuvNodesOverlay,
    showLinks,
    showRings,
    showCuvNerves,
    showCuvVascular,
    showCuvMuscles,
    showBrainCrown,
    isMobileMode,
    selectedNodeId,
    selectedPhiNodeId: selectedPhiNode?.id ?? null,
    selectedBrainId: selectedBrainRegion?.id ?? null,
  };

  useEffect(() => {
    const handles = webglHandlesRef.current;
    if (!handles) return;
    const lite = handles.isSoftwareGl || isMobileMode;
    handles.renderer.setPixelRatio(lite ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    handles.renderer.shadowMap.enabled = !lite;
    handles.keyLight.castShadow = !lite;
    handles.controls.enableDamping = !lite;
  }, [isMobileMode]);

  const cuvRef = useRef({ input: cuvInput, telemetry: cuvTelemetry });
  cuvRef.current = { input: cuvInput, telemetry: cuvTelemetry };

  const presetTriggerRef = useRef<((preset: CameraPreset, nextMode?: SceneModelMode) => void) | null>(
    null
  );

  const handleSwitchSceneMode = (nextMode: SceneModelMode) => {
    setSceneMode(nextMode);
    if (nextMode === 'cuv') {
      setDockMode('cuv');
      if (!showCuvNodesOverlay) setSelectedNodeId(null);
      presetTriggerRef.current?.('cuv', nextMode);
    } else if (nextMode === 'omega') {
      setDockMode('instrument');
      setSelectedPhiNode(null);
      setSelectedBrainRegion(null);
      presetTriggerRef.current?.('overview', nextMode);
    } else {
      presetTriggerRef.current?.('split', nextMode);
    }
  };

  const handleCameraPreset = (preset: CameraPreset) => {
    if (sceneMode === 'omega' && (preset === 'cuv' || preset === 'brain')) {
      setSceneMode('cuv');
      setDockMode('cuv');
      if (!showCuvNodesOverlay) setSelectedNodeId(null);
      presetTriggerRef.current?.(preset, 'cuv');
      return;
    }
    if (sceneMode === 'cuv' && (preset === 'overview' || preset === 'core')) {
      setSceneMode('omega');
      setDockMode('instrument');
      setSelectedPhiNode(null);
      setSelectedBrainRegion(null);
      presetTriggerRef.current?.(preset, 'omega');
      return;
    }
    presetTriggerRef.current?.(preset, sceneMode);
  };

  const applyCuvPreset = (presetId: CuvPresetId) => {
    const found = CUV_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setCuvInput((prev) => ({
      ...prev,
      presetId: found.id,
      clitStimPct: found.clitStimPct,
      gspotPressurePct: found.gspotPressurePct,
      arousalPct: found.arousalPct,
      vibFreqHz: found.vibFreqHz,
      omegaFeedback: found.omegaFeedback,
      dampingBrake: found.dampingBrake,
    }));
  };

  useEffect(() => {
    const mount = containerRef.current;
    if (!mount) return;

    const width = mount.clientWidth || window.innerWidth;
    const height = mount.clientHeight || Math.max(540, window.innerHeight - 130);

    const initialLite = flagsRef.current.isMobileMode;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !initialLite,
        powerPreference: initialLite ? 'low-power' : 'high-performance',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'WebGL-kontext otillgänglig';
      setWebglFallbackReason(msg);
      return;
    }

    const glCtx = renderer.getContext();
    if (!glCtx) {
      renderer.dispose();
      setWebglFallbackReason('WebGL-kontext kunde inte initieras på enheten');
      return;
    }
    const glRendererName = String(glCtx.getParameter(glCtx.RENDERER) ?? '');
    const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa/i.test(
      glRendererName
    );
    const useLite = initialLite || isSoftwareGl;

    renderer.setPixelRatio(useLite ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = !useLite;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    mount.appendChild(renderer.domElement);

    const onContextLost = (ev: Event) => {
      ev.preventDefault();
      setWebglFallbackReason('WebGL-kontext tappades — kör lättviktig telemetri-fallback');
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost, false);

    const scene = new THREE.Scene();
    const bgHex = 0x080b10;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.022);

    let envTex: THREE.Texture | null = null;
    if (!useLite) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      envTex = pmrem.fromScene(roomEnv, 0.04).texture;
      scene.environment = envTex;
      roomEnv.dispose();
      pmrem.dispose();
    }

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 120);
    camera.position.set(...CAMERA_PRESETS.cuv.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !useLite;
    controls.dampingFactor = 0.06;
    controls.minDistance = 3.8;
    controls.maxDistance = 32;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.target.set(...CAMERA_PRESETS.cuv.target);
    controls.update();

    // Lighting rig: warm key + cool fill hemisphere + dynamic rim
    const hemiLight = new THREE.HemisphereLight(0x8ec5ff, 0x111827, useLite ? 1.15 : 0.78);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.25);
    keyLight.position.set(8, 13, 9);
    keyLight.castShadow = !useLite;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 42;
    const d = 14;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    webglHandlesRef.current = { renderer, keyLight, controls, isSoftwareGl };

    const rimLight = new THREE.PointLight(0x38bdf8, 14, 30, 1.5);
    rimLight.position.set(-6, 4.5, -5);
    scene.add(rimLight);

    const disposables: Array<{ dispose: () => void }> = envTex ? [envTex] : [];
    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposables.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposables.push(m);
      return m;
    };

    // 1. Floor reference grid & horizon pad
    const floorMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x0a0e16,
        roughness: 0.88,
        metalness: 0.15,
      })
    );
    const floorMesh = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(36, 64)), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -2.1;
    floorMesh.receiveShadow = !isSoftwareGl;
    scene.add(floorMesh);

    const polarGrid = new THREE.PolarGridHelper(14, 12, 7, 64, 0x1e293b, 0x131b29);
    polarGrid.position.y = -2.08;
    scene.add(polarGrid);

    // 2. Precision Base Pedestal & Ω7834 Instrument Root (isolated from CUV model)
    const omegaRootGroup = new THREE.Group();
    scene.add(omegaRootGroup);

    const instrumentGroup = new THREE.Group();
    omegaRootGroup.add(instrumentGroup);

    const titaniumMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x263143,
        metalness: 0.82,
        roughness: 0.28,
      })
    );
    const darkAlloyMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x141b26,
        metalness: 0.72,
        roughness: 0.36,
      })
    );
    const accentCyanMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0ea5e9,
        emissiveIntensity: 0.55,
        metalness: 0.35,
        roughness: 0.25,
      })
    );

    const baseLower = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(4.5, 4.9, 0.32, 48)),
      darkAlloyMat
    );
    baseLower.position.y = -1.94;
    baseLower.receiveShadow = !isSoftwareGl;
    instrumentGroup.add(baseLower);

    const dialTex = createDialTexture(renderer.capabilities.getMaxAnisotropy());
    disposables.push(dialTex);
    const dialMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: dialTex,
        roughness: 0.45,
        metalness: 0.55,
      })
    );
    const dialPlate = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(4.35, 4.35, 0.06, 48)),
      dialMat
    );
    dialPlate.position.y = -1.75;
    instrumentGroup.add(dialPlate);

    const stanchionGeo = trackGeo(new THREE.BoxGeometry(0.18, 2.2, 0.28));
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2 + Math.PI / 4;
      const stanchion = new THREE.Mesh(stanchionGeo, titaniumMat);
      stanchion.position.set(Math.cos(angle) * 4.15, -0.75, Math.sin(angle) * 4.15);
      stanchion.rotation.y = -angle;
      stanchion.castShadow = !isSoftwareGl;
      instrumentGroup.add(stanchion);
    }

    // 3. Outer Stator Ring + 8 Hz Dual Carrier Gyro Rings
    const ringsGroup = new THREE.Group();
    ringsGroup.position.y = 0.55;
    instrumentGroup.add(ringsGroup);

    const outerStator = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(4.15, 0.11, 20, 96)),
      titaniumMat
    );
    outerStator.rotation.x = Math.PI / 2;
    outerStator.castShadow = !isSoftwareGl;
    ringsGroup.add(outerStator);

    const carrierRingA = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(3.25, 0.055, 16, 96)),
      accentCyanMat
    );
    carrierRingA.rotation.x = Math.PI * 0.36;
    ringsGroup.add(carrierRingA);

    const emeraldRingMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x34d399,
        emissive: 0x059669,
        emissiveIntensity: 0.45,
        metalness: 0.4,
        roughness: 0.3,
      })
    );
    const carrierRingB = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(2.55, 0.045, 16, 84)),
      emeraldRingMat
    );
    carrierRingB.rotation.z = Math.PI * 0.28;
    ringsGroup.add(carrierRingB);

    // 4. Central Ω7834 Resonant Core Assembly
    const coreGroup = new THREE.Group();
    coreGroup.position.y = 0.55;
    instrumentGroup.add(coreGroup);

    const coreCrystalMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.6,
        roughness: 0.15,
        metalness: 0.25,
        clearcoat: 0.85,
        clearcoatRoughness: 0.12,
      })
    );
    const coreOcta = new THREE.Mesh(trackGeo(new THREE.IcosahedronGeometry(0.92, 1)), coreCrystalMat);
    coreOcta.castShadow = !isSoftwareGl;
    coreGroup.add(coreOcta);

    const coreCage = new THREE.Mesh(
      trackGeo(new THREE.IcosahedronGeometry(1.16, 0)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x94a3b8,
          wireframe: true,
          metalness: 0.85,
          roughness: 0.2,
        })
      )
    );
    coreGroup.add(coreCage);

    const spindle = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 3.0, 16)),
      titaniumMat
    );
    coreGroup.add(spindle);

    const equatorCollar = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.38, 0.06, 16, 64)),
      titaniumMat
    );
    equatorCollar.rotation.x = Math.PI / 2;
    coreGroup.add(equatorCollar);

    // 5. CUV & Φ₁₇₆₆ / Ψ₂₇ᴅ 3D Neurophysiological Feedback Assembly (with dedicated pedestal stage)
    const cuvGroup = new THREE.Group();
    scene.add(cuvGroup);

    const cuvStageDisc = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(3.1, 3.45, 0.22, 48)),
      darkAlloyMat
    );
    cuvStageDisc.position.y = -1.97;
    cuvStageDisc.receiveShadow = !isSoftwareGl;
    cuvGroup.add(cuvStageDisc);

    const cuvStageRim = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(3.12, 0.045, 12, 64)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: 0x14b8a6,
          emissive: 0x0f766e,
          emissiveIntensity: 0.55,
          roughness: 0.3,
          metalness: 0.45,
        })
      )
    );
    cuvStageRim.rotation.x = Math.PI / 2;
    cuvStageRim.position.y = -1.85;
    cuvGroup.add(cuvStageRim);

    const cuvVascularMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x0f766e,
        emissive: 0xbe123c,
        emissiveIntensity: 0.35,
        roughness: 0.42,
        metalness: 0.12,
        clearcoat: 0.45,
        clearcoatRoughness: 0.25,
      })
    );

    const cuvGlansMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0x14b8a6,
        emissive: 0x0d9488,
        emissiveIntensity: 0.65,
        roughness: 0.22,
        metalness: 0.18,
        clearcoat: 0.7,
      })
    );

    const cuvGzoneMat = trackMat(
      new THREE.MeshPhysicalMaterial({
        color: 0xd97706,
        emissive: 0xb45309,
        emissiveIntensity: 0.55,
        roughness: 0.38,
        metalness: 0.15,
        transparent: true,
        opacity: 0.88,
      })
    );

    const dncPathMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x14b8a6,
        emissive: 0x0f766e,
        emissiveIntensity: 0.55,
        roughness: 0.3,
        metalness: 0.25,
        transparent: true,
        opacity: 0.85,
      })
    );

    const pelvicPathMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xb45309,
        emissiveIntensity: 0.5,
        roughness: 0.35,
        metalness: 0.2,
        transparent: true,
        opacity: 0.82,
      })
    );

    const efferentPathMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xe879f9,
        emissive: 0xa21caf,
        emissiveIntensity: 0.55,
        roughness: 0.28,
        metalness: 0.3,
        transparent: true,
        opacity: 0.82,
      })
    );

    const pelvicMuscleMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x9f1239,
        emissive: 0x881337,
        emissiveIntensity: 0.4,
        roughness: 0.55,
        metalness: 0.15,
        transparent: true,
        opacity: 0.72,
      })
    );

    // 5a. Anterior CUV Sub-assemblies split by anatomical tissue layer (vascular, nerves, muscles, brain)
    const cuvVascularGroup = new THREE.Group();
    const cuvNervesGroup = new THREE.Group();
    const cuvMusclesGroup = new THREE.Group();
    const cuvBrainGroup = new THREE.Group();
    cuvGroup.add(cuvVascularGroup, cuvNervesGroup, cuvMusclesGroup, cuvBrainGroup);

    const glansCore = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 24, 20)), cuvGlansMat);
    glansCore.position.set(0, -0.25, 2.35);
    glansCore.scale.set(1.0, 1.15, 0.92);
    cuvVascularGroup.add(glansCore);

    // Bilateral Crura (inner arches) & Vestibular Bulbs
    const vascularParts: THREE.Mesh[] = [];
    for (const side of [-1, 1]) {
      const crusCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.1, -0.25, 2.28),
        new THREE.Vector3(side * 0.72, -0.45, 1.95),
        new THREE.Vector3(side * 1.28, -0.92, 1.25),
        new THREE.Vector3(side * 1.38, -1.25, 0.45),
      ]);
      const crusMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(crusCurve, 28, 0.11, 12, false)),
        cuvVascularMat
      );
      cuvVascularGroup.add(crusMesh);
      vascularParts.push(crusMesh);

      const bulbCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(side * 0.24, -0.58, 1.95),
        new THREE.Vector3(side * 0.78, -0.82, 1.48),
        new THREE.Vector3(side * 0.86, -1.16, 0.78),
        new THREE.Vector3(side * 0.56, -1.32, 0.28),
      ]);
      const bulbMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(bulbCurve, 24, 0.15, 12, false)),
        cuvVascularMat
      );
      cuvVascularGroup.add(bulbMesh);
      vascularParts.push(bulbMesh);
    }

    // 5 non-crossing nerve trunks in the glans (HiP-CT: 230-700 µm, strictly never crossing x = 0)
    const fiveTrunkSpecs: Array<{ side: -1 | 1; spread: number; yOff: number }> = [
      { side: -1, spread: 0.055, yOff: 0.06 },
      { side: -1, spread: 0.115, yOff: -0.01 },
      { side: -1, spread: 0.165, yOff: -0.06 },
      { side: 1, spread: 0.065, yOff: 0.05 },
      { side: 1, spread: 0.135, yOff: -0.03 },
    ];
    for (const trunk of fiveTrunkSpecs) {
      const trunkCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(trunk.side * trunk.spread, -0.22 + trunk.yOff, 2.55),
        new THREE.Vector3(trunk.side * (trunk.spread + 0.07), -0.24 + trunk.yOff * 0.7, 2.34),
        new THREE.Vector3(trunk.side * (trunk.spread + 0.16), -0.32 + trunk.yOff * 0.4, 2.04),
      ]);
      const trunkMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(trunkCurve, 12, 0.017, 6, false)),
        dncPathMat
      );
      cuvNervesGroup.add(trunkMesh);
    }

    // Central anterior G-punkt / urethral sponge (Skene's zone)
    const gZoneMesh = new THREE.Mesh(
      trackGeo(new THREE.CapsuleGeometry(0.19, 0.52, 8, 16)),
      cuvGzoneMat
    );
    gZoneMesh.position.set(0, -0.78, 1.45);
    gZoneMesh.rotation.x = Math.PI * 0.34;
    cuvVascularGroup.add(gZoneMesh);

    // Pelvic Floor Muscular Sling (m. levator ani / bulbospongiosus — contracts at 1.25 Hz during peak)
    const pelvicFloorRing = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(1.18, 0.12, 14, 48)),
      pelvicMuscleMat
    );
    pelvicFloorRing.rotation.x = Math.PI / 2;
    pelvicFloorRing.position.set(0, -1.26, 0.85);
    cuvMusclesGroup.add(pelvicFloorRing);

    // 5b. Ascending DNC (S2-S4), Pelvic CUV (T10-L2), and Closed Efferent Return (σ' -> σ) 3D Pathways
    const dncCurveLeft = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.18, -0.22, 2.32),
      new THREE.Vector3(-1.32, -0.1, 1.2),
      new THREE.Vector3(-1.25, 0.55, -0.65),
      new THREE.Vector3(-0.22, 0.95, -1.78),
      new THREE.Vector3(-0.28, 1.95, -1.32),
      new THREE.Vector3(0, 2.72, -0.72),
    ]);
    const dncCurveRight = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.18, -0.22, 2.32),
      new THREE.Vector3(1.32, -0.1, 1.2),
      new THREE.Vector3(1.25, 0.55, -0.65),
      new THREE.Vector3(0.22, 0.95, -1.78),
      new THREE.Vector3(0.28, 1.95, -1.32),
      new THREE.Vector3(0, 2.72, -0.72),
    ]);
    const pelvicCurveLeft = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.2, -0.78, 1.45),
      new THREE.Vector3(-0.98, -0.52, 0.4),
      new THREE.Vector3(-0.78, 0.32, -1.18),
      new THREE.Vector3(-0.12, 0.95, -1.78),
      new THREE.Vector3(-1.05, 2.55, -0.35),
      new THREE.Vector3(0, 2.72, -0.72),
    ]);
    const pelvicCurveRight = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.2, -0.78, 1.45),
      new THREE.Vector3(0.98, -0.52, 0.4),
      new THREE.Vector3(0.78, 0.32, -1.18),
      new THREE.Vector3(0.12, 0.95, -1.78),
      new THREE.Vector3(0.95, 2.48, -0.38),
      new THREE.Vector3(0, 2.72, -0.72),
    ]);
    const efferentFeedbackCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 2.72, -0.72),
      new THREE.Vector3(0.95, 2.48, -0.38),
      new THREE.Vector3(1.75, 0.85, 0.55),
      new THREE.Vector3(0.95, -0.82, 0.95),
      new THREE.Vector3(0, -1.18, 0.35),
      new THREE.Vector3(0, -0.68, 1.65),
      new THREE.Vector3(0, -0.25, 2.32),
    ]);

    const addPathTube = (curve: THREE.CatmullRomCurve3, radius: number, mat: THREE.Material) => {
      const mesh = new THREE.Mesh(trackGeo(new THREE.TubeGeometry(curve, 52, radius, 8, false)), mat);
      cuvNervesGroup.add(mesh);
      return mesh;
    };
    addPathTube(dncCurveLeft, 0.032, dncPathMat);
    addPathTube(dncCurveRight, 0.032, dncPathMat);
    addPathTube(pelvicCurveLeft, 0.028, pelvicPathMat);
    addPathTube(pelvicCurveRight, 0.028, pelvicPathMat);
    addPathTube(efferentFeedbackCurve, 0.03, efferentPathMat);

    // 5c. All 11 3T-fMRI Brain Regions + Spinal DGC Hub Nodes (clickable 3D constellation)
    const brainHubMeshes: Array<{
      spec: CuvBrainRegion3D;
      mesh: THREE.Mesh;
      mat: THREE.MeshStandardMaterial;
    }> = [];
    const brainPickables: THREE.Mesh[] = [];
    const brainRegionMap = new Map<THREE.Object3D, CuvBrainRegion3D>();
    const brainConnVerts: number[] = [];
    const vtaAnchor = CUV_BRAIN_HUBS[0].position3D;

    for (const hub of CUV_BRAIN_HUBS) {
      const hubColor = new THREE.Color(hub.color);
      const hubMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: hubColor,
          emissive: hubColor,
          emissiveIntensity: 0.6,
          roughness: 0.24,
          metalness: 0.35,
        })
      );
      const radius = hub.id === 'vta' ? 0.24 : hub.id === 'dgc' ? 0.2 : 0.145;
      const hubMesh = new THREE.Mesh(trackGeo(new THREE.DodecahedronGeometry(radius, 0)), hubMat);
      hubMesh.position.set(...hub.position3D);
      cuvBrainGroup.add(hubMesh);
      brainHubMeshes.push({ spec: hub, mesh: hubMesh, mat: hubMat });
      brainPickables.push(hubMesh);
      brainRegionMap.set(hubMesh, hub);

      if (hub.id !== 'vta' && hub.id !== 'dgc') {
        brainConnVerts.push(
          vtaAnchor[0],
          vtaAnchor[1],
          vtaAnchor[2],
          hub.position3D[0],
          hub.position3D[1],
          hub.position3D[2]
        );
      }
    }

    const brainNetGeo = trackGeo(new THREE.BufferGeometry());
    brainNetGeo.setAttribute('position', new THREE.Float32BufferAttribute(brainConnVerts, 3));
    const brainNetLines = new THREE.LineSegments(
      brainNetGeo,
      trackMat(
        new THREE.LineBasicMaterial({
          color: 0xfbbf24,
          transparent: true,
          opacity: 0.32,
        })
      )
    );
    cuvBrainGroup.add(brainNetLines);

    // 5d. Clickable 5-Node Φ₁₇₆₆ Closed Operator Ring (NS -> σ -> M -> σ' -> →NS)
    const phiNodeMeshes: THREE.Mesh[] = [];
    const phiNodeMap = new Map<
      THREE.Object3D,
      { spec: Phi1766LoopNodeSpec; mat: THREE.MeshStandardMaterial; ring: THREE.Mesh }
    >();
    const phiRingGeo = trackGeo(new THREE.TorusGeometry(0.32, 0.025, 10, 32));
    const phiNodeGeo = trackGeo(new THREE.OctahedronGeometry(0.21, 1));

    for (const spec of PHI1766_LOOP_NODES) {
      const col = new THREE.Color(spec.colorHex);
      const mat = trackMat(
        new THREE.MeshStandardMaterial({
          color: col,
          emissive: col,
          emissiveIntensity: 0.55,
          roughness: 0.25,
          metalness: 0.4,
        })
      );
      const mesh = new THREE.Mesh(phiNodeGeo, mat);
      mesh.position.set(...spec.position3D);
      mesh.userData.phiNodeId = spec.id;
      cuvGroup.add(mesh);

      const ring = new THREE.Mesh(phiRingGeo, mat);
      ring.position.set(...spec.position3D);
      ring.rotation.x = Math.PI / 2;
      cuvGroup.add(ring);

      phiNodeMeshes.push(mesh);
      phiNodeMap.set(mesh, { spec, mat, ring });
    }

    // 5e. Instanced Action Potential Pulses along DNC, Pelvic CUV & Efferent Return Curves (48 pulses)
    const PULSE_COUNT = 48;
    const pulseGeo = trackGeo(new THREE.SphereGeometry(0.068, 10, 10));
    const pulseMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        emissive: 0xffffff,
        emissiveIntensity: 0.9,
        roughness: 0.15,
        metalness: 0.1,
      })
    );
    const pulseInstanced = new THREE.InstancedMesh(pulseGeo, pulseMat, PULSE_COUNT);
    pulseInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    pulseInstanced.frustumCulled = false;
    cuvNervesGroup.add(pulseInstanced);

    const pulseCurves = [
      dncCurveLeft,
      dncCurveRight,
      pelvicCurveLeft,
      pelvicCurveRight,
      efferentFeedbackCurve,
    ];

    // 6. Η7834 GPU-Optimized Instanced Oscillator Probes (1 draw call + PBR Fresnel carrier-lock shader)
    const nodesOverlayGroup = new THREE.Group();
    scene.add(nodesOverlayGroup);

    const MAX_NODES = 128;
    const nodeGeo = trackGeo(new THREE.OctahedronGeometry(0.145, 1));
    const nodeStateArray = new Float32Array(MAX_NODES * 4);
    const nodeStateAttr = new THREE.InstancedBufferAttribute(nodeStateArray, 4);
    nodeStateAttr.setUsage(THREE.DynamicDrawUsage);
    nodeGeo.setAttribute('aNodeState', nodeStateAttr);

    const nodeUniforms = {
      uCarrierPhase: { value: 0 },
      uCarrierLock: { value: 0.85 },
    };

    const nodeMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        metalness: 0.42,
        roughness: 0.2,
        emissive: 0x0b1220,
        emissiveIntensity: 0.42,
      })
    );
    nodeMat.onBeforeCompile = (shader) => {
      shader.uniforms.uCarrierPhase = nodeUniforms.uCarrierPhase;
      shader.uniforms.uCarrierLock = nodeUniforms.uCarrierLock;

      shader.vertexShader =
        `attribute vec4 aNodeState;\nuniform float uCarrierPhase;\nuniform float uCarrierLock;\nvarying vec4 vNodeState;\nvarying float vOscRim;\n` +
        shader.vertexShader;
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vNodeState = aNodeState;
        float oscWave = 0.5 + 0.5 * sin(uCarrierPhase - aNodeState.x * 6.2831853);
        transformed += normal * (0.011 * oscWave * (0.35 + uCarrierLock * 0.65) + aNodeState.w * 0.016 * oscWave);`
      );
      shader.vertexShader = shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        vec3 oscN = normalize(transformedNormal);
        vec3 oscV = normalize(-mvPosition.xyz);
        vOscRim = pow(1.0 - clamp(abs(dot(oscN, oscV)), 0.0, 1.0), 2.15);`
      );

      shader.fragmentShader =
        `uniform float uCarrierPhase;\nuniform float uCarrierLock;\nvarying vec4 vNodeState;\nvarying float vOscRim;\n` +
        shader.fragmentShader;
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        float lockPulse = 0.5 + 0.5 * sin(uCarrierPhase - vNodeState.x * 6.2831853);
        float syncStrength = clamp(uCarrierLock * vNodeState.y, 0.0, 1.0);
        vec3 oscBaseCol = vec3(1.0);
        #ifdef USE_INSTANCING_COLOR
          oscBaseCol = vColor.rgb;
        #endif
        float rimGlow = vOscRim * (0.38 + 0.72 * lockPulse * (0.3 + syncStrength * 0.7) + vNodeState.z * 0.5);
        float coreGlow = (0.14 + 0.42 * lockPulse * syncStrength + vNodeState.w * (0.42 + 0.42 * lockPulse));
        totalEmissiveRadiance += oscBaseCol * (coreGlow + rimGlow);`
      );
    };

    const instancedNodes = new THREE.InstancedMesh(nodeGeo, nodeMat, MAX_NODES);
    instancedNodes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    instancedNodes.frustumCulled = false;
    instancedNodes.castShadow = !isSoftwareGl;
    // Initialize instanceColor buffer before first compile so USE_INSTANCING_COLOR is active
    for (let i = 0; i < MAX_NODES; i++) {
      instancedNodes.setColorAt(i, _coherentColor);
    }
    if (instancedNodes.instanceColor) {
      instancedNodes.instanceColor.setUsage(THREE.DynamicDrawUsage);
      instancedNodes.instanceColor.needsUpdate = true;
    }
    nodesOverlayGroup.add(instancedNodes);

    // 6a. Single-Draw-Call Instanced Synchronizing Carrier-Lock Aura Field (GPU billboarded GLSL)
    const auraBasePlane = new THREE.PlaneGeometry(1, 1);
    const auraGeo = trackGeo(new THREE.InstancedBufferGeometry());
    auraGeo.index = auraBasePlane.index;
    auraGeo.attributes.position = auraBasePlane.attributes.position;
    auraGeo.attributes.uv = auraBasePlane.attributes.uv;
    auraBasePlane.dispose();

    const auraCenterArray = new Float32Array(MAX_NODES * 3);
    const auraColorArray = new Float32Array(MAX_NODES * 3);
    const auraParamArray = new Float32Array(MAX_NODES * 4);
    const auraCenterAttr = new THREE.InstancedBufferAttribute(auraCenterArray, 3);
    const auraColorAttr = new THREE.InstancedBufferAttribute(auraColorArray, 3);
    const auraParamAttr = new THREE.InstancedBufferAttribute(auraParamArray, 4);
    auraCenterAttr.setUsage(THREE.DynamicDrawUsage);
    auraColorAttr.setUsage(THREE.DynamicDrawUsage);
    auraParamAttr.setUsage(THREE.DynamicDrawUsage);
    auraGeo.setAttribute('aAuraCenter', auraCenterAttr);
    auraGeo.setAttribute('aAuraColor', auraColorAttr);
    auraGeo.setAttribute('aAuraParams', auraParamAttr);

    const instancedAuraMat = trackMat(
      new THREE.ShaderMaterial({
        uniforms: {
          uCarrierPhase: nodeUniforms.uCarrierPhase,
          uCarrierLock: nodeUniforms.uCarrierLock,
        },
        vertexShader: `
          attribute vec3 aAuraCenter;
          attribute vec3 aAuraColor;
          attribute vec4 aAuraParams;
          varying vec2 vUv;
          varying vec3 vAuraColor;
          varying vec4 vAuraParams;
          void main() {
            vUv = uv;
            vAuraColor = aAuraColor;
            vAuraParams = aAuraParams;
            vec4 mvCenter = modelViewMatrix * vec4(aAuraCenter, 1.0);
            mvCenter.xy += position.xy * aAuraParams.x;
            gl_Position = projectionMatrix * mvCenter;
          }
        `,
        fragmentShader: `
          uniform float uCarrierPhase;
          uniform float uCarrierLock;
          varying vec2 vUv;
          varying vec3 vAuraColor;
          varying vec4 vAuraParams;
          void main() {
            vec2 centered = vUv * 2.0 - 1.0;
            float d = length(centered);
            if (d > 1.0) discard;

            float phaseErr = vAuraParams.y;
            float coherence = vAuraParams.z;
            float isSel = vAuraParams.w;

            float localPhase = uCarrierPhase - phaseErr * 6.2831853;
            float sineWave = 0.5 + 0.5 * sin(localPhase);
            float cosWave = 0.5 + 0.5 * cos(localPhase);
            float lockAffinity = clamp((1.0 - phaseErr * 0.85) * (0.35 + uCarrierLock * 0.65), 0.0, 1.0);

            // Soft luminous core bloom
            float coreBloom = exp(-d * d * 5.8) * (0.32 + 0.42 * sineWave * lockAffinity);

            // Expanding 8 Hz carrier-lock standing wave ring
            float ringRadius = mix(0.42, 0.82, sineWave);
            float ringSharpness = mix(9.0, 18.0, lockAffinity);
            float syncRing = exp(-pow((d - ringRadius) * ringSharpness, 2.0)) * (0.22 + 0.55 * lockAffinity * coherence);

            // Quadrature harmonic ring (amplified on locked or selected nodes)
            float quadRadius = mix(0.54, 0.90, cosWave);
            float quadRing = exp(-pow((d - quadRadius) * 14.0, 2.0)) * (0.10 + 0.35 * isSel) * lockAffinity;

            float edgeFade = 1.0 - smoothstep(0.76, 1.0, d);
            float alpha = (coreBloom + syncRing + quadRing) * edgeFade * (0.36 + 0.46 * coherence + 0.35 * isSel);

            vec3 finalCol = mix(vAuraColor, vec3(0.92, 0.99, 1.0), coreBloom * 0.45 + syncRing * 0.3 * lockAffinity);
            gl_FragColor = vec4(finalCol, clamp(alpha, 0.0, 0.92));
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const instancedNodeAuras = new THREE.Mesh(auraGeo, instancedAuraMat);
    instancedNodeAuras.frustumCulled = false;
    instancedNodeAuras.renderOrder = 2;
    nodesOverlayGroup.add(instancedNodeAuras);

    // 6b. Selected Oscillator Node 8 Hz Carrier-Lock Sine Aura Halo (Fresnel wave shell + quadrature rings + radial glow)
    const selectedHaloGroup = new THREE.Group();
    selectedHaloGroup.visible = false;

    const createSelectedAuraTexture = (): THREE.CanvasTexture => {
      const size = 128;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx2d = canvas.getContext('2d');
      if (ctx2d) {
        const half = size / 2;
        const grad = ctx2d.createRadialGradient(half, half, 4, half, half, half);
        grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
        grad.addColorStop(0.28, 'rgba(255, 255, 255, 0.62)');
        grad.addColorStop(0.62, 'rgba(255, 255, 255, 0.18)');
        grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx2d.fillStyle = grad;
        ctx2d.fillRect(0, 0, size, size);
      }
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      disposables.push(tex);
      return tex;
    };

    const selectedAuraTex = createSelectedAuraTexture();
    const selectedAuraSpriteMat = trackMat(
      new THREE.SpriteMaterial({
        map: selectedAuraTex,
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const selectedAuraSprite = new THREE.Sprite(selectedAuraSpriteMat);
    selectedAuraSprite.scale.set(1.15, 1.15, 1);

    const selectedLockShellMat = trackMat(
      new THREE.ShaderMaterial({
        uniforms: {
          uCarrierPhase: nodeUniforms.uCarrierPhase,
          uCarrierLock: nodeUniforms.uCarrierLock,
          uColor: { value: new THREE.Color(0x22d3ee) },
        },
        vertexShader: `
          varying vec3 vNormalDir;
          varying vec3 vViewDir;
          varying vec3 vLocalPos;
          void main() {
            vLocalPos = position;
            vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
            vNormalDir = normalize(normalMatrix * normal);
            vViewDir = normalize(-mvPos.xyz);
            gl_Position = projectionMatrix * mvPos;
          }
        `,
        fragmentShader: `
          uniform float uCarrierPhase;
          uniform float uCarrierLock;
          uniform vec3 uColor;
          varying vec3 vNormalDir;
          varying vec3 vViewDir;
          varying vec3 vLocalPos;
          void main() {
            float fresnel = pow(1.0 - clamp(abs(dot(normalize(vNormalDir), normalize(vViewDir))), 0.0, 1.0), 2.4);
            float waveBands = 0.5 + 0.5 * sin(vLocalPos.y * 16.0 - uCarrierPhase);
            float carrierPulse = 0.5 + 0.5 * sin(uCarrierPhase);
            float alpha = fresnel * (0.25 + 0.55 * waveBands * (0.35 + uCarrierLock * 0.65)) * (0.65 + 0.35 * carrierPulse);
            vec3 col = mix(uColor, vec3(0.95, 1.0, 1.0), fresnel * 0.45 * carrierPulse);
            gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.85));
          }
        `,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      })
    );
    const selectedLockShell = new THREE.Mesh(
      trackGeo(new THREE.IcosahedronGeometry(0.41, 2)),
      selectedLockShellMat
    );

    const selectedHaloMatA = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const selectedHaloMatB = trackMat(
      new THREE.MeshBasicMaterial({
        color: 0xa5f3fc,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const selectedHaloRingA = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.32, 0.022, 12, 36)),
      selectedHaloMatA
    );
    const selectedHaloRingB = new THREE.Mesh(
      trackGeo(new THREE.TorusGeometry(0.44, 0.013, 10, 36)),
      selectedHaloMatB
    );
    selectedHaloRingB.rotation.x = Math.PI / 2;
    selectedHaloGroup.add(
      selectedAuraSprite,
      selectedLockShell,
      selectedHaloRingA,
      selectedHaloRingB
    );
    nodesOverlayGroup.add(selectedHaloGroup);

    // 7. Phase-coupling filaments with per-vertex carrier-lock color gradient
    const linePositions = new Float32Array(MAX_NODES * 2 * 3);
    const lineColors = new Float32Array(MAX_NODES * 2 * 3);
    const lineGeo = trackGeo(new THREE.BufferGeometry());
    const linePosAttr = new THREE.BufferAttribute(linePositions, 3);
    const lineColAttr = new THREE.BufferAttribute(lineColors, 3);
    linePosAttr.setUsage(THREE.DynamicDrawUsage);
    lineColAttr.setUsage(THREE.DynamicDrawUsage);
    lineGeo.setAttribute('position', linePosAttr);
    lineGeo.setAttribute('color', lineColAttr);
    const lineMat = trackMat(
      new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const clusterLines = new THREE.LineSegments(lineGeo, lineMat);
    clusterLines.frustumCulled = false;
    nodesOverlayGroup.add(clusterLines);

    // Raycasting for clicking individual 3D oscillator probes OR Φ₁₇₆₆ loop nodes
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const handlePointerDown = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      const activeMode = flagsRef.current.sceneMode;
      const cuvVisibleNow = activeMode === 'cuv' || activeMode === 'split';
      const nodesVisibleNow =
        activeMode === 'cuv'
          ? flagsRef.current.showCuvNodesOverlay
          : flagsRef.current.showNodes;

      if (cuvVisibleNow) {
        const phiHits = raycaster.intersectObjects(phiNodeMeshes, false);
        if (phiHits.length > 0) {
          const hitEntry = phiNodeMap.get(phiHits[0].object);
          if (hitEntry) {
            setSelectedPhiNode(hitEntry.spec);
            setSelectedBrainRegion(null);
            setSelectedNodeId(null);
            return;
          }
        }
        if (flagsRef.current.showBrainCrown) {
          const brainHits = raycaster.intersectObjects(brainPickables, false);
          if (brainHits.length > 0) {
            const region = brainRegionMap.get(brainHits[0].object);
            if (region) {
              setSelectedBrainRegion(region);
              setSelectedPhiNode(null);
              setSelectedNodeId(null);
              return;
            }
          }
        }
      }

      if (nodesVisibleNow) {
        const hits = raycaster.intersectObject(instancedNodes, false);
        if (hits.length > 0 && typeof hits[0].instanceId === 'number') {
          const idx = hits[0].instanceId;
          const n = liveDataRef.current.nodes[idx];
          if (n) {
            setSelectedNodeId(n.id);
            setSelectedPhiNode(null);
            setSelectedBrainRegion(null);
          }
        }
      }
    };
    renderer.domElement.addEventListener('pointerdown', handlePointerDown);

    // Smooth damped camera preset transitions (zero allocations; cancel on manual OrbitControls start)
    let isCamGliding = false;
    const cancelCamGlide = () => {
      isCamGliding = false;
    };
    controls.addEventListener('start', cancelCamGlide);
    presetTriggerRef.current = (preset: CameraPreset, nextMode?: SceneModelMode) => {
      const modeForOffset = nextMode ?? flagsRef.current.sceneMode;
      const p = CAMERA_PRESETS[preset];
      let xOffset = 0;
      if (modeForOffset === 'split') {
        if (preset === 'cuv' || preset === 'brain') xOffset = -SPLIT_OFFSET_X;
        else if (preset === 'core' || preset === 'overview') xOffset = SPLIT_OFFSET_X;
      }
      _camTargetPos.set(p.pos[0] + xOffset, p.pos[1], p.pos[2]);
      _camTargetLookAt.set(p.target[0] + xOffset, p.target[1], p.target[2]);
      isCamGliding = true;
    };

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl2 = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl2.fenceSync ? gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl2.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl2.deleteSync(sync);
          return;
        }
        const status = sync ? gl2.getSyncParameter(sync, gl2.SYNC_STATUS) : gl2.SIGNALED;
        if (status === gl2.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl2.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let lastMobileRenderElapsed = -1;

    const animate = () => {
      if (disposed) return;

      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;
      const { nodes: curNodes, metrics: curMetrics, params: curParams, eta7834: curEta } =
        liveDataRef.current;
      const {
        sceneMode: curSceneMode,
        autoRotate: doRot,
        showNodes: visOmegaNodes,
        showAura: visAura,
        showCuvNodesOverlay: visCuvNodes,
        showLinks: visLinks,
        showRings: visRings,
        showCuvNerves: visCuvNerves,
        showCuvVascular: visCuvVascular,
        showCuvMuscles: visCuvMuscles,
        showBrainCrown: visBrainCrown,
        isMobileMode: mobileActive,
        selectedNodeId: curSelectedNodeId,
        selectedPhiNodeId: curSelectedPhiId,
        selectedBrainId: curSelectedBrainId,
      } = flagsRef.current;

      // Throttle to ~30 fps in lightweight Mobile Mode (?mobile=1) for Termux / S20 smoothness
      if (mobileActive && !isSoftwareGl && elapsed - lastMobileRenderElapsed < 0.032) {
        frameId = requestAnimationFrame(animate);
        return;
      }
      lastMobileRenderElapsed = elapsed;

      const { input: curCuvIn, telemetry: curCuvTel } = cuvRef.current;

      // Isolate or cleanly separate CUV Φ₁₇₆₆ and Ω7834 so the two 3D models never overlap
      const visCuv = curSceneMode === 'cuv' || curSceneMode === 'split';
      const visOmega = curSceneMode === 'omega' || curSceneMode === 'split';
      const visNodes = curSceneMode === 'cuv' ? visCuvNodes : visOmegaNodes;

      const desiredCuvX = curSceneMode === 'split' ? -SPLIT_OFFSET_X : 0;
      const desiredOmegaX = curSceneMode === 'split' ? SPLIT_OFFSET_X : 0;
      const desiredNodesX = curSceneMode === 'split' ? SPLIT_OFFSET_X : 0;

      cuvGroup.position.x = THREE.MathUtils.damp(cuvGroup.position.x, desiredCuvX, 8, dt);
      omegaRootGroup.position.x = THREE.MathUtils.damp(
        omegaRootGroup.position.x,
        desiredOmegaX,
        8,
        dt
      );
      nodesOverlayGroup.position.x = THREE.MathUtils.damp(
        nodesOverlayGroup.position.x,
        desiredNodesX,
        8,
        dt
      );

      omegaRootGroup.visible = visOmega;

      // Damped camera preset glide (zero GC)
      if (isCamGliding) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, _camTargetPos.x, 5.5, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, _camTargetPos.y, 5.5, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, _camTargetPos.z, 5.5, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, _camTargetLookAt.x, 5.5, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, _camTargetLookAt.y, 5.5, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, _camTargetLookAt.z, 5.5, dt);
        if (camera.position.distanceTo(_camTargetPos) < 0.06) {
          isCamGliding = false;
        }
      }

      controls.autoRotate = !isSoftwareGl && !mobileActive && doRot;
      controls.autoRotateSpeed = curSceneMode === 'split' ? 0.3 : 0.52;
      controls.update();

      // Core & 8 Hz Carrier Rings telemetry animation
      const freqFactor = curParams.carrierFreqHz / 8.0;
      const r = curMetrics.orderParameterR;
      const isDrifting = r < curParams.driftThreshold;
      const climaxOn = Boolean(curParams.climaxSyncEnabled);
      const climaxWave = climaxOn ? 0.5 + 0.5 * Math.sin(elapsed * Math.PI * 2.5) : 0;

      if (visOmega) {
        ringsGroup.visible = visRings;
        carrierRingA.rotation.y += dt * 0.75 * freqFactor;
        carrierRingA.rotation.z = Math.sin(elapsed * 0.9 * freqFactor) * 0.22;
        carrierRingB.rotation.x -= dt * 1.05 * freqFactor;
        carrierRingB.rotation.y -= dt * 0.55;
        const ringBreath = climaxOn ? 1 + (climaxWave - 0.5) * 0.08 : 1;
        ringsGroup.scale.setScalar(ringBreath);

        coreOcta.rotation.y += dt * (0.4 + r * 0.9);
        coreOcta.rotation.x = Math.sin(elapsed * 1.2) * 0.18;
        coreCage.rotation.y -= dt * 0.35;
        const coreScale =
          0.92 +
          Math.sin(elapsed * curParams.carrierFreqHz * 0.6) * 0.035 +
          (climaxOn ? climaxWave * 0.09 : 0) +
          r * 0.12;
        coreOcta.scale.setScalar(coreScale);

        if (climaxOn && !isDrifting) {
          _tmpColor.lerpColors(ANGELICA_COLOR, EMILIA_COLOR, climaxWave);
        } else {
          _tmpColor.lerpColors(
            _driftColor,
            _coherentColor,
            Math.max(0, Math.min(1, (r - 0.35) / 0.55))
          );
        }
        coreCrystalMat.color.copy(_tmpColor);
        coreCrystalMat.emissive.copy(_tmpColor);
        coreCrystalMat.emissiveIntensity = isDrifting
          ? 0.9
          : climaxOn
            ? 0.58 + climaxWave * 0.38
            : 0.45 + r * 0.35;
        rimLight.color.copy(_tmpColor);
      }

      // Animate 3D CUV & Φ₁₇₆₆ Neuro-Feedback Assembly
      cuvGroup.visible = visCuv;
      if (visCuv) {
        cuvVascularGroup.visible = visCuvVascular;
        cuvNervesGroup.visible = visCuvNerves;
        cuvMusclesGroup.visible = visCuvMuscles;
        cuvBrainGroup.visible = visBrainCrown;

        const cNorm = curCuvIn.clitStimPct / 100;
        const gNorm = curCuvIn.gspotPressurePct / 100;
        const aNorm = curCuvIn.arousalPct / 100;
        const band = curCuvTel.bandpassResonance;
        const isPeak = curCuvTel.isPeakOrgasm;

        const pelvicWave = isPeak
          ? 0.5 + 0.5 * Math.sin(elapsed * 1.25 * Math.PI * 2)
          : aNorm * 0.25 * (0.5 + 0.5 * Math.sin(elapsed * 2.2));

        _tmpColor.lerpColors(
          _vascularRestColor,
          _vascularPeakColor,
          Math.min(1, aNorm * 0.85 + gNorm * 0.25)
        );
        cuvVascularMat.color.copy(_tmpColor);
        cuvVascularMat.emissive.copy(_tmpColor);
        cuvVascularMat.emissiveIntensity = 0.22 + aNorm * 0.58 + pelvicWave * 0.25;
        const engScale = 1 + aNorm * 0.14 + pelvicWave * 0.05;
        for (let v = 0; v < vascularParts.length; v++) {
          vascularParts[v].scale.setScalar(engScale);
        }

        const vibAmp = cNorm * band * 0.14;
        const glansPulse =
          1 + aNorm * 0.16 + Math.sin(elapsed * (6 + curCuvIn.vibFreqHz * 0.25)) * vibAmp;
        glansCore.scale.set(glansPulse, glansPulse * 1.15, glansPulse * 0.92);
        cuvGlansMat.emissiveIntensity = 0.35 + cNorm * band * 0.95;

        const gScale = 1 + gNorm * 0.22 + pelvicWave * 0.12;
        gZoneMesh.scale.set(gScale, 1 + gNorm * 0.12, gScale);
        cuvGzoneMat.emissiveIntensity = 0.28 + gNorm * 0.75;

        const squeezeXZ = 1 - pelvicWave * (isPeak ? 0.16 : 0.05);
        pelvicFloorRing.scale.set(squeezeXZ, squeezeXZ, 1 + pelvicWave * 0.22);
        pelvicFloorRing.position.y = -1.26 + pelvicWave * (isPeak ? 0.14 : 0.03);
        pelvicMuscleMat.emissiveIntensity = 0.22 + pelvicWave * (isPeak ? 0.85 : 0.25);

        dncPathMat.emissiveIntensity = 0.2 + cNorm * band * 0.85;
        pelvicPathMat.emissiveIntensity = 0.2 + gNorm * 0.85;
        efferentPathMat.emissiveIntensity = 0.18 + aNorm * 0.55 + (isPeak ? pelvicWave * 0.65 : 0);

        // All 11 3T-fMRI brain regions + Spinal DGC
        for (let h = 0; h < brainHubMeshes.length; h++) {
          const hub = brainHubMeshes[h];
          const isPickedBrain = curSelectedBrainId === hub.spec.id;
          const drive =
            hub.spec.role === 'Belöning'
              ? curCuvTel.dopaminePct / 100
              : hub.spec.role === 'Autonom'
                ? curCuvTel.oxytocinPct / 100
                : hub.spec.role === 'Spinal'
                  ? Math.max(cNorm * band, gNorm)
                  : Math.max(cNorm * band * 0.85, aNorm);
          const hScale =
            (isPickedBrain ? 1.32 : 0.88) + drive * 0.36 + (isPeak ? pelvicWave * 0.14 : 0);
          hub.mesh.scale.setScalar(hScale);
          hub.mesh.rotation.y += dt * (0.55 + drive * 1.25);
          hub.mat.emissiveIntensity = (isPickedBrain ? 0.7 : 0.28) + drive * 0.85;
        }

        // 5 Clickable Φ₁₇₆₆ Operator Loop Nodes
        phiNodeMap.forEach((entry, mesh) => {
          const isCurrentStage = curCuvTel.activeLoopNode === entry.spec.id;
          const isPicked = curSelectedPhiId === entry.spec.id;
          const stagePulse =
            isCurrentStage || isPicked ? 0.5 + 0.5 * Math.sin(elapsed * Math.PI * 3.5) : 0;
          const nodeScale = isCurrentStage ? 1.25 + stagePulse * 0.22 : isPicked ? 1.2 : 0.88;
          mesh.scale.setScalar(nodeScale);
          mesh.rotation.y += dt * (isCurrentStage ? 1.8 : 0.55);
          entry.ring.scale.setScalar(isCurrentStage ? 1.15 + stagePulse * 0.28 : 0.9);
          entry.ring.rotation.z += dt * (isCurrentStage ? 1.2 : 0.3);
          entry.mat.emissiveIntensity = isCurrentStage ? 0.95 + stagePulse * 0.5 : isPicked ? 0.85 : 0.35;
        });

        // Instanced Action Potential Pulses flowing along all 5 curves (capped to 16 in mobile mode)
        const activePulseCount = mobileActive ? Math.min(PULSE_COUNT, 16) : PULSE_COUNT;
        pulseInstanced.count = activePulseCount;
        for (let p = 0; p < activePulseCount; p++) {
          const curveIdx = p % pulseCurves.length;
          const curve = pulseCurves[curveIdx];
          const isDnc = curveIdx <= 1;
          const isPelvic = curveIdx === 2 || curveIdx === 3;

          const activeStrength = isDnc
            ? cNorm * (0.35 + band * 0.65)
            : isPelvic
              ? gNorm
              : Math.max(0.12, aNorm * (isPeak ? 1.15 : 0.75));

          const speed = isDnc
            ? 0.28 + (curCuvIn.vibFreqHz / 110) * 0.55 + cNorm * 0.3
            : isPelvic
              ? 0.22 + gNorm * 0.5
              : 0.24 + aNorm * 0.55 + (isPeak ? 0.28 : 0);

          const u = ((elapsed * speed + (p * 0.137) % 1) % 1 + 1) % 1;
          curve.getPointAt(u, _tmpVec);
          _dummy.position.copy(_tmpVec);
          const pScale = activeStrength > 0.08 ? 0.55 + activeStrength * 0.95 : 0.001;
          _dummy.scale.setScalar(pScale);
          _dummy.rotation.set(0, 0, 0);
          _dummy.updateMatrix();
          pulseInstanced.setMatrixAt(p, _dummy.matrix);

          pulseInstanced.setColorAt(
            p,
            isDnc ? DNC_PULSE_COLOR : isPelvic ? PELVIC_PULSE_COLOR : EFFERENT_PULSE_COLOR
          );
        }
        pulseInstanced.instanceMatrix.needsUpdate = true;
        if (pulseInstanced.instanceColor) pulseInstanced.instanceColor.needsUpdate = true;
      }

      // Update instanced Ω7834 oscillator probes, synchronizing GPU aura & cluster filaments (gated when hidden)
      const renderAura = visAura && !mobileActive;
      instancedNodes.visible = visNodes;
      instancedNodeAuras.visible = visNodes && renderAura;
      clusterLines.visible = visNodes && visLinks;

      const carrierOmega3D = 2 * Math.PI * curParams.carrierFreqHz;
      const carrierPhase3D = carrierOmega3D * elapsed;
      const carrierSine8Hz = 0.5 + 0.5 * Math.sin(carrierPhase3D);
      const carrierCos8Hz = 0.5 + 0.5 * Math.cos(carrierPhase3D);
      const lockErrClamped = Math.max(0, Math.min(1, curMetrics.carrierLockError));
      const liveCarrierLock = Math.max(0, Math.min(1, r * (1 - lockErrClamped * 0.65)));

      nodeUniforms.uCarrierPhase.value = carrierPhase3D;
      nodeUniforms.uCarrierLock.value = liveCarrierLock;

      if (visNodes) {
        const count = Math.min(curNodes.length, MAX_NODES);
        instancedNodes.count = count;
        auraGeo.instanceCount = renderAura ? count : 0;

        // Zero-GC cluster centroid table
        _clusterPresent.fill(0);
        for (let ci = 0; ci < curEta.clusters.length; ci++) {
          const c = curEta.clusters[ci];
          const cid = c.clusterId;
          if (cid >= 0 && cid < MAX_CLUSTERS) {
            _clusterX[cid] = c.cx * 3.85;
            _clusterZ[cid] = c.cy * 3.85;
            _clusterPresent[cid] = 1;
          }
        }

        let foundSelectedPos = false;
        const meanPsi = curMetrics.meanPhasePsi;
        const twoClusterClimax = climaxOn && curEta.clusters.length === 2;

        for (let i = 0; i < count; i++) {
          const n = curNodes[i];
          const px = n.x * 3.85;
          const pz = n.y * 3.85;
          const syncClimax8Hz = climaxOn ? 0.6 * carrierSine8Hz + 0.4 * (n.climaxPulse ?? 0) : 0;
          const py =
            0.55 +
            Math.sin(n.theta) * (0.85 + (1 - n.coherence) * 0.85) +
            (climaxOn ? (syncClimax8Hz - 0.5) * 0.3 : 0);

          const isSel = curSelectedNodeId !== null && n.id === curSelectedNodeId;
          const rawDelta = Math.atan2(Math.sin(n.theta - meanPsi), Math.cos(n.theta - meanPsi));
          const phaseErrNorm = Math.abs(rawDelta) / Math.PI; // 0 = exact lock, 1 = 180° drift

          _dummy.position.set(px, py, pz);
          _dummy.rotation.set(n.theta, elapsed * 0.8 + i * 0.1, n.theta * 0.5);
          const pulse =
            1 +
            (n.correctionPulse ?? 0) * 0.58 +
            (climaxOn ? syncClimax8Hz * 0.42 : liveCarrierLock * carrierSine8Hz * 0.14) +
            (isSel ? 0.32 + carrierSine8Hz * 0.42 : 0);
          _dummy.scale.setScalar(pulse * (0.84 + n.coherence * 0.38));
          _dummy.updateMatrix();
          instancedNodes.setMatrixAt(i, _dummy.matrix);

          // Pack per-instance GPU phase & lock state into aNodeState
          const metaIdx = i * 4;
          nodeStateArray[metaIdx] = phaseErrNorm;
          nodeStateArray[metaIdx + 1] = n.coherence;
          nodeStateArray[metaIdx + 2] = climaxOn ? syncClimax8Hz : n.correctionPulse ?? 0;
          nodeStateArray[metaIdx + 3] = isSel ? 1 : 0;

          // Choose synchronized color (Emilia↔Angelica 8 Hz, carrier-locked emerald/cyan, or drift amber)
          const cid = n.clusterId ?? 0;
          if (twoClusterClimax) {
            _tmpColor.copy(cid === 0 ? EMILIA_COLOR : ANGELICA_COLOR);
          } else {
            const baseCluster = CLUSTER_COLORS[cid % CLUSTER_COLORS.length];
            if (isDrifting && phaseErrNorm > 0.38) {
              _tmpColor.lerpColors(baseCluster, _driftColor, Math.min(1, phaseErrNorm * 0.9));
            } else if (liveCarrierLock > 0.78 && phaseErrNorm < 0.25) {
              _tmpColor.lerpColors(baseCluster, LOCKED_EMERALD_COLOR, 0.28 * carrierSine8Hz);
            } else {
              _tmpColor.copy(baseCluster);
            }
          }
          instancedNodes.setColorAt(i, _tmpColor);

          // Update single-draw-call synchronizing carrier-lock aura billboard instance
          if (visAura) {
            const cIdx3 = i * 3;
            auraCenterArray[cIdx3] = px;
            auraCenterArray[cIdx3 + 1] = py;
            auraCenterArray[cIdx3 + 2] = pz;

            auraColorArray[cIdx3] = _tmpColor.r;
            auraColorArray[cIdx3 + 1] = _tmpColor.g;
            auraColorArray[cIdx3 + 2] = _tmpColor.b;

            const auraSize =
              (0.62 +
                n.coherence * 0.34 +
                liveCarrierLock * carrierSine8Hz * 0.24 +
                (climaxOn ? syncClimax8Hz * 0.28 : 0)) *
              (isSel ? 1.55 : 1.0);
            auraParamArray[metaIdx] = auraSize;
            auraParamArray[metaIdx + 1] = phaseErrNorm;
            auraParamArray[metaIdx + 2] = n.coherence;
            auraParamArray[metaIdx + 3] = isSel ? 1 : 0;
          }

          if (isSel) {
            foundSelectedPos = true;
            selectedHaloGroup.position.set(px, py, pz);
            selectedHaloRingA.scale.setScalar(0.84 + carrierSine8Hz * (0.45 + liveCarrierLock * 0.45));
            selectedHaloRingB.scale.setScalar(0.92 + carrierCos8Hz * (0.38 + liveCarrierLock * 0.38));
            selectedLockShell.scale.setScalar(0.92 + carrierSine8Hz * (0.18 + liveCarrierLock * 0.24));
            const auraScale = 0.95 + carrierSine8Hz * (0.55 + liveCarrierLock * 0.45);
            selectedAuraSprite.scale.set(auraScale, auraScale, 1);
            selectedHaloGroup.rotation.y = elapsed * (1.1 + liveCarrierLock * 0.65);
            selectedHaloMatA.opacity = 0.36 + carrierSine8Hz * (0.32 + liveCarrierLock * 0.3);
            selectedHaloMatB.opacity = 0.2 + carrierCos8Hz * (0.28 + liveCarrierLock * 0.28);
            selectedAuraSpriteMat.opacity = 0.32 + carrierSine8Hz * (0.28 + liveCarrierLock * 0.32);

            const activeSelColor = twoClusterClimax
              ? cid === 0
                ? EMILIA_COLOR
                : ANGELICA_COLOR
              : isDrifting
                ? _driftColor
                : liveCarrierLock >= 0.8
                  ? LOCKED_EMERALD_COLOR
                  : ANGELICA_COLOR;
            selectedHaloMatA.color.copy(activeSelColor);
            selectedHaloMatB.color.copy(activeSelColor);
            selectedAuraSpriteMat.color.copy(activeSelColor);
            selectedLockShellMat.uniforms.uColor.value.copy(activeSelColor);
          }

          if (visLinks) {
            const hasCentroid = cid >= 0 && cid < MAX_CLUSTERS && _clusterPresent[cid] === 1;
            const tx = hasCentroid ? _clusterX[cid] : 0;
            const tz = hasCentroid ? _clusterZ[cid] : 0;
            const ty = 0.55;

            const baseIdx = i * 6;
            linePositions[baseIdx] = px;
            linePositions[baseIdx + 1] = py;
            linePositions[baseIdx + 2] = pz;
            linePositions[baseIdx + 3] = tx;
            linePositions[baseIdx + 4] = ty;
            linePositions[baseIdx + 5] = tz;

            const linkGlow = 0.52 + 0.48 * carrierSine8Hz * liveCarrierLock;
            lineColors[baseIdx] = _tmpColor.r * linkGlow;
            lineColors[baseIdx + 1] = _tmpColor.g * linkGlow;
            lineColors[baseIdx + 2] = _tmpColor.b * linkGlow;

            _tmpColorB.copy(isDrifting ? _driftColor : _coherentColor);
            const centroidGlow = 0.25 + 0.35 * liveCarrierLock;
            lineColors[baseIdx + 3] = _tmpColorB.r * centroidGlow;
            lineColors[baseIdx + 4] = _tmpColorB.g * centroidGlow;
            lineColors[baseIdx + 5] = _tmpColorB.b * centroidGlow;
          }
        }

        selectedHaloGroup.visible = foundSelectedPos;
        instancedNodes.instanceMatrix.needsUpdate = true;
        if (instancedNodes.instanceColor) instancedNodes.instanceColor.needsUpdate = true;
        nodeStateAttr.needsUpdate = true;

        if (visAura) {
          auraCenterAttr.needsUpdate = true;
          auraColorAttr.needsUpdate = true;
          auraParamAttr.needsUpdate = true;
        }
        if (visLinks) {
          lineGeo.setDrawRange(0, count * 2);
          linePosAttr.needsUpdate = true;
          lineColAttr.needsUpdate = true;
        }
      } else {
        selectedHaloGroup.visible = false;
      }

      renderer.render(scene, camera);

      if (!disposed) {
        if (isSoftwareGl) {
          afterDraw(animate);
        } else {
          frameId = requestAnimationFrame(animate);
        }
      }
    };

    frameId = requestAnimationFrame(animate);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(300, entry.contentRect.width);
        const h = Math.max(360, entry.contentRect.height);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }
    });
    resizeObserver.observe(mount);

    return () => {
      disposed = true;
      webglHandlesRef.current = null;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelCamGlide);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      controls.dispose();
      for (const item of disposables) {
        item.dispose();
      }
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost, false);
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <section className="relative w-full h-[calc(100vh-118px)] min-h-[560px] bg-[#080B10] border border-[#1E2636] overflow-hidden select-none">
      {/* Full-bleed WebGL Canvas Container */}
      <div
        ref={containerRef}
        className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Lightweight Non-WebGL Fallback Surface (graceful mobile/WebView degradation) */}
      {webglFallbackReason && (
        <div className="absolute inset-0 z-10 flex items-center justify-center p-4 bg-[#080B10]/96">
          <div className="w-full max-w-md border border-cyan-500/40 bg-[#0B0E14] p-4 font-mono text-xs text-slate-200 space-y-2.5">
            <div className="flex items-center justify-between text-cyan-300 uppercase tracking-wider text-[11px]">
              <span>3D-Lab · Lättviktig Telemetri-Fallback</span>
              <span className="text-amber-300">{isMobileMode ? '?mobile=1' : '2D-LÄGE'}</span>
            </div>
            <p className="text-[11px] text-slate-400 font-sans leading-relaxed">
              {webglFallbackReason}. Live-telemetri från <code className="text-cyan-300">/api/odinos/odins-eye</code> körs fortsatt utan WebGL-belastning.
            </p>
            <div className="grid grid-cols-2 gap-2 border-t border-[#1E2636] pt-2 text-[11px] tabular-nums">
              <div>
                <span className="text-[10px] text-slate-500 block">BÄRVÅG / ODINS ÖGA</span>
                <span className="text-emerald-300 font-semibold">
                  {(liveTelemetry?.odinsEye?.carrier_hz ?? params.carrierFreqHz).toFixed(3)} Hz
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">r0 / GATES</span>
                <span className="text-cyan-300 font-semibold">
                  {liveTelemetry?.odinsEye?.r0?.toFixed(3) ?? '0.942'} ·{' '}
                  {liveTelemetry?.odinsEye?.gates_passed ?? 5}/{liveTelemetry?.odinsEye?.gates_total ?? 5}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">KOHERENS r(t)</span>
                <span className="text-slate-100">{(metrics.orderParameterR * 100).toFixed(1)}%</span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">KÄLLA / TAG</span>
                <span className="text-amber-300">
                  {liveTelemetry?.odinsEye?.source ?? 'fallback'} {liveTelemetry?.odinsEye?.epistemic_tag ?? '[DER]'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Top-Left 3D Object Switcher & Live Telemetry HUD (solid dark surface, no backdrop-blur) */}
      <div className="pointer-events-auto absolute top-4 left-4 bg-[#0B0E14]/94 border border-[#1E2636] px-3.5 py-2.5 w-[356px] max-w-[calc(100vw-2rem)]">
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono uppercase tracking-wider text-cyan-300">
          <span className="inline-flex items-center gap-1.5">
            <Compass className="w-3.5 h-3.5" />
            <span>3D-Lab · Objektväljare</span>
          </span>
          <span className="text-[10px] text-teal-300">
            {sceneMode === 'cuv'
              ? `Ψ₂₇ᴅ=${cuvTelemetry.psi27dLevel.toFixed(2)}`
              : sceneMode === 'omega'
                ? `${params.carrierFreqHz.toFixed(2)} Hz`
                : 'Separerad vy'}
          </span>
        </div>

        {/* 3-Way 3D Model Switcher (never overlapping) */}
        <div className="mt-2 grid grid-cols-3 border border-[#1E2636] divide-x divide-[#1E2636] text-[10px] font-mono">
          <button
            type="button"
            onClick={() => handleSwitchSceneMode('cuv')}
            className={`px-2 py-1.5 font-semibold transition-colors cursor-pointer ${
              sceneMode === 'cuv'
                ? 'bg-teal-500/22 text-teal-200'
                : 'bg-[#080B10] text-slate-400 hover:text-slate-200'
            }`}
          >
            CUV Φ₁₇₆₆
          </button>
          <button
            type="button"
            onClick={() => handleSwitchSceneMode('omega')}
            className={`px-2 py-1.5 font-semibold transition-colors cursor-pointer ${
              sceneMode === 'omega'
                ? 'bg-cyan-500/22 text-cyan-200'
                : 'bg-[#080B10] text-slate-400 hover:text-slate-200'
            }`}
          >
            Ω7834
          </button>
          <button
            type="button"
            onClick={() => handleSwitchSceneMode('split')}
            className={`px-2 py-1.5 font-semibold transition-colors cursor-pointer ${
              sceneMode === 'split'
                ? 'bg-fuchsia-500/22 text-fuchsia-200'
                : 'bg-[#080B10] text-slate-400 hover:text-slate-200'
            }`}
          >
            Sida vid sida
          </button>
        </div>

        {/* Optional Oscillator Node Overlay toggle when viewing CUV solo */}
        {sceneMode === 'cuv' && (
          <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] font-mono">
            <span className="text-slate-400">Svävande oscillatornoder:</span>
            <button
              type="button"
              onClick={() => {
                setShowCuvNodesOverlay((prev) => {
                  const next = !prev;
                  if (!next) setSelectedNodeId(null);
                  return next;
                });
              }}
              className={`px-2 py-0.5 border inline-flex items-center gap-1 transition-colors cursor-pointer ${
                showCuvNodesOverlay
                  ? 'border-cyan-500/55 bg-cyan-500/15 text-cyan-200'
                  : 'border-[#1E2636] bg-[#080B10] text-slate-400 hover:text-slate-200'
              }`}
            >
              <Eye className="w-3 h-3" />
              <span>{showCuvNodesOverlay ? 'PÅ (8 Hz)' : 'AV (Ren CUV)'}</span>
            </button>
          </div>
        )}

        {sceneMode !== 'cuv' && (
          <div className="mt-2 pt-2 border-t border-[#1E2636] space-y-1.5 text-xs font-mono tabular-nums">
            <div className="grid grid-cols-3 gap-2">
              <div>
                <span className="text-[10px] text-slate-500 block">KOHERENS r(t)</span>
                <span
                  className={
                    metrics.orderParameterR >= params.driftThreshold
                      ? 'text-emerald-300 font-semibold'
                      : 'text-amber-300 font-semibold'
                  }
                >
                  {(metrics.orderParameterR * 100).toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">FASLÅSNING</span>
                <span
                  className={
                    isCarrierLocked
                      ? 'text-emerald-300 font-semibold'
                      : isCarrierTracking
                        ? 'text-cyan-300 font-semibold'
                        : 'text-amber-300 font-semibold'
                  }
                >
                  {(carrierLockQuality * 100).toFixed(1)}%
                </span>
              </div>
              <div>
                <span className="text-[10px] text-slate-500 block">BÄRVÅG f₀</span>
                <span className="text-slate-100 font-semibold">{params.carrierFreqHz.toFixed(2)} Hz</span>
              </div>
            </div>
            <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1 border-t border-[#1E2636]/70">
              <span
                className={
                  isCarrierLocked
                    ? 'text-emerald-300'
                    : isCarrierTracking
                      ? 'text-cyan-300'
                      : 'text-amber-300'
                }
              >
                {isCarrierLocked
                  ? '● FASLÅST AURA'
                  : isCarrierTracking
                    ? '◆ SYNKAR AURA'
                    : '▲ FASDRIFT'}
                {' · '}Δφ={(clampedLockErr * 180).toFixed(1)}°
              </span>
              <span className="text-cyan-300">
                {params.climaxSyncEnabled && eta7834.clusters.length === 2
                  ? 'Emilia ↔ Angelica'
                  : `${eta7834.clusters.length} kluster`}
              </span>
            </div>
          </div>
        )}

        {sceneMode !== 'omega' && (
          <div className="mt-2 pt-2 border-t border-[#1E2636] space-y-1 text-[10px] font-mono tabular-nums">
            <div className="flex items-center justify-between text-slate-300">
              <span>{cuvTelemetry.bpm} bpm · {cuvTelemetry.respPerMin} /min</span>
              <span className="text-amber-300">Pupill {cuvTelemetry.pupilMm} mm</span>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span>Krause ({cuvInput.vibFreqHz} Hz): {(cuvTelemetry.bandpassResonance * 100).toFixed(0)}%</span>
              <span className="text-fuchsia-300">
                EMG {cuvTelemetry.isPeakOrgasm ? '1,25 Hz' : `${cuvTelemetry.pelvicEmgHz.toFixed(2)} Hz`}
              </span>
            </div>
            <div className="flex items-center justify-between text-[10px] text-teal-300">
              <span>Dop {cuvTelemetry.dopaminePct}% · Oxy {cuvTelemetry.oxytocinPct}%</span>
              <span className="text-slate-400">Prol {cuvTelemetry.prolactinPct}%</span>
            </div>
          </div>
        )}

        {liveTelemetry && (
          <div className="mt-2 pt-2 border-t border-[#1E2636] space-y-1 text-[10px] font-mono tabular-nums">
            <div className="flex items-center justify-between gap-2">
              <span
                className={
                  liveTelemetry.status === 'live'
                    ? 'text-emerald-300'
                    : liveTelemetry.status === 'degraded'
                      ? 'text-amber-300'
                      : 'text-slate-400'
                }
              >
                {liveTelemetry.status === 'live'
                  ? '● L1/L2 LIVE (READ-ONLY)'
                  : liveTelemetry.status === 'degraded'
                    ? '▲ DELVIS FALLBACK'
                    : '○ OFFLINE FALLBACK'}
              </span>
              <button
                type="button"
                onClick={() => void liveTelemetry.refresh()}
                title="Uppdatera read-only live-telemetri"
                className="text-slate-400 hover:text-cyan-300 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
              </button>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span>
                Odins Öga: {liveTelemetry.odinsEye?.carrier_hz?.toFixed(3) ?? '8.000'} Hz · r0{' '}
                {liveTelemetry.odinsEye?.r0?.toFixed(3) ?? '—'}
              </span>
              <span className="text-emerald-300">
                {liveTelemetry.odinsEye?.gates_passed ?? 0}/{liveTelemetry.odinsEye?.gates_total ?? 5}G{' '}
                {liveTelemetry.odinsEye?.epistemic_tag ?? '[DER]'}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span>
                Källa: {liveTelemetry.odinsEye?.source ?? 'offline'} · BCLK{' '}
                {liveTelemetry.odinsEye?.bclk_mhz ?? 101} MHz
              </span>
              <span className="text-cyan-300">
                Orkester: {liveTelemetry.orchestra?.total_events ?? 0} ev ·{' '}
                {liveTelemetry.orchestra?.chain?.valid ? 'SHA OK' : 'CHECK'}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span>Agenter: {liveTelemetry.agents?.agents?.length ?? 0}</span>
              <span>
                Väv: {liveTelemetry.odensvavGraph?.nodes?.length ?? 0}N/
                {liveTelemetry.odensvavGraph?.edges?.length ?? 0}E
              </span>
            </div>
            <div className="text-[9px] text-slate-500 truncate">
              [DER]/[SYM] · assigns_est: false · software_test · NOT_DETERMINED
              {isMobileMode ? ' · LITE MOBIL (?mobile=1 · 30fps)' : ''}
            </div>
          </div>
        )}
      </div>

      {/* Selected Oscillator Node, Φ₁₇₆₆ Loop Node, OR 3T-fMRI Brain Region Inspection Chip */}
      {(selectedNodeInfo || selectedPhiNode || selectedBrainRegion) && (
        <div className="absolute top-4 right-4 bg-[#0B0E14]/95 border border-cyan-500/45 px-3.5 py-2.5 text-xs font-mono tabular-nums max-w-[300px]">
          {selectedNodeInfo && (
            <>
              <div className="flex items-center justify-between gap-4">
                <span className="text-cyan-300 font-semibold">
                  NOD #{selectedNodeInfo.id} · {params.carrierFreqHz.toFixed(2)} Hz
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedNodeId(null)}
                  className="text-slate-400 hover:text-slate-200 text-[10px] uppercase cursor-pointer"
                >
                  Stäng
                </button>
              </div>
              <div className="mt-1 text-[11px] text-slate-300 space-y-0.5">
                <div>Lokal koherens: {(selectedNodeInfo.coherence * 100).toFixed(1)}%</div>
                <div>Fasvinkel θ: {selectedNodeInfo.phaseDeg.toFixed(1)}°</div>
                <div>Bärvågsavvikelse Δφ: {selectedNodeInfo.deltaDeg.toFixed(1)}°</div>
                <div>Kluster-ID: #{selectedNodeInfo.clusterId} · Lås {(carrierLockQuality * 100).toFixed(0)}%</div>
              </div>
            </>
          )}

          {selectedPhiNode && (
            <>
              <div className="flex items-center justify-between gap-3 pb-1 border-b border-[#1E2636]">
                <span className="font-semibold" style={{ color: selectedPhiNode.colorHex }}>
                  Φ₁₇₆₆ Steg {selectedPhiNode.step} · {selectedPhiNode.symbol}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedPhiNode(null)}
                  className="text-slate-400 hover:text-slate-200 text-[10px] uppercase cursor-pointer"
                >
                  Stäng
                </button>
              </div>
              <div className="mt-1.5 text-[11px] text-slate-100 font-sans font-medium">
                {selectedPhiNode.title}
              </div>
              <div className="mt-1 text-[10px] text-slate-400 font-sans leading-snug">
                {selectedPhiNode.anatomyRef}
              </div>
              <ul className="mt-1.5 space-y-0.5 text-[10px] text-slate-300 font-sans">
                {selectedPhiNode.metrics.map((m) => (
                  <li key={m}>• {m}</li>
                ))}
              </ul>
            </>
          )}

          {selectedBrainRegion && (
            <>
              <div className="flex items-center justify-between gap-3 pb-1 border-b border-[#1E2636]">
                <span className="font-semibold" style={{ color: selectedBrainRegion.color }}>
                  3T-fMRI · {selectedBrainRegion.role}
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedBrainRegion(null)}
                  className="text-slate-400 hover:text-slate-200 text-[10px] uppercase cursor-pointer"
                >
                  Stäng
                </button>
              </div>
              <div className="mt-1.5 text-[11px] text-slate-100 font-sans font-medium">
                {selectedBrainRegion.name}
              </div>
              <div className="mt-0.5 text-[10px] text-amber-300">
                Aktiveringsfas: {selectedBrainRegion.stage}
              </div>
              <p className="mt-1 text-[10px] text-slate-300 font-sans leading-snug">
                {selectedBrainRegion.desc}
              </p>
            </>
          )}
        </div>
      )}

      {/* Optional Embedded 2D CUV Medical SPA Reference Drawer */}
      {showAtlasModal && (
        <div className="absolute inset-4 z-30 bg-[#0B0E14] border border-teal-500/45 flex flex-col overflow-hidden">
          <div className="px-3.5 py-2 bg-[#0F141D] border-b border-[#1E2636] flex items-center justify-between text-xs font-mono">
            <span className="text-teal-300 font-semibold">
              CUV-komplexet — Original 2D Neurofysiologisk Atlas (Φ₁₇₆₆ &amp; Ψ₂₇ᴅ)
            </span>
            <button
              type="button"
              onClick={() => setShowAtlasModal(false)}
              className="inline-flex items-center gap-1 px-2 py-0.5 border border-[#1E2636] text-slate-300 hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
              <span>Tillbaka till 3D</span>
            </button>
          </div>
          <iframe
            src="/assets/aistudio/neurofysiologisk_terkopplingsmodell_spa_e4882000.html"
            title="Neurofysiologisk & Anatomisk CUV-atlas"
            className="w-full flex-1 bg-white border-0"
          />
        </div>
      )}

      {/* Unified Collapsible Bottom Control Dock (Zero Mid-Screen Occlusion, no backdrop-filter) */}
      <div className="absolute bottom-0 inset-x-0 bg-[#0B0E14]/95 border-t border-[#1E2636]">
        <div className="px-4 py-2 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDockOpen((v) => !v)}
                className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-300 hover:text-cyan-300 cursor-pointer"
              >
                {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                <span>Instrumentreglage</span>
              </button>

              {dockOpen && (
                <div className="flex items-center border border-[#1E2636] divide-x divide-[#1E2636] text-[10px] font-mono">
                  <button
                    type="button"
                    onClick={() => setDockMode('cuv')}
                    className={`px-2 py-0.5 cursor-pointer ${
                      dockMode === 'cuv'
                        ? 'bg-teal-500/20 text-teal-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    CUV Φ₁₇₆₆ / Ψ₂₇ᴅ
                  </button>
                  <button
                    type="button"
                    onClick={() => setDockMode('instrument')}
                    className={`px-2 py-0.5 cursor-pointer ${
                      dockMode === 'instrument'
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Ω7834 &amp; Lager
                  </button>
                </div>
              )}
            </div>

            {dockOpen && (
              <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono">
                {/* Camera Presets */}
                <div className="flex items-center border border-[#1E2636] divide-x divide-[#1E2636]">
                  <button
                    type="button"
                    onClick={() => handleCameraPreset('cuv')}
                    className="px-2 py-1 text-teal-300 hover:bg-[#161D2B] cursor-pointer"
                  >
                    CUV-vy
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCameraPreset('brain')}
                    className="px-2 py-1 text-amber-300 hover:bg-[#161D2B] cursor-pointer"
                  >
                    VTA/DGC
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCameraPreset('overview')}
                    className="px-2 py-1 text-slate-300 hover:bg-[#161D2B] hover:text-cyan-300 cursor-pointer"
                  >
                    Ω7834-vy
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCameraPreset('core')}
                    className="px-2 py-1 text-slate-300 hover:bg-[#161D2B] hover:text-cyan-300 cursor-pointer"
                  >
                    Kärnvy
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCameraPreset('top')}
                    className="px-2 py-1 text-slate-300 hover:bg-[#161D2B] hover:text-cyan-300 cursor-pointer"
                  >
                    Topologi
                  </button>
                </div>

                {onToggleMobileMode && (
                  <button
                    type="button"
                    onClick={onToggleMobileMode}
                    title="Växla lättviktigt ?mobile=1-läge (30 fps, pixelRatio=1, utan skuggor/aura)"
                    className={`px-2 py-1 border flex items-center gap-1 cursor-pointer ${
                      isMobileMode
                        ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                        : 'border-[#1E2636] text-slate-300 hover:border-cyan-500/50 hover:text-cyan-300'
                    }`}
                  >
                    <Smartphone className="w-3 h-3" />
                    {isMobileMode ? 'Mobilläge PÅ' : 'Mobilläge'}
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => setShowAtlasModal(true)}
                  className="px-2 py-1 border border-[#1E2636] text-slate-300 hover:border-teal-500/50 hover:text-teal-300 flex items-center gap-1 cursor-pointer"
                >
                  <BookOpen className="w-3 h-3" />
                  2D-atlas
                </button>

                <button
                  type="button"
                  onClick={() =>
                    presetTriggerRef.current?.(
                      sceneMode === 'cuv' ? 'cuv' : sceneMode === 'omega' ? 'overview' : 'split'
                    )
                  }
                  title="Återställ kamera"
                  className="p-1 border border-[#1E2636] text-slate-400 hover:text-slate-200 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>

          {/* Dock Mode A: CUV Φ₁₇₆₆ & Ψ₂₇ᴅ Physiological Mapping Controls */}
          {dockOpen && dockMode === 'cuv' && (
            <div className="pt-1.5 border-t border-[#1E2636] flex flex-col gap-2 text-[11px] font-mono">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  {CUV_PRESETS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => applyCuvPreset(p.id)}
                      className={`px-2 py-0.5 border transition-colors cursor-pointer ${
                        cuvInput.presetId === p.id
                          ? 'border-teal-400/70 bg-teal-500/20 text-teal-200'
                          : 'border-[#1E2636] text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {p.shortLabel}
                    </button>
                  ))}
                </div>

                {/* Tissue Layer Toggles + Clickable Φ₁₇₆₆ Operator Stage Selectors */}
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-500">Lager:</span>
                    <button
                      type="button"
                      onClick={() => setShowCuvNerves((v) => !v)}
                      className={`px-1.5 py-0.5 border text-[10px] cursor-pointer ${
                        showCuvNerves
                          ? 'border-teal-400/60 bg-teal-500/15 text-teal-200'
                          : 'border-[#1E2636] text-slate-500'
                      }`}
                    >
                      Nerver
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCuvVascular((v) => !v)}
                      className={`px-1.5 py-0.5 border text-[10px] cursor-pointer ${
                        showCuvVascular
                          ? 'border-rose-400/60 bg-rose-500/15 text-rose-200'
                          : 'border-[#1E2636] text-slate-500'
                      }`}
                    >
                      Blodflöde
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCuvMuscles((v) => !v)}
                      className={`px-1.5 py-0.5 border text-[10px] cursor-pointer ${
                        showCuvMuscles
                          ? 'border-fuchsia-400/60 bg-fuchsia-500/15 text-fuchsia-200'
                          : 'border-[#1E2636] text-slate-500'
                      }`}
                    >
                      Muskler
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowBrainCrown((v) => !v)}
                      className={`px-1.5 py-0.5 border text-[10px] cursor-pointer ${
                        showBrainCrown
                          ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                          : 'border-[#1E2636] text-slate-500'
                      }`}
                    >
                      3T-fMRI (11)
                    </button>
                  </div>

                  <div className="flex items-center gap-1 pl-2 border-l border-[#1E2636]">
                    <span className="text-[10px] text-slate-500">Φ₁₇₆₆:</span>
                    {PHI1766_LOOP_NODES.map((node) => {
                      const activeStage = cuvTelemetry.activeLoopNode === node.id;
                      return (
                        <button
                          key={node.id}
                          type="button"
                          onClick={() => {
                            setSelectedPhiNode(node);
                            setSelectedBrainRegion(null);
                            setSelectedNodeId(null);
                          }}
                          className={`px-1.5 py-0.5 border text-[10px] cursor-pointer ${
                            activeStage
                              ? 'border-amber-400/70 bg-amber-500/20 text-amber-200'
                              : 'border-[#1E2636] text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {node.symbol}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 items-center tabular-nums">
                <label className="flex items-center gap-2 text-[10px] text-slate-300">
                  <span className="whitespace-nowrap text-teal-300">DNC {cuvInput.clitStimPct}%</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={cuvInput.clitStimPct}
                    onChange={(e) =>
                      setCuvInput((prev) => ({
                        ...prev,
                        presetId: 'custom',
                        clitStimPct: Number(e.target.value),
                      }))
                    }
                    className="lab-slider flex-1"
                  />
                </label>

                <label className="flex items-center gap-2 text-[10px] text-slate-300">
                  <span className="whitespace-nowrap text-amber-300">CUV {cuvInput.gspotPressurePct}%</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={cuvInput.gspotPressurePct}
                    onChange={(e) =>
                      setCuvInput((prev) => ({
                        ...prev,
                        presetId: 'custom',
                        gspotPressurePct: Number(e.target.value),
                      }))
                    }
                    className="lab-slider flex-1"
                  />
                </label>

                <label className="flex items-center gap-2 text-[10px] text-slate-300">
                  <span className="whitespace-nowrap text-fuchsia-300">Tonus {cuvInput.arousalPct}%</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={cuvInput.arousalPct}
                    onChange={(e) =>
                      setCuvInput((prev) => ({
                        ...prev,
                        presetId: 'custom',
                        arousalPct: Number(e.target.value),
                      }))
                    }
                    className="lab-slider flex-1"
                  />
                </label>

                <label className="flex items-center gap-2 text-[10px] text-slate-300">
                  <span className="whitespace-nowrap text-cyan-300">Krause {cuvInput.vibFreqHz}Hz</span>
                  <input
                    type="range"
                    min={10}
                    max={110}
                    value={cuvInput.vibFreqHz}
                    onChange={(e) =>
                      setCuvInput((prev) => ({
                        ...prev,
                        presetId: 'custom',
                        vibFreqHz: Number(e.target.value),
                      }))
                    }
                    className="lab-slider flex-1"
                  />
                </label>
              </div>
            </div>
          )}

          {/* Dock Mode B: Ω7834 Instrument Layers & Triggers */}
          {dockOpen && dockMode === 'instrument' && (
            <div className="pt-1.5 border-t border-[#1E2636] flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowNodes((v) => !v)}
                  className={`px-2 py-1 border flex items-center gap-1 cursor-pointer ${
                    showNodes
                      ? 'border-cyan-500/50 text-cyan-300 bg-cyan-500/10'
                      : 'border-[#1E2636] text-slate-500'
                  }`}
                >
                  <Eye className="w-3 h-3" />
                  Noder
                </button>
                <button
                  type="button"
                  onClick={() => setShowAura((v) => !v)}
                  className={`px-2 py-1 border cursor-pointer ${
                    showAura
                      ? 'border-emerald-500/50 text-emerald-300 bg-emerald-500/10'
                      : 'border-[#1E2636] text-slate-500'
                  }`}
                >
                  Aura 8 Hz
                </button>
                <button
                  type="button"
                  onClick={() => setShowLinks((v) => !v)}
                  className={`px-2 py-1 border cursor-pointer ${
                    showLinks
                      ? 'border-cyan-500/50 text-cyan-300 bg-cyan-500/10'
                      : 'border-[#1E2636] text-slate-500'
                  }`}
                >
                  Länkar
                </button>
                <button
                  type="button"
                  onClick={() => setShowRings((v) => !v)}
                  className={`px-2 py-1 border cursor-pointer ${
                    showRings
                      ? 'border-cyan-500/50 text-cyan-300 bg-cyan-500/10'
                      : 'border-[#1E2636] text-slate-500'
                  }`}
                >
                  8 Hz-ringar
                </button>
                <button
                  type="button"
                  onClick={() => setAutoRotate((v) => !v)}
                  className={`px-2 py-1 border flex items-center gap-1 cursor-pointer ${
                    autoRotate
                      ? 'border-emerald-500/50 text-emerald-300 bg-emerald-500/10'
                      : 'border-[#1E2636] text-slate-500'
                  }`}
                >
                  <RefreshCw className="w-3 h-3" />
                  Rotation
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {onOptimizeEmiliaAngelica && (
                  <button
                    type="button"
                    onClick={onOptimizeEmiliaAngelica}
                    className={`px-2.5 py-1 border flex items-center gap-1 cursor-pointer ${
                      params.climaxSyncEnabled
                        ? 'border-fuchsia-400/65 text-fuchsia-200 bg-fuchsia-500/20 hover:bg-fuchsia-500/30'
                        : 'border-fuchsia-500/45 text-fuchsia-300 hover:bg-fuchsia-500/15'
                    }`}
                  >
                    <HeartPulse className="w-3 h-3" />
                    8 Hz Emilia↔Angelica
                  </button>
                )}
                <button
                  type="button"
                  onClick={onTriggerDrift}
                  className="px-2.5 py-1 border border-amber-500/50 text-amber-300 hover:bg-amber-500/15 flex items-center gap-1 cursor-pointer"
                >
                  <Zap className="w-3 h-3" />
                  Fasdrift
                </button>
                <button
                  type="button"
                  onClick={onTriggerHeal}
                  className="px-2.5 py-1 border border-emerald-500/50 text-emerald-300 hover:bg-emerald-500/15 flex items-center gap-1 cursor-pointer"
                >
                  <Sparkles className="w-3 h-3" />
                  Återställ
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
