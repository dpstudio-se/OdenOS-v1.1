import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { Crosshair, Layers, Lock, MousePointerClick, X, Zap } from 'lucide-react';
import {
  CanvasLayers,
  Eta7834FeedbackState,
  InvariantMetrics,
  OscillatorNode,
  PipelineStageId,
} from '../types/omega7834';

interface FieldCanvasProps {
  nodes: OscillatorNode[];
  metrics: InvariantMetrics;
  eta7834: Eta7834FeedbackState;
  stage: PipelineStageId;
  timeSec: number;
  carrierFreqHz: number;
  climaxSyncEnabled?: boolean;
  layers: CanvasLayers;
  onToggleLayer: (key: keyof CanvasLayers) => void;
  onPerturbAt: (normX: number, normY: number) => void;
  onLockNodePhase?: (nodeId: number) => void;
  onPerturbNode?: (nodeId: number) => void;
}

interface ProbeInfo {
  normX: number;
  normY: number;
  nearestId: number | null;
  nearestCoherence: number;
  nearestThetaDeg: number;
  nearestPhaseDriftDeg: number;
}

export const FieldCanvas: React.FC<FieldCanvasProps> = ({
  nodes,
  metrics,
  eta7834,
  stage,
  timeSec,
  carrierFreqHz,
  climaxSyncEnabled = false,
  layers,
  onToggleLayer,
  onPerturbAt,
  onLockNodePhase,
  onPerturbNode,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const heatmapSvgRef = useRef<SVGSVGElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);
  const lastHeatmapTickRef = useRef<number>(0);
  const [probe, setProbe] = useState<ProbeInfo | null>(null);
  const [interactionMode, setInteractionMode] = useState<'perturb' | 'inspect'>('perturb');
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const syncSize = () => {
      setViewportSize((prev) =>
        prev.width === el.clientWidth && prev.height === el.clientHeight
          ? prev
          : { width: el.clientWidth, height: el.clientHeight }
      );
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const hoveredNodeId = probe?.nearestId ?? null;

  const selectedNode =
    selectedNodeId !== null ? nodes.find((n) => n.id === selectedNodeId) ?? null : null;

  const getNormalizedCoords = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { normX: 0, normY: 0 };
    const rect = canvas.getBoundingClientRect();
    const minDim = Math.min(rect.width, rect.height);
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const scale = minDim * 0.43;
    const normX = (clientX - rect.left - cx) / scale;
    const normY = (clientY - rect.top - cy) / scale;
    return {
      normX: Math.max(-1.1, Math.min(1.1, normX)),
      normY: Math.max(-1.1, Math.min(1.1, normY)),
    };
  };

  const findNearestNode = (normX: number, normY: number, maxDistSq = 0.04) => {
    let nearest: OscillatorNode | null = null;
    let bestDistSq = maxDistSq;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const dSq = (n.x - normX) ** 2 + (n.y - normY) ** 2;
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        nearest = n;
      }
    }
    return nearest;
  };

  const updateProbe = (clientX: number, clientY: number) => {
    const { normX, normY } = getNormalizedCoords(clientX, clientY);
    const nearest = findNearestNode(normX, normY, 0.04);
    const nearestDriftDeg = nearest
      ? Math.round(
          (Math.atan2(
            Math.sin(nearest.theta - metrics.meanPhasePsi),
            Math.cos(nearest.theta - metrics.meanPhasePsi)
          ) *
            180) /
            Math.PI
        )
      : 0;
    setProbe({
      normX,
      normY,
      nearestId: nearest ? nearest.id : null,
      nearestCoherence: nearest ? nearest.coherence : 0,
      nearestThetaDeg: nearest ? Math.round((nearest.theta * 180) / Math.PI) : 0,
      nearestPhaseDriftDeg: nearestDriftDeg,
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const { normX, normY } = getNormalizedCoords(e.clientX, e.clientY);
    if (interactionMode === 'inspect' || e.shiftKey) {
      const nearest = findNearestNode(normX, normY, 0.08);
      setSelectedNodeId(nearest ? nearest.id : null);
      updateProbe(e.clientX, e.clientY);
      return;
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    isDraggingRef.current = true;
    onPerturbAt(normX, normY);
    updateProbe(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    updateProbe(e.clientX, e.clientY);
    if (isDraggingRef.current && interactionMode === 'perturb') {
      const { normX, normY } = getNormalizedCoords(e.clientX, e.clientY);
      onPerturbAt(normX, normY);
    }
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (width === 0 || height === 0) return;

    if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    }

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    ctx.scale(dpr, dpr);

    // Background obsidian field
    ctx.fillStyle = '#090C12';
    ctx.fillRect(0, 0, width, height);

    const cx = width / 2;
    const cy = height / 2;
    const scale = Math.min(width, height) * 0.43;

    // Shared 8 Hz carrier-lock angular frequency & Emilia <-> Angelica synchronized pulse signals (computed once per frame)
    const carrierOmega = 2 * Math.PI * carrierFreqHz;
    const carrierPhaseRad = carrierOmega * timeSec;
    const carrierSinePulse = 0.5 + 0.5 * Math.sin(carrierPhaseRad);
    const carrierCosPulse = 0.5 + 0.5 * Math.cos(carrierPhaseRad);
    const climaxEnvelope125Hz = climaxSyncEnabled
      ? 0.5 + 0.5 * Math.sin(2 * Math.PI * 1.25 * timeSec)
      : 0;
    const climaxSync8HzWave = climaxSyncEnabled
      ? 0.68 * carrierSinePulse + 0.32 * climaxEnvelope125Hz
      : 0;

    // Coordinate hairline grid
    ctx.strokeStyle = 'rgba(30, 38, 54, 0.75)';
    ctx.lineWidth = 1;
    const gridSteps = [-1, -0.5, 0, 0.5, 1];
    for (const g of gridSteps) {
      const px = cx + g * scale;
      const py = cy + g * scale;
      ctx.beginPath();
      ctx.moveTo(px, cy - scale * 1.06);
      ctx.lineTo(px, cy + scale * 1.06);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(cx - scale * 1.06, py);
      ctx.lineTo(cx + scale * 1.06, py);
      ctx.stroke();
    }

    // Concentric boundary & harmonic orbital shells
    const shells = [0.25, 0.45, 0.65, 0.96];
    for (let s = 0; s < shells.length; s++) {
      ctx.beginPath();
      ctx.arc(cx, cy, shells[s] * scale, 0, Math.PI * 2);
      ctx.strokeStyle =
        s === shells.length - 1 ? 'rgba(51, 65, 85, 0.65)' : 'rgba(30, 41, 59, 0.75)';
      ctx.setLineDash(s === shells.length - 1 ? [] : [3, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Optional 8 Hz Carrier Wave interference rings
    if (layers.showCarrierWave) {
      const wavePhase = (timeSec * carrierFreqHz * 0.35) % 1;
      const ringCount = climaxSyncEnabled ? 5 : 4;
      for (let rIdx = 0; rIdx < ringCount; rIdx++) {
        const frac = ((rIdx / ringCount) + wavePhase) % 1;
        const radius = frac * scale * 0.96;
        const alpha = (1 - frac) * (stage === 'lock_carrier' ? 0.45 : climaxSyncEnabled ? 0.28 : 0.18);
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle = climaxSyncEnabled
          ? rIdx % 2 === 0
            ? `rgba(232, 121, 249, ${alpha})`
            : `rgba(34, 211, 238, ${alpha})`
          : stage === 'lock_carrier'
            ? `rgba(6, 182, 212, ${alpha})`
            : `rgba(56, 189, 248, ${alpha})`;
        ctx.lineWidth = stage === 'lock_carrier' || climaxSyncEnabled ? 1.4 : 1;
        ctx.stroke();
      }
    }

    // Optional Phase-Coherent Coupling Links
    if (layers.showPhaseLinks) {
      const maxLinkDist = 0.36;
      ctx.lineWidth = 1;
      for (let i = 0; i < nodes.length; i++) {
        const a = nodes[i];
        const ax = cx + a.x * scale;
        const ay = cy + a.y * scale;
        for (let j = i + 1; j < nodes.length; j++) {
          const b = nodes[j];
          const dist = Math.hypot(a.x - b.x, a.y - b.y);
          if (dist > maxLinkDist) continue;
          const phaseSync = (Math.cos(a.theta - b.theta) + 1) * 0.5;
          if (phaseSync < 0.6) continue;
          const opacity = (1 - dist / maxLinkDist) * phaseSync * 0.38;
          ctx.strokeStyle =
            stage === 'drift_detected' || stage === 'execute_fallback'
              ? `rgba(245, 158, 11, ${opacity})`
              : `rgba(6, 182, 212, ${opacity})`;
          ctx.beginPath();
          ctx.moveTo(ax, ay);
          ctx.lineTo(cx + b.x * scale, cy + b.y * scale);
          ctx.stroke();
        }
      }
    }

    // Optional Vector Field velocity ticks
    if (layers.showVectorField) {
      const step = 0.32;
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
      ctx.lineWidth = 1;
      for (let gx = -0.8; gx <= 0.81; gx += step) {
        for (let gy = -0.8; gy <= 0.81; gy += step) {
          if (Math.hypot(gx, gy) > 0.92) continue;
          const px = cx + gx * scale;
          const py = cy + gy * scale;
          const r = Math.hypot(gx, gy) + 0.01;
          let vx = -gy / r;
          let vy = gx / r;
          if (stage === 'return_0d') {
            vx = -gx / r;
            vy = -gy / r;
          }
          const len = 8;
          ctx.beginPath();
          ctx.moveTo(px, py);
          ctx.lineTo(px + vx * len, py + vy * len);
          ctx.stroke();
        }
      }
    }

    // Dynamic Η7834 Node Clustering Envelopes, Centroids & Adaptive Feedback Bridges
    if (layers.showClusterOverlay && eta7834.clusters.length > 0) {
      const clusters = eta7834.clusters;
      // Inter-cluster Η7834 synchronization bridges
      if (clusters.length > 1) {
        ctx.save();
        for (let a = 0; a < clusters.length; a++) {
          for (let b = a + 1; b < clusters.length; b++) {
            const ca = clusters[a];
            const cb = clusters[b];
            const ax = cx + ca.cx * scale;
            const ay = cy + ca.cy * scale;
            const bx = cx + cb.cx * scale;
            const by = cy + cb.cy * scale;
            const phaseDiffRad = Math.atan2(
              Math.sin(ca.meanPhase - cb.meanPhase),
              Math.cos(ca.meanPhase - cb.meanPhase)
            );
            const phaseLink = (Math.cos(phaseDiffRad) + 1) * 0.5;

            if (climaxSyncEnabled && clusters.length === 2) {
              const bridgePulse = climaxSync8HzWave;
              const bridgeGrad = ctx.createLinearGradient(ax, ay, bx, by);
              bridgeGrad.addColorStop(0, `rgba(232, 121, 249, ${(0.45 + bridgePulse * 0.45).toFixed(2)})`);
              bridgeGrad.addColorStop(0.5, `rgba(255, 255, 255, ${(0.38 + carrierSinePulse * 0.42).toFixed(2)})`);
              bridgeGrad.addColorStop(1, `rgba(34, 211, 238, ${(0.45 + bridgePulse * 0.45).toFixed(2)})`);

              ctx.strokeStyle = bridgeGrad;
              ctx.lineWidth = 1.75 + bridgePulse * 1.65;
              ctx.beginPath();
              ctx.moveTo(ax, ay);
              ctx.lineTo(bx, by);
              ctx.stroke();

              // Symmetric 8 Hz standing-wave carrier pulse beads traveling between Emilia and Angelica
              const mx = (ax + bx) * 0.5;
              const my = (ay + by) * 0.5;
              const beadFrac = 0.14 + carrierSinePulse * 0.34;
              const emiliaBeadX = mx + (ax - mx) * beadFrac * 2;
              const emiliaBeadY = my + (ay - my) * beadFrac * 2;
              const angelicaBeadX = mx + (bx - mx) * beadFrac * 2;
              const angelicaBeadY = my + (by - my) * beadFrac * 2;
              const beadR = 2.4 + carrierSinePulse * 1.8;

              ctx.fillStyle = '#F5D0FE';
              ctx.beginPath();
              ctx.arc(emiliaBeadX, emiliaBeadY, beadR, 0, Math.PI * 2);
              ctx.fill();

              ctx.fillStyle = '#A5F3FC';
              ctx.beginPath();
              ctx.arc(angelicaBeadX, angelicaBeadY, beadR, 0, Math.PI * 2);
              ctx.fill();

              // Midpoint 8 Hz phase-lock readout
              const deltaDeg = Math.abs((phaseDiffRad * 180) / Math.PI);
              const periodMs = 1000 / Math.max(0.1, carrierFreqHz);
              ctx.fillStyle = '#F5D0FE';
              ctx.font = '600 9.5px "IBM Plex Mono", monospace';
              ctx.textAlign = 'center';
              ctx.fillText(
                `${carrierFreqHz.toFixed(2)} Hz SYNC · T=${periodMs.toFixed(0)}ms · Δθ=${deltaDeg.toFixed(1)}°`,
                mx,
                my + 18
              );
            } else {
              ctx.setLineDash([4, 4]);
              ctx.lineWidth = 1.25;
              ctx.strokeStyle = `rgba(16, 185, 129, ${(0.22 + phaseLink * 0.35).toFixed(2)})`;
              ctx.beginPath();
              ctx.moveTo(ax, ay);
              ctx.lineTo(bx, by);
              ctx.stroke();
              ctx.setLineDash([]);
            }
          }
        }
        ctx.restore();
      }

      // Per-cluster containment hull & centroid marker locked to synchronized 8 Hz Climax-pulse
      const climaxHullPulse = climaxSyncEnabled ? (climaxSync8HzWave - 0.5) * 9.5 : 0;
      for (let cIdx = 0; cIdx < clusters.length; cIdx++) {
        const cl = clusters[cIdx];
        if (cl.nodeCount === 0) continue;
        const ccx = cx + cl.cx * scale;
        const ccy = cy + cl.cy * scale;
        const cRad = Math.max(24, cl.radius * scale + climaxHullPulse);

        ctx.save();
        ctx.beginPath();
        ctx.arc(ccx, ccy, cRad, 0, Math.PI * 2);
        ctx.fillStyle = `${cl.color}${climaxSyncEnabled ? '1A' : '14'}`;
        ctx.fill();
        ctx.strokeStyle = `${cl.color}${climaxSyncEnabled ? 'AA' : '88'}`;
        ctx.lineWidth = climaxSyncEnabled ? 1.5 : 1.25;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Centroid crosshair & label
        ctx.strokeStyle = cl.color;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(ccx - 5, ccy);
        ctx.lineTo(ccx + 5, ccy);
        ctx.moveTo(ccx, ccy - 5);
        ctx.lineTo(ccx, ccy + 5);
        ctx.stroke();

        ctx.fillStyle = cl.color;
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(
          `${cl.label} · ${cl.nodeCount}n · ${(cl.coherence * 100).toFixed(0)}%`,
          ccx,
          ccy - cRad - 6
        );
        ctx.restore();
      }
    }

    // 0D Origin Singularity (ॐ)
    const originGlowRadius = stage === 'return_0d' ? 28 : 16;
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, originGlowRadius);
    grad.addColorStop(
      0,
      stage === 'return_0d' ? 'rgba(6, 182, 212, 0.45)' : 'rgba(148, 163, 184, 0.2)'
    );
    grad.addColorStop(1, 'rgba(6, 182, 212, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, originGlowRadius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = stage === 'return_0d' ? '#22D3EE' : '#94A3B8';
    ctx.font = '600 13px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('0D · ॐ', cx, cy - 14);
    ctx.beginPath();
    ctx.arc(cx, cy, 3, 0, Math.PI * 2);
    ctx.fill();

    let selectedNodeCache: {
      node: OscillatorNode;
      px: number;
      py: number;
      radius: number;
    } | null = null;

    // Oscillator Nodes (with soft harmonic floating offset, breathing aura & hover lift)
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const floatOffsetY = Math.sin(timeSec * 2.1 + node.id * 0.67) * 1.65;
      const isHovered = hoveredNodeId === node.id;
      const isSelected = selectedNodeId === node.id;
      const px = cx + node.x * scale;
      const py = cy + node.y * scale + floatOffsetY - (isHovered ? 1.5 : 0);

      const isDrifting = node.driftEnergy > 0.28 || node.coherence < 0.55;
      const isEmiliaLobe = climaxSyncEnabled && (node.clusterId ?? 0) === 0;
      const isAngelicaLobe = climaxSyncEnabled && (node.clusterId ?? 0) === 1;
      const nodeClimaxAmp = node.climaxPulse ?? 0;

      let fillColor = '#06B6D4';
      let strokeColor = '#67E8F9';
      let glowRgba = 'rgba(6, 182, 212, ';
      if (isDrifting) {
        fillColor = node.driftEnergy > 0.6 ? '#F43F5E' : '#F59E0B';
        strokeColor = node.driftEnergy > 0.6 ? '#FDA4AF' : '#FCD34D';
        glowRgba = node.driftEnergy > 0.6 ? 'rgba(244, 63, 94, ' : 'rgba(245, 158, 11, ';
      } else if (isEmiliaLobe) {
        fillColor = '#E879F9';
        strokeColor = '#F5D0FE';
        glowRgba = 'rgba(232, 121, 249, ';
      } else if (isAngelicaLobe) {
        fillColor = '#22D3EE';
        strokeColor = '#A5F3FC';
        glowRgba = 'rgba(34, 211, 238, ';
      } else if (stage === 'coherent' && metrics.invariantsVerified) {
        fillColor = '#10B981';
        strokeColor = '#6EE7B7';
        glowRgba = 'rgba(16, 185, 129, ';
      }

      // Soft pulsing radial bloom beneath non-selected nodes (Emilia/Angelica share synchronized 8 Hz Climax-pulse)
      const breath = isSelected
        ? carrierSinePulse
        : climaxSyncEnabled
          ? 0.22 + 0.78 * (0.62 * climaxSync8HzWave + 0.38 * nodeClimaxAmp)
          : 0.5 + 0.5 * Math.sin(timeSec * (isDrifting ? 3.8 : 2.3) + node.id * 0.91);
      const baseRadius =
        3.5 +
        node.driftEnergy * 1.4 +
        (climaxSyncEnabled ? (0.55 * carrierSinePulse + 0.45 * nodeClimaxAmp) * 0.95 : 0);
      const radius =
        baseRadius +
        (isHovered ? 1.35 : 0) +
        (isSelected ? 0.85 + carrierSinePulse * 0.75 : 0);

      if (isSelected) {
        selectedNodeCache = { node, px, py, radius };
      } else {
        const bloomRadius = radius * (2.5 + breath * 1.05) + (isHovered ? 5.5 : 0);
        const bloomGrad = ctx.createRadialGradient(px, py, radius * 0.3, px, py, bloomRadius);
        bloomGrad.addColorStop(
          0,
          `${glowRgba}${(isHovered ? 0.56 : 0.22 + breath * 0.22).toFixed(2)})`
        );
        bloomGrad.addColorStop(1, `${glowRgba}0)`);
        ctx.beginPath();
        ctx.arc(px, py, bloomRadius, 0, Math.PI * 2);
        ctx.fillStyle = bloomGrad;
        ctx.fill();
      }

      // Phase vector needle
      const needleLen = isHovered ? 12.5 : 10;
      const nx = px + Math.cos(node.theta) * needleLen;
      const ny = py + Math.sin(node.theta) * needleLen;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(nx, ny);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = isHovered ? 1.65 : 1.25;
      ctx.stroke();

      // Node core
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fillStyle = fillColor;
      ctx.fill();

      if (isHovered) {
        ctx.beginPath();
        ctx.arc(px, py, radius + 3.2, 0, Math.PI * 2);
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = 1.25;
        ctx.stroke();
      }

      // Η7834 active error-correction halo on nodes being corrected
      if (layers.showClusterOverlay && (node.correctionPulse ?? 0) > 0.22) {
        const pulseAlpha = Math.min(0.85, (node.correctionPulse ?? 0) * 0.85);
        ctx.beginPath();
        ctx.arc(px, py, radius + 3.5 + breath * 1.4, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(16, 185, 129, ${pulseAlpha.toFixed(2)})`;
        ctx.lineWidth = 1.4;
        ctx.stroke();
      }

      // Phase Vector Overlay: directional instantaneous phase drift arrow per node
      if (layers.showPhaseVectorOverlay) {
        const meanVecX = metrics.orderParameterR * Math.cos(metrics.meanPhasePsi);
        const meanVecY = metrics.orderParameterR * Math.sin(metrics.meanPhasePsi);
        const driftVecX = Math.cos(node.theta) - meanVecX;
        const driftVecY = Math.sin(node.theta) - meanVecY;
        const vectorDriftMag = Math.hypot(driftVecX, driftVecY);

        const signedDeltaTheta = Math.atan2(
          Math.sin(node.theta - metrics.meanPhasePsi),
          Math.cos(node.theta - metrics.meanPhasePsi)
        );
        const combinedDrift = Math.min(
          1,
          (Math.abs(signedDeltaTheta) / Math.PI) * (0.65 + 0.35 * metrics.divergencePhi) +
            node.driftEnergy * 0.4 +
            metrics.carrierLockError * 0.12
        );

        const arrowAngle =
          vectorDriftMag > 0.025
            ? Math.atan2(driftVecY, driftVecX)
            : node.theta;
        const arrowLen = 7 + combinedDrift * 22;

        const startX = px + Math.cos(arrowAngle) * (radius + 1.5);
        const startY = py + Math.sin(arrowAngle) * (radius + 1.5);
        const tipX = px + Math.cos(arrowAngle) * (radius + arrowLen);
        const tipY = py + Math.sin(arrowAngle) * (radius + arrowLen);

        let arrowColor = 'rgba(16, 185, 129, 0.8)';
        if (combinedDrift >= 0.5) {
          arrowColor = 'rgba(244, 63, 94, 0.95)';
        } else if (combinedDrift >= 0.2) {
          arrowColor = 'rgba(245, 158, 11, 0.9)';
        }

        ctx.strokeStyle = arrowColor;
        ctx.fillStyle = arrowColor;
        ctx.lineWidth = combinedDrift >= 0.35 ? 1.75 : 1.35;

        ctx.beginPath();
        ctx.moveTo(startX, startY);
        ctx.lineTo(tipX, tipY);
        ctx.stroke();

        const headLen = 4.5 + combinedDrift * 2;
        const headSpread = 0.48;
        ctx.beginPath();
        ctx.moveTo(tipX, tipY);
        ctx.lineTo(
          tipX - headLen * Math.cos(arrowAngle - headSpread),
          tipY - headLen * Math.sin(arrowAngle - headSpread)
        );
        ctx.lineTo(
          tipX - headLen * Math.cos(arrowAngle + headSpread),
          tipY - headLen * Math.sin(arrowAngle + headSpread)
        );
        ctx.closePath();
        ctx.fill();
      }
    }

    // Global Mean Phase Stability Vector when Phase Vector Overlay is active
    if (layers.showPhaseVectorOverlay) {
      const globalVecLen = metrics.orderParameterR * scale * 0.24;
      const gTipX = cx + Math.cos(metrics.meanPhasePsi) * globalVecLen;
      const gTipY = cy + Math.sin(metrics.meanPhasePsi) * globalVecLen;
      const stableColor =
        metrics.orderParameterR >= 0.85
          ? '#10B981'
          : metrics.orderParameterR >= 0.65
            ? '#F59E0B'
            : '#F43F5E';

      ctx.save();
      ctx.strokeStyle = stableColor;
      ctx.fillStyle = stableColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(gTipX, gTipY);
      ctx.stroke();

      if (globalVecLen > 8) {
        const gAngle = metrics.meanPhasePsi;
        ctx.beginPath();
        ctx.moveTo(gTipX, gTipY);
        ctx.lineTo(gTipX - 6 * Math.cos(gAngle - 0.45), gTipY - 6 * Math.sin(gAngle - 0.45));
        ctx.lineTo(gTipX - 6 * Math.cos(gAngle + 0.45), gTipY - 6 * Math.sin(gAngle + 0.45));
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Unified Selected Node Targeting Reticle & 8 Hz Carrier-Lock Sine Aura (single radial gradient pass)
    if (selectedNodeCache) {
      const { node: sel, px: spx, py: spy, radius: selR } = selectedNodeCache;
      const isSelEmilia = climaxSyncEnabled && (sel.clusterId ?? 0) === 0;
      const auraRgb = isSelEmilia ? '232, 121, 249' : '34, 211, 238';
      const quadRgb = isSelEmilia ? '245, 208, 254' : '165, 243, 252';
      const auraHex = isSelEmilia ? '#F0ABFC' : '#22D3EE';

      ctx.save();

      // Single unified high-frequency 8 Hz sine-modulated radial aura bloom (core -> corona -> edge)
      const outerAuraR = Math.max(selR * 3.1, 17.5) + carrierSinePulse * 13.5;
      const auraGrad = ctx.createRadialGradient(spx, spy, selR * 0.35, spx, spy, outerAuraR);
      auraGrad.addColorStop(0, `rgba(${auraRgb}, ${(0.44 + carrierSinePulse * 0.44).toFixed(2)})`);
      auraGrad.addColorStop(0.38, `rgba(${auraRgb}, ${(0.22 + carrierSinePulse * 0.26).toFixed(2)})`);
      auraGrad.addColorStop(0.72, `rgba(${quadRgb}, ${(0.08 + carrierCosPulse * 0.14).toFixed(2)})`);
      auraGrad.addColorStop(1, `rgba(${auraRgb}, 0)`);
      ctx.fillStyle = auraGrad;
      ctx.beginPath();
      ctx.arc(spx, spy, outerAuraR, 0, Math.PI * 2);
      ctx.fill();

      // Primary 8 Hz in-phase sine-pulsing harmonic ring
      ctx.strokeStyle = `rgba(${auraRgb}, ${(0.48 + carrierSinePulse * 0.5).toFixed(2)})`;
      ctx.lineWidth = 1.25 + carrierSinePulse * 1.15;
      ctx.beginPath();
      ctx.arc(spx, spy, 11.2 + carrierSinePulse * 4.8, 0, Math.PI * 2);
      ctx.stroke();

      // Quadrature 90° phase-shifted harmonic ripple ring (cos(2π f t))
      ctx.strokeStyle = `rgba(${quadRgb}, ${(0.18 + carrierCosPulse * 0.36).toFixed(2)})`;
      ctx.lineWidth = 0.9 + carrierCosPulse * 0.35;
      ctx.beginPath();
      ctx.arc(spx, spy, 15.2 + carrierCosPulse * 6.8, 0, Math.PI * 2);
      ctx.stroke();

      // Carrier phase-lock coherence arc rotating at instantaneous carrier phase
      const lockArcSpan = 0.55 + Math.max(0.15, sel.coherence) * 1.1;
      const lockArcStart = (carrierPhaseRad % (Math.PI * 2)) - lockArcSpan * 0.5;
      ctx.strokeStyle = auraHex;
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      ctx.arc(spx, spy, 13.5 + carrierSinePulse * 2.2, lockArcStart, lockArcStart + lockArcSpan);
      ctx.stroke();

      // Precision crosshair ticks
      ctx.strokeStyle = auraHex;
      ctx.lineWidth = 1.35;
      ctx.beginPath();
      ctx.moveTo(spx - 19, spy);
      ctx.lineTo(spx - 11.5, spy);
      ctx.moveTo(spx + 11.5, spy);
      ctx.lineTo(spx + 19, spy);
      ctx.moveTo(spx, spy - 19);
      ctx.lineTo(spx, spy - 11.5);
      ctx.moveTo(spx, spy + 11.5);
      ctx.lineTo(spx, spy + 19);
      ctx.stroke();

      ctx.fillStyle = auraHex;
      ctx.font = '600 10px "IBM Plex Mono", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`#${sel.id} · ${carrierFreqHz.toFixed(1)}Hz`, spx + 17, spy - 11);
      ctx.restore();
    }

    // Axis annotations
    ctx.fillStyle = '#64748B';
    ctx.font = '500 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('x: +1.0', cx + scale + 6, cy - 6);
    ctx.fillText('y: +1.0', cx + 6, cy - scale + 10);

    ctx.restore();
  }, [nodes, metrics, eta7834, stage, timeSec, carrierFreqHz, climaxSyncEnabled, layers, selectedNodeId, hoveredNodeId]);

  // D3-based Heatmap Layer overlay color-coding nodes by instantaneous phase drift intensity
  useEffect(() => {
    const svgEl = heatmapSvgRef.current;
    const container = containerRef.current;
    if (!svgEl || !container) return;

    const svg = d3.select(svgEl);
    if (!layers.showHeatmapLayer) {
      svg.selectAll('*').remove();
      lastHeatmapTickRef.current = 0;
      return;
    }

    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (lastHeatmapTickRef.current > 0 && nowMs - lastHeatmapTickRef.current < 100) {
      return;
    }
    lastHeatmapTickRef.current = nowMs;

    const width = container.clientWidth;
    const height = container.clientHeight;
    if (width === 0 || height === 0) return;

    svg.attr('viewBox', `0 0 ${width} ${height}`);

    const cx = width / 2;
    const cy = height / 2;
    const scale = Math.min(width, height) * 0.43;

    // Calibrated D3 sequential color scale for phase drift intensity [0, 1]
    const heatColorScale = d3.scaleSequential(d3.interpolateInferno).domain([0, 1]);

    // Ensure SVG defs & radial thermal gradients exist once (avoids expensive feGaussianBlur full-viewport rasterization)
    const heatBuckets = 6;
    let defs = svg.select<SVGDefsElement>('defs');
    if (defs.empty()) {
      defs = svg.append('defs');
      for (let b = 0; b < heatBuckets; b++) {
        const t = 0.16 + (b / (heatBuckets - 1)) * 0.84;
        const stopColor = heatColorScale(t);
        const grad = defs.append('radialGradient').attr('id', `phase-drift-heat-grad-${b}`);
        grad.append('stop').attr('offset', '0%').attr('stop-color', stopColor).attr('stop-opacity', '0.68');
        grad.append('stop').attr('offset', '48%').attr('stop-color', stopColor).attr('stop-opacity', '0.26');
        grad.append('stop').attr('offset', '100%').attr('stop-color', stopColor).attr('stop-opacity', '0');
      }
    }

    let thermalLayer = svg.select<SVGGElement>('g.heatmap-thermal-layer');
    if (thermalLayer.empty()) {
      thermalLayer = svg.append('g').attr('class', 'heatmap-thermal-layer');
    }

    let ringLayer = svg.select<SVGGElement>('g.heatmap-ring-layer');
    if (ringLayer.empty()) {
      ringLayer = svg.append('g').attr('class', 'heatmap-ring-layer');
    }

    const nodeHeatData = nodes.map((node) => {
      const signedDeltaTheta = Math.atan2(
        Math.sin(node.theta - metrics.meanPhasePsi),
        Math.cos(node.theta - metrics.meanPhasePsi)
      );
      const phaseAngleDrift = Math.abs(signedDeltaTheta) / Math.PI;
      const intensity = Math.max(
        0,
        Math.min(
          1,
          phaseAngleDrift * 0.55 + node.driftEnergy * 0.35 + (1 - node.coherence) * 0.25
        )
      );
      const bucket = Math.min(heatBuckets - 1, Math.floor(intensity * heatBuckets));
      return {
        id: node.id,
        px: cx + node.x * scale,
        py: cy + node.y * scale,
        intensity,
        bucket,
        color: heatColorScale(0.16 + intensity * 0.84),
      };
    });

    // Soft local phase-drift heat field kernels rendered via GPU-friendly radial gradients
    thermalLayer
      .selectAll<SVGCircleElement, (typeof nodeHeatData)[number]>('circle.heat-kernel')
      .data(nodeHeatData, (d) => d.id)
      .join('circle')
      .attr('class', 'heat-kernel')
      .attr('cx', (d) => d.px)
      .attr('cy', (d) => d.py)
      .attr('r', (d) => 22 + d.intensity * 32)
      .attr('fill', (d) => `url(#phase-drift-heat-grad-${d.bucket})`)
      .attr('fill-opacity', (d) => 0.35 + d.intensity * 0.65);

    // Crisp color-coded per-node stability rings
    ringLayer
      .selectAll<SVGCircleElement, (typeof nodeHeatData)[number]>('circle.heat-node-ring')
      .data(nodeHeatData, (d) => d.id)
      .join('circle')
      .attr('class', 'heat-node-ring')
      .attr('cx', (d) => d.px)
      .attr('cy', (d) => d.py)
      .attr('r', (d) => 5.5 + d.intensity * 4.5)
      .attr('fill', (d) => d.color)
      .attr('fill-opacity', (d) => 0.2 + d.intensity * 0.32)
      .attr('stroke', (d) => d.color)
      .attr('stroke-width', (d) => (d.intensity > 0.45 ? 1.8 : 1.15))
      .attr('stroke-opacity', (d) => 0.55 + d.intensity * 0.45);
  }, [nodes, metrics.meanPhasePsi, layers.showHeatmapLayer]);

  const heatmapStats = layers.showHeatmapLayer
    ? nodes.reduce(
        (acc, node) => {
          const dTheta = Math.abs(
            Math.atan2(
              Math.sin(node.theta - metrics.meanPhasePsi),
              Math.cos(node.theta - metrics.meanPhasePsi)
            )
          );
          const intensity = Math.min(
            1,
            (dTheta / Math.PI) * 0.55 + node.driftEnergy * 0.35 + (1 - node.coherence) * 0.25
          );
          return {
            sum: acc.sum + intensity,
            peak: Math.max(acc.peak, intensity),
            hotCount: acc.hotCount + (intensity >= 0.45 ? 1 : 0),
          };
        },
        { sum: 0, peak: 0, hotCount: 0 }
      )
    : null;

  return (
    <div className="flex flex-col h-full bg-[#111620] border border-[#1E2636] rounded-md overflow-hidden">
      {/* Stage Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 border-b border-[#1E2636] bg-[#0F141D]">
        <div className="flex flex-wrap items-center gap-2.5">
          <h2 className="text-sm font-semibold text-slate-100 tracking-tight whitespace-nowrap">
            Självorganiserande Fält
          </h2>

          {/* Interactive Click Mode Toggle: Perturb vs Node Inspector */}
          <div
            className="flex items-center gap-0.5 p-0.5 bg-[#0B0E14] border border-[#1E2636] rounded text-[11px] font-mono"
            role="group"
            aria-label="Klickläge i fältet"
          >
            <button
              type="button"
              aria-pressed={interactionMode === 'perturb'}
              onClick={() => setInteractionMode('perturb')}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded transition-colors cursor-pointer ${
                interactionMode === 'perturb'
                  ? 'bg-rose-500/18 text-rose-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Zap className="w-3 h-3" />
              <span>Störning</span>
            </button>
            <button
              type="button"
              aria-pressed={interactionMode === 'inspect'}
              onClick={() => setInteractionMode('inspect')}
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded transition-colors cursor-pointer ${
                interactionMode === 'inspect'
                  ? 'bg-cyan-500/18 text-cyan-200'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <MousePointerClick className="w-3 h-3" />
              <span>Inspektera nod</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Fältlager">
          <span className="inline-flex items-center gap-1 text-xs text-slate-500 mr-1">
            <Layers className="w-3.5 h-3.5" />
          </span>
          <button
            type="button"
            aria-pressed={layers.showClusterOverlay}
            onClick={() => onToggleLayer('showClusterOverlay')}
            className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              layers.showClusterOverlay
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : 'bg-[#0B0E14] text-slate-400 border-[#1E2636] hover:text-slate-200'
            }`}
          >
            Kluster Η7834 ({eta7834.targetClusterCount})
          </button>
          <button
            type="button"
            aria-pressed={layers.showHeatmapLayer}
            onClick={() => onToggleLayer('showHeatmapLayer')}
            className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              layers.showHeatmapLayer
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                : 'bg-[#0B0E14] text-slate-400 border-[#1E2636] hover:text-slate-200'
            }`}
          >
            Heatmap Layer
          </button>
          <button
            type="button"
            aria-pressed={layers.showPhaseVectorOverlay}
            onClick={() => onToggleLayer('showPhaseVectorOverlay')}
            className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              layers.showPhaseVectorOverlay
                ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                : 'bg-[#0B0E14] text-slate-400 border-[#1E2636] hover:text-slate-200'
            }`}
          >
            Phase Vector Overlay
          </button>
          <button
            type="button"
            aria-pressed={layers.showPhaseLinks}
            onClick={() => onToggleLayer('showPhaseLinks')}
            className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              layers.showPhaseLinks
                ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                : 'bg-[#0B0E14] text-slate-400 border-[#1E2636] hover:text-slate-200'
            }`}
          >
            Fasbindningar
          </button>
          <button
            type="button"
            aria-pressed={layers.showCarrierWave}
            onClick={() => onToggleLayer('showCarrierWave')}
            className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              layers.showCarrierWave
                ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                : 'bg-[#0B0E14] text-slate-400 border-[#1E2636] hover:text-slate-200'
            }`}
          >
            Bärvåg {carrierFreqHz.toFixed(1)} Hz
          </button>
          <button
            type="button"
            aria-pressed={layers.showVectorField}
            onClick={() => onToggleLayer('showVectorField')}
            className={`px-2.5 py-1 text-xs font-medium rounded border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              layers.showVectorField
                ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/40'
                : 'bg-[#0B0E14] text-slate-400 border-[#1E2636] hover:text-slate-200'
            }`}
          >
            Vektorfält
          </button>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div ref={containerRef} className="relative flex-1 min-h-[380px] lg:min-h-[460px]">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => {
            handlePointerUp();
            setProbe(null);
          }}
          className="w-full h-full block cursor-crosshair touch-none"
          aria-label="Interaktivt självorganiserande fält"
        />

        {/* D3 Phase-Drift Intensity Heatmap SVG Overlay */}
        <svg
          ref={heatmapSvgRef}
          className="pointer-events-none absolute inset-0 w-full h-full"
          aria-hidden="true"
        />

        {/* Soft CSS-Animated Pulsing & Floating Oscillator Node FX Overlay */}
        {viewportSize.width > 0 && viewportSize.height > 0 && (
          <svg
            viewBox={`0 0 ${viewportSize.width} ${viewportSize.height}`}
            className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <radialGradient id="osc-glow-emerald">
                <stop offset="0%" stopColor="#34D399" stopOpacity="0.48" />
                <stop offset="65%" stopColor="#10B981" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="osc-glow-cyan">
                <stop offset="0%" stopColor="#67E8F9" stopOpacity="0.48" />
                <stop offset="65%" stopColor="#06B6D4" stopOpacity="0.14" />
                <stop offset="100%" stopColor="#06B6D4" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="osc-glow-amber">
                <stop offset="0%" stopColor="#FCD34D" stopOpacity="0.54" />
                <stop offset="65%" stopColor="#F59E0B" stopOpacity="0.16" />
                <stop offset="100%" stopColor="#F59E0B" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="osc-glow-rose">
                <stop offset="0%" stopColor="#FDA4AF" stopOpacity="0.58" />
                <stop offset="65%" stopColor="#F43F5E" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#F43F5E" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="osc-glow-emilia">
                <stop offset="0%" stopColor="#F5D0FE" stopOpacity="0.62" />
                <stop offset="60%" stopColor="#E879F9" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#F43F5E" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="osc-glow-angelica">
                <stop offset="0%" stopColor="#A5F3FC" stopOpacity="0.6" />
                <stop offset="60%" stopColor="#22D3EE" stopOpacity="0.2" />
                <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
              </radialGradient>
              <radialGradient id="osc-glow-selected-carrier">
                <stop offset="0%" stopColor="#E0F2FE" stopOpacity="0.88" />
                <stop offset="45%" stopColor="#22D3EE" stopOpacity="0.42" />
                <stop offset="100%" stopColor="#06B6D4" stopOpacity="0" />
              </radialGradient>
            </defs>

            {(() => {
              const cx = viewportSize.width / 2;
              const cy = viewportSize.height / 2;
              const scale = Math.min(viewportSize.width, viewportSize.height) * 0.43;
              const effectiveCarrierHz = Math.max(1, carrierFreqHz);
              const carrierCssVar = {
                ['--carrier-freq-hz' as string]: String(effectiveCarrierHz),
              } as React.CSSProperties;

              const activeOverlayNodes = nodes.filter(
                (node) => node.id === selectedNodeId || node.id === hoveredNodeId
              );

              return activeOverlayNodes.map((node) => {
                const px = cx + node.x * scale;
                const py = cy + node.y * scale;
                const isDrifting = node.driftEnergy > 0.28 || node.coherence < 0.55;
                const isHovered = hoveredNodeId === node.id;
                const isSelected = selectedNodeId === node.id;
                const isEmiliaLobe = climaxSyncEnabled && (node.clusterId ?? 0) === 0;
                const isAngelicaLobe = climaxSyncEnabled && (node.clusterId ?? 0) === 1;

                let gradId = 'osc-glow-cyan';
                let strokeHex = '#67E8F9';
                let auraClass = 'osc-node-aura-sync';
                if (isDrifting) {
                  gradId = node.driftEnergy > 0.6 ? 'osc-glow-rose' : 'osc-glow-amber';
                  strokeHex = node.driftEnergy > 0.6 ? '#FDA4AF' : '#FCD34D';
                  auraClass = 'osc-node-aura-drift';
                } else if (isEmiliaLobe) {
                  gradId = 'osc-glow-emilia';
                  strokeHex = '#F5D0FE';
                  auraClass = 'osc-node-aura-emilia';
                } else if (isAngelicaLobe) {
                  gradId = 'osc-glow-angelica';
                  strokeHex = '#A5F3FC';
                  auraClass = 'osc-node-aura-angelica';
                } else if (stage === 'coherent' && metrics.invariantsVerified) {
                  gradId = 'osc-glow-emerald';
                  strokeHex = '#6EE7B7';
                  auraClass = 'osc-node-aura-coherent';
                }

                const usesCarrierSync =
                  isSelected || (!isDrifting && (isEmiliaLobe || isAngelicaLobe));
                const delaySec = usesCarrierSync ? 0 : -((node.id * 0.37) % 3.2);
                const baseAuraR =
                  8.5 +
                  node.driftEnergy * 3.5 +
                  (climaxSyncEnabled ? 2.1 : 0) +
                  (isHovered ? 4 : 0) +
                  (isSelected ? 6.5 : 0);

                return (
                  <g
                    key={node.id}
                    transform={`translate(${px.toFixed(1)}, ${py.toFixed(1)})`}
                  >
                    <g
                      className="osc-node-float"
                      style={{ animationDelay: `${(-((node.id * 0.37) % 3.2)).toFixed(2)}s` }}
                    >
                      <circle
                        cx={0}
                        cy={0}
                        r={baseAuraR}
                        fill={`url(#${isSelected && !isEmiliaLobe ? 'osc-glow-selected-carrier' : gradId})`}
                        className={isSelected ? 'osc-node-aura-carrier-lock' : auraClass}
                        data-hovered={isSelected && isHovered ? 'true' : undefined}
                        style={
                          usesCarrierSync
                            ? { ...carrierCssVar, animationDelay: '0s' }
                            : { animationDelay: `${delaySec.toFixed(3)}s` }
                        }
                      />

                    {isSelected && (
                      <>
                        <circle
                          cx={0}
                          cy={0}
                          r={14}
                          fill="none"
                          stroke={strokeHex}
                          strokeWidth={1.5}
                          className="osc-node-selected-sine-ring"
                          style={carrierCssVar}
                        />
                        <circle
                          cx={0}
                          cy={0}
                          r={18.5}
                          fill="none"
                          stroke={strokeHex}
                          strokeWidth={1}
                          strokeDasharray="3 3"
                          className="osc-node-selected-sine-ring"
                          style={{
                            ...carrierCssVar,
                            animationDelay: `${(-0.25 / effectiveCarrierHz).toFixed(4)}s`,
                          }}
                        />
                      </>
                    )}

                    {isHovered && !isSelected && (
                      <>
                        <circle
                          cx={0}
                          cy={0}
                          r={12}
                          fill="none"
                          stroke={strokeHex}
                          strokeWidth={1.3}
                          className="osc-node-hover-ring"
                        />
                        <circle
                          cx={0}
                          cy={0}
                          r={9}
                          fill="none"
                          stroke={strokeHex}
                          strokeOpacity={0.75}
                          strokeWidth={1}
                        />
                      </>
                    )}
                    </g>
                  </g>
                );
              });
            })()}
          </svg>
        )}

        {/* Top-Right D3 Heatmap Intensity Scale Legend */}
        {layers.showHeatmapLayer && heatmapStats && (
          <div className="pointer-events-none absolute top-3 right-3 bg-[#0B0E14]/90 border border-[#1E2636] rounded px-2.5 py-1.5 text-[11px] font-mono tabular-nums space-y-1">
            <div className="flex items-center justify-between gap-3 text-slate-300">
              <span className="text-slate-400">FASDRIFT HEATMAP</span>
              <span className="text-amber-300">
                Max {(heatmapStats.peak * 100).toFixed(0)}%
              </span>
            </div>
            <div
              className="h-1.5 w-36 rounded-sm"
              style={{
                background:
                  'linear-gradient(90deg, #280b53 0%, #65156e 25%, #9f2a63 50%, #d44842 75%, #f57d15 90%, #fcffa4 100%)',
              }}
            />
            <div className="flex items-center justify-between text-[10px] text-slate-400">
              <span>0% Stabil</span>
              <span>
                Snitt {((heatmapStats.sum / Math.max(1, nodes.length)) * 100).toFixed(0)}% ·{' '}
                {heatmapStats.hotCount} varma
              </span>
            </div>
          </div>
        )}

        {/* Corner Coordinate & Probe Readout */}
        <div className="pointer-events-none absolute top-3 left-3 bg-[#0B0E14]/90 border border-[#1E2636] rounded px-2.5 py-1.5 text-xs font-mono text-slate-300">
          <div className="flex items-center gap-2">
            <Crosshair className="w-3.5 h-3.5 text-cyan-400" />
            {probe ? (
              <span>
                x: {probe.normX >= 0 ? '+' : ''}
                {probe.normX.toFixed(2)} · y: {probe.normY >= 0 ? '+' : ''}
                {probe.normY.toFixed(2)}
                {probe.nearestId !== null && (
                  <>
                    {' '}
                    · Nod #{probe.nearestId} (θ={probe.nearestThetaDeg}°, sync{' '}
                    {(probe.nearestCoherence * 100).toFixed(0)}%
                    {layers.showPhaseVectorOverlay
                      ? `, Δθ=${probe.nearestPhaseDriftDeg >= 0 ? '+' : ''}${probe.nearestPhaseDriftDeg}°`
                      : ''}
                    )
                  </>
                )}
              </span>
            ) : (
              <span>Rymden [-1.00, +1.00] · {nodes.length} noder</span>
            )}
          </div>
        </div>

        {/* Bottom-Left Phase Vector Field Stability HUD (when Phase Vector Overlay is active) */}
        {layers.showPhaseVectorOverlay && (
          <div className="pointer-events-none absolute bottom-3 left-3 bg-[#0B0E14]/90 border border-[#1E2636] rounded px-3 py-2 text-xs font-mono tabular-nums space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-slate-400">FÄLTSTABILITET</span>
              <span
                className={
                  metrics.divergencePhi < 0.16 && metrics.invariantsVerified
                    ? 'text-emerald-400 font-semibold'
                    : metrics.divergencePhi < 0.36
                      ? 'text-amber-400 font-semibold'
                      : 'text-rose-400 font-semibold'
                }
              >
                {metrics.divergencePhi < 0.16 && metrics.invariantsVerified
                  ? '● Stabil'
                  : metrics.divergencePhi < 0.36
                    ? '▲ Fasdrift'
                    : '✖ Instabil'}
              </span>
            </div>
            <div className="text-slate-200">
              {((1 - metrics.divergencePhi) * 100).toFixed(1)}%
              <span className="text-slate-500 mx-1.5">·</span>
              <span className="text-slate-400">ΔΦ={metrics.divergencePhi.toFixed(3)}</span>
              <span className="text-slate-500 mx-1.5">·</span>
              <span className="text-slate-400">|Δk|={metrics.invariantResidualK.toFixed(3)}</span>
            </div>
          </div>
        )}

        {/* Interactive Node Inspector Card (when a node is selected) */}
        {selectedNode && (
          <div className="absolute top-14 left-3 z-10 w-60 bg-[#0B0E14]/95 border border-cyan-500/55 rounded-md p-2.5 text-[11px] font-mono tabular-nums space-y-2 shadow-[0_12px_28px_rgba(0,0,0,0.65)]">
            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#1E2636]">
              <span className="text-cyan-300 font-semibold">
                NOD #{selectedNode.id} · C{(selectedNode.clusterId ?? 0) + 1}
              </span>
              <button
                type="button"
                onClick={() => setSelectedNodeId(null)}
                aria-label="Stäng nodinspektör"
                className="text-slate-400 hover:text-slate-100 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px]">
              <div className="text-slate-400">Position</div>
              <div className="text-right text-slate-200">
                ({selectedNode.x.toFixed(2)}, {selectedNode.y.toFixed(2)})
              </div>
              <div className="text-slate-400">Fas θ / Δθ</div>
              <div className="text-right text-slate-200">
                {Math.round((selectedNode.theta * 180) / Math.PI)}° /{' '}
                {Math.round(
                  (Math.atan2(
                    Math.sin(selectedNode.theta - metrics.meanPhasePsi),
                    Math.cos(selectedNode.theta - metrics.meanPhasePsi)
                  ) *
                    180) /
                    Math.PI
                )}
                °
              </div>
              <div className="text-slate-400">Lokal sync</div>
              <div className="text-right text-emerald-400">
                {(selectedNode.coherence * 100).toFixed(1)}%
              </div>
              <div className="text-slate-400">Driftenergi</div>
              <div
                className={`text-right ${
                  selectedNode.driftEnergy > 0.35 ? 'text-amber-400' : 'text-slate-200'
                }`}
              >
                {selectedNode.driftEnergy.toFixed(2)}
              </div>
              <div className="text-slate-400">Η7834-puls</div>
              <div className="text-right text-cyan-300">
                {((selectedNode.correctionPulse ?? 0) * 100).toFixed(0)}%
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1.5 border-t border-[#1E2636]">
              {onLockNodePhase && (
                <button
                  type="button"
                  onClick={() => onLockNodePhase(selectedNode.id)}
                  className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/40 hover:bg-emerald-500/25 transition-colors cursor-pointer"
                >
                  <Lock className="w-3 h-3" />
                  <span>Faslås</span>
                </button>
              )}
              {onPerturbNode && (
                <button
                  type="button"
                  onClick={() => onPerturbNode(selectedNode.id)}
                  className="inline-flex items-center justify-center gap-1 px-2 py-1 rounded bg-rose-500/15 text-rose-300 border border-rose-500/40 hover:bg-rose-500/25 transition-colors cursor-pointer"
                >
                  <Zap className="w-3 h-3" />
                  <span>Stör nod</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Bottom-Right Live Order Parameter & Emilia-Angelica 8 Hz Sync Overlay */}
        <div className="pointer-events-none absolute bottom-3 right-3 bg-[#0B0E14]/90 border border-[#1E2636] rounded px-3 py-2 text-xs font-mono tabular-nums space-y-1">
          {climaxSyncEnabled && (
            <div className="text-[10px] text-fuchsia-300 flex items-center gap-1.5 pb-1 border-b border-[#1E2636]">
              <span>● EMILIA ↔ ANGELICA</span>
              <span className="text-cyan-300">{carrierFreqHz.toFixed(2)} Hz</span>
              <span className="text-slate-400">
                · T={(1000 / Math.max(0.1, carrierFreqHz)).toFixed(0)} ms SYNK
              </span>
            </div>
          )}
          <div className="text-slate-400">KOHERENS r(t)</div>
          <div className="text-lg font-semibold text-slate-100 mt-0.5">
            {metrics.orderParameterR.toFixed(3)}
            <span className="text-xs text-slate-400 ml-1.5">
              / {metrics.invariantsVerified ? 'Verifierad' : 'Synkroniserar'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
