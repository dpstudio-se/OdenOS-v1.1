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
  const [probe, setProbe] = useState<ProbeInfo | null>(null);
  const [interactionMode, setInteractionMode] = useState<'perturb' | 'inspect'>('perturb');
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);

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
      const ringCount = 4;
      for (let rIdx = 0; rIdx < ringCount; rIdx++) {
        const frac = ((rIdx / ringCount) + wavePhase) % 1;
        const radius = frac * scale * 0.96;
        const alpha = (1 - frac) * (stage === 'lock_carrier' ? 0.45 : 0.18);
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.strokeStyle =
          stage === 'lock_carrier'
            ? `rgba(6, 182, 212, ${alpha})`
            : `rgba(56, 189, 248, ${alpha})`;
        ctx.lineWidth = stage === 'lock_carrier' ? 1.5 : 1;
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
        ctx.setLineDash([4, 4]);
        ctx.lineWidth = 1.25;
        for (let a = 0; a < clusters.length; a++) {
          for (let b = a + 1; b < clusters.length; b++) {
            const ca = clusters[a];
            const cb = clusters[b];
            const phaseLink = (Math.cos(ca.meanPhase - cb.meanPhase) + 1) * 0.5;
            ctx.strokeStyle = `rgba(16, 185, 129, ${(0.22 + phaseLink * 0.35).toFixed(2)})`;
            ctx.beginPath();
            ctx.moveTo(cx + ca.cx * scale, cy + ca.cy * scale);
            ctx.lineTo(cx + cb.cx * scale, cy + cb.cy * scale);
            ctx.stroke();
          }
        }
        ctx.setLineDash([]);
        ctx.restore();
      }

      // Per-cluster containment hull & centroid marker
      for (let cIdx = 0; cIdx < clusters.length; cIdx++) {
        const cl = clusters[cIdx];
        if (cl.nodeCount === 0) continue;
        const ccx = cx + cl.cx * scale;
        const ccy = cy + cl.cy * scale;
        const cRad = Math.max(24, cl.radius * scale);

        ctx.save();
        ctx.beginPath();
        ctx.arc(ccx, ccy, cRad, 0, Math.PI * 2);
        ctx.fillStyle = `${cl.color}14`;
        ctx.fill();
        ctx.strokeStyle = `${cl.color}88`;
        ctx.lineWidth = 1.25;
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

    // Oscillator Nodes
    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const px = cx + node.x * scale;
      const py = cy + node.y * scale;

      const isDrifting = node.driftEnergy > 0.28 || node.coherence < 0.55;
      let fillColor = '#06B6D4';
      let strokeColor = '#67E8F9';
      if (stage === 'coherent' && metrics.invariantsVerified && !isDrifting) {
        fillColor = '#10B981';
        strokeColor = '#6EE7B7';
      } else if (isDrifting) {
        fillColor = node.driftEnergy > 0.6 ? '#F43F5E' : '#F59E0B';
        strokeColor = node.driftEnergy > 0.6 ? '#FDA4AF' : '#FCD34D';
      }

      // Phase vector needle
      const needleLen = 10;
      const nx = px + Math.cos(node.theta) * needleLen;
      const ny = py + Math.sin(node.theta) * needleLen;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(nx, ny);
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = 1.25;
      ctx.stroke();

      // Node core
      const radius = 3.5 + node.driftEnergy * 1.4;
      ctx.beginPath();
      ctx.arc(px, py, radius, 0, Math.PI * 2);
      ctx.fillStyle = fillColor;
      ctx.fill();

      // Η7834 active error-correction halo on nodes being corrected
      if (layers.showClusterOverlay && (node.correctionPulse ?? 0) > 0.22) {
        const pulseAlpha = Math.min(0.85, (node.correctionPulse ?? 0) * 0.85);
        ctx.beginPath();
        ctx.arc(px, py, radius + 3.5, 0, Math.PI * 2);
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

    // Selected Node Targeting Reticle (Interactive Node Inspector)
    if (selectedNodeId !== null) {
      const sel = nodes.find((n) => n.id === selectedNodeId);
      if (sel) {
        const spx = cx + sel.x * scale;
        const spy = cy + sel.y * scale;
        ctx.save();
        ctx.strokeStyle = '#22D3EE';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(spx, spy, 13, 0, Math.PI * 2);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(spx - 18, spy);
        ctx.lineTo(spx - 10, spy);
        ctx.moveTo(spx + 10, spy);
        ctx.lineTo(spx + 18, spy);
        ctx.moveTo(spx, spy - 18);
        ctx.lineTo(spx, spy - 10);
        ctx.moveTo(spx, spy + 10);
        ctx.lineTo(spx, spy + 18);
        ctx.stroke();

        ctx.fillStyle = '#22D3EE';
        ctx.font = '600 10px "IBM Plex Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`#${sel.id}`, spx + 16, spy - 10);
        ctx.restore();
      }
    }

    // Axis annotations
    ctx.fillStyle = '#64748B';
    ctx.font = '500 10px "IBM Plex Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillText('x: +1.0', cx + scale + 6, cy - 6);
    ctx.fillText('y: +1.0', cx + 6, cy - scale + 10);

    ctx.restore();
  }, [nodes, metrics, eta7834, stage, timeSec, carrierFreqHz, layers, selectedNodeId]);

  // D3-based Heatmap Layer overlay color-coding nodes by instantaneous phase drift intensity
  useEffect(() => {
    const svgEl = heatmapSvgRef.current;
    const container = containerRef.current;
    if (!svgEl || !container) return;

    const svg = d3.select(svgEl);
    if (!layers.showHeatmapLayer) {
      svg.selectAll('*').remove();
      return;
    }

    const width = container.clientWidth;
    const height = container.clientHeight;
    if (width === 0 || height === 0) return;

    svg.attr('viewBox', `0 0 ${width} ${height}`);

    const cx = width / 2;
    const cy = height / 2;
    const scale = Math.min(width, height) * 0.43;

    // Calibrated D3 sequential color scale for phase drift intensity [0, 1]
    const heatColorScale = d3.scaleSequential(d3.interpolateInferno).domain([0, 1]);

    // Ensure SVG defs & thermal blur filter exist once
    let defs = svg.select<SVGDefsElement>('defs');
    if (defs.empty()) {
      defs = svg.append('defs');
      const filter = defs
        .append('filter')
        .attr('id', 'phase-drift-heat-blur')
        .attr('x', '-40%')
        .attr('y', '-40%')
        .attr('width', '180%')
        .attr('height', '180%');
      filter.append('feGaussianBlur').attr('stdDeviation', '14');
    }

    let thermalLayer = svg.select<SVGGElement>('g.heatmap-thermal-layer');
    if (thermalLayer.empty()) {
      thermalLayer = svg
        .append('g')
        .attr('class', 'heatmap-thermal-layer')
        .attr('filter', 'url(#phase-drift-heat-blur)');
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
      return {
        id: node.id,
        px: cx + node.x * scale,
        py: cy + node.y * scale,
        intensity,
        color: heatColorScale(0.16 + intensity * 0.84),
      };
    });

    // Soft local phase-drift heat field kernels
    thermalLayer
      .selectAll<SVGCircleElement, (typeof nodeHeatData)[number]>('circle.heat-kernel')
      .data(nodeHeatData, (d) => d.id)
      .join('circle')
      .attr('class', 'heat-kernel')
      .attr('cx', (d) => d.px)
      .attr('cy', (d) => d.py)
      .attr('r', (d) => 16 + d.intensity * 26)
      .attr('fill', (d) => d.color)
      .attr('fill-opacity', (d) => 0.14 + d.intensity * 0.38);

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

        {/* Bottom-Right Live Order Parameter Overlay */}
        <div className="pointer-events-none absolute bottom-3 right-3 bg-[#0B0E14]/90 border border-[#1E2636] rounded px-3 py-2 text-xs font-mono tabular-nums">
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
