import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as d3 from 'd3';
import { TelemetrySample } from '../../types/omega7834';

interface EntropyStreamChartProps {
  history: TelemetrySample[];
  currentEntropyNats: number;
  maxEntropyNats: number;
  carrierFreqHz: number;
  meanFreqHz: number;
}

interface StreamDatum {
  timeSec: number;
  entropyNats: number;
  entropyNorm: number;
  carrierHz: number;
  meanHz: number;
  waveEnvHz: number;
}

export const EntropyStreamChart: React.FC<EntropyStreamChartProps> = ({
  history,
  currentEntropyNats,
  maxEntropyNats,
  carrierFreqHz,
  meanFreqHz,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hovered, setHovered] = useState<StreamDatum | null>(null);

  const data: StreamDatum[] = useMemo(() => {
    return history.map((s) => {
      const entropyNorm = s.causalEntropyNorm ?? Math.min(1, s.divergence * 0.85);
      const entropyNats = s.causalEntropyNats ?? entropyNorm * maxEntropyNats;
      const cHz = s.carrierFreqHz ?? carrierFreqHz;
      const mHz = s.meanFreqHz ?? cHz;
      // Modulate carrier envelope around f0 using live carrierWave [0, 1]
      const waveEnvHz = cHz + (s.carrierWave - 0.5) * 0.9;
      return {
        timeSec: s.timeSec,
        entropyNats,
        entropyNorm,
        carrierHz: cHz,
        meanHz: mHz,
        waveEnvHz,
      };
    });
  }, [history, maxEntropyNats, carrierFreqHz]);

  useEffect(() => {
    const svgEl = svgRef.current;
    if (!svgEl) return;

    const width = 620;
    const height = 186;
    const margin = { top: 14, right: 44, bottom: 26, left: 42 };
    const innerW = width - margin.left - margin.right;
    const innerH = height - margin.top - margin.bottom;

    const svg = d3.select(svgEl);
    svg.selectAll('*').remove();

    const defs = svg.append('defs');
    const streamGrad = defs
      .append('linearGradient')
      .attr('id', 'd3-entropy-stream-grad')
      .attr('x1', '0%')
      .attr('y1', '0%')
      .attr('x2', '0%')
      .attr('y2', '100%');
    streamGrad.append('stop').attr('offset', '0%').attr('stop-color', '#F43F5E').attr('stop-opacity', 0.42);
    streamGrad.append('stop').attr('offset', '50%').attr('stop-color', '#F59E0B').attr('stop-opacity', 0.18);
    streamGrad.append('stop').attr('offset', '100%').attr('stop-color', '#06B6D4').attr('stop-opacity', 0.04);

    const g = svg
      .append('g')
      .attr('transform', `translate(${margin.left},${margin.top})`);

    const tMin = data.length > 0 ? data[0].timeSec : 0;
    const tMax = data.length > 1 ? data[data.length - 1].timeSec : tMin + 1;

    const xScale = d3.scaleLinear().domain([tMin, tMax]).range([0, innerW]);
    const yEntropy = d3.scaleLinear().domain([0, maxEntropyNats]).range([innerH, 0]);
    const yFreq = d3.scaleLinear().domain([3.5, 12.5]).range([innerH, 0]);

    // Horizontal grid lines
    const gridTicks = yEntropy.ticks(4);
    g.append('g')
      .selectAll('line')
      .data(gridTicks)
      .join('line')
      .attr('x1', 0)
      .attr('x2', innerW)
      .attr('y1', (d) => yEntropy(d))
      .attr('y2', (d) => yEntropy(d))
      .attr('stroke', '#1E2636')
      .attr('stroke-dasharray', '2 3');

    if (data.length >= 2) {
      // D3 Symmetric/Envelope Entropy Stream Area centered around S_causal flow
      const entropyArea = d3
        .area<StreamDatum>()
        .x((d) => xScale(d.timeSec))
        .y0(innerH)
        .y1((d) => yEntropy(d.entropyNats))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(data)
        .attr('fill', 'url(#d3-entropy-stream-grad)')
        .attr('d', entropyArea);

      // Carrier Wave Modulation Band around f0
      const carrierBand = d3
        .area<StreamDatum>()
        .x((d) => xScale(d.timeSec))
        .y0((d) => yFreq(d.carrierHz - 0.35))
        .y1((d) => yFreq(d.waveEnvHz))
        .curve(d3.curveCatmullRom.alpha(0.5));

      g.append('path')
        .datum(data)
        .attr('fill', 'rgba(6, 182, 212, 0.14)')
        .attr('d', carrierBand);

      // Causal Entropy Top Line
      const entropyLine = d3
        .line<StreamDatum>()
        .x((d) => xScale(d.timeSec))
        .y((d) => yEntropy(d.entropyNats))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(data)
        .attr('fill', 'none')
        .attr('stroke', '#F43F5E')
        .attr('stroke-width', 1.75)
        .attr('d', entropyLine);

      // Carrier Frequency Reference f0(t)
      const carrierLine = d3
        .line<StreamDatum>()
        .x((d) => xScale(d.timeSec))
        .y((d) => yFreq(d.carrierHz))
        .curve(d3.curveStepAfter);

      g.append('path')
        .datum(data)
        .attr('fill', 'none')
        .attr('stroke', '#06B6D4')
        .attr('stroke-width', 1.75)
        .attr('stroke-dasharray', '4 3')
        .attr('d', carrierLine);

      // Mean Field Frequency f̄(t)
      const meanFreqLine = d3
        .line<StreamDatum>()
        .x((d) => xScale(d.timeSec))
        .y((d) => yFreq(Math.max(3.5, Math.min(12.5, d.meanHz))))
        .curve(d3.curveMonotoneX);

      g.append('path')
        .datum(data)
        .attr('fill', 'none')
        .attr('stroke', '#10B981')
        .attr('stroke-width', 1.5)
        .attr('d', meanFreqLine);
    }

    // X Axis (time)
    const xAxis = d3
      .axisBottom(xScale)
      .ticks(5)
      .tickFormat((d) => `${Number(d).toFixed(1)}s`);

    g.append('g')
      .attr('transform', `translate(0,${innerH})`)
      .call(xAxis)
      .call((axisG) => {
        axisG.select('.domain').attr('stroke', '#1E2636');
        axisG.selectAll('line').attr('stroke', '#1E2636');
        axisG
          .selectAll('text')
          .attr('fill', '#64748B')
          .style('font-family', 'IBM Plex Mono, monospace')
          .style('font-size', '10px');
      });

    // Left Y Axis (Causal Entropy S_causal)
    const leftAxis = d3.axisLeft(yEntropy).ticks(4).tickFormat((d) => Number(d).toFixed(1));
    g.append('g')
      .call(leftAxis)
      .call((axisG) => {
        axisG.select('.domain').attr('stroke', '#1E2636');
        axisG.selectAll('line').attr('stroke', '#1E2636');
        axisG
          .selectAll('text')
          .attr('fill', '#FDA4AF')
          .style('font-family', 'IBM Plex Mono, monospace')
          .style('font-size', '10px');
      });

    // Right Y Axis (Frequency Hz)
    const rightAxis = d3
      .axisRight(yFreq)
      .tickValues([4, 6, 8, 10, 12])
      .tickFormat((d) => `${d}Hz`);

    g.append('g')
      .attr('transform', `translate(${innerW},0)`)
      .call(rightAxis)
      .call((axisG) => {
        axisG.select('.domain').attr('stroke', '#1E2636');
        axisG.selectAll('line').attr('stroke', '#1E2636');
        axisG
          .selectAll('text')
          .attr('fill', '#67E8F9')
          .style('font-family', 'IBM Plex Mono, monospace')
          .style('font-size', '10px');
      });

    // Interactive Crosshair Elements
    const focusLine = g
      .append('line')
      .attr('y1', 0)
      .attr('y2', innerH)
      .attr('stroke', '#94A3B8')
      .attr('stroke-width', 1)
      .attr('stroke-dasharray', '2 2')
      .style('display', 'none');

    const focusEntropyDot = g
      .append('circle')
      .attr('r', 3.5)
      .attr('fill', '#F43F5E')
      .attr('stroke', '#E2E8F0')
      .attr('stroke-width', 1)
      .style('display', 'none');

    const focusFreqDot = g
      .append('circle')
      .attr('r', 3.5)
      .attr('fill', '#10B981')
      .attr('stroke', '#E2E8F0')
      .attr('stroke-width', 1)
      .style('display', 'none');

    const bisectTime = d3.bisector<StreamDatum, number>((d) => d.timeSec).left;

    g.append('rect')
      .attr('width', innerW)
      .attr('height', innerH)
      .attr('fill', 'transparent')
      .style('cursor', 'crosshair')
      .on('mousemove', (event) => {
        if (data.length < 2) return;
        const [mx] = d3.pointer(event);
        const t0 = xScale.invert(mx);
        const idx = bisectTime(data, t0, 1);
        const d0 = data[idx - 1];
        const d1 = data[idx];
        const nearest = !d1 ? d0 : t0 - d0.timeSec > d1.timeSec - t0 ? d1 : d0;
        if (!nearest) return;

        const px = xScale(nearest.timeSec);
        focusLine.attr('x1', px).attr('x2', px).style('display', null);
        focusEntropyDot
          .attr('cx', px)
          .attr('cy', yEntropy(nearest.entropyNats))
          .style('display', null);
        focusFreqDot
          .attr('cx', px)
          .attr('cy', yFreq(Math.max(3.5, Math.min(12.5, nearest.meanHz))))
          .style('display', null);
        setHovered(nearest);
      })
      .on('mouseleave', () => {
        focusLine.style('display', 'none');
        focusEntropyDot.style('display', 'none');
        focusFreqDot.style('display', 'none');
        setHovered(null);
      });
  }, [data, maxEntropyNats]);

  const activePoint = hovered ?? data[data.length - 1];

  return (
    <div className="bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">
            Entropy Stream (D3 · Kausal Entropi vs. Bärvåg)
          </h3>
          <p className="text-xs font-mono text-slate-400">
            S_causal(t) = −k_B ∑ p_i ln p_i jämfört med f₀ = {carrierFreqHz.toFixed(2)} Hz &amp; medelfrekvens f̄
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono">
          <span className="text-rose-300">
            S={(activePoint?.entropyNats ?? currentEntropyNats).toFixed(3)} k_B
          </span>
          <span className="text-cyan-300">
            f₀={(activePoint?.carrierHz ?? carrierFreqHz).toFixed(2)} Hz
          </span>
          <span className="text-emerald-300">
            f̄={(activePoint?.meanHz ?? meanFreqHz).toFixed(2)} Hz
          </span>
          {hovered && (
            <span className="text-slate-400">t={hovered.timeSec.toFixed(1)}s</span>
          )}
        </div>
      </div>

      <div className="w-full overflow-hidden">
        <svg
          ref={svgRef}
          viewBox="0 0 620 186"
          className="w-full h-auto block select-none"
          aria-label="D3 Entropy Stream graf"
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[#1E2636] text-[11px] font-mono text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-2 bg-rose-500/40 border border-rose-400 inline-block" /> Kausal entropi S_causal
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-cyan-400 inline-block" /> Bärvåg f₀ (Hz)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-0.5 bg-emerald-400 inline-block" /> Fältets medelfrekvens f̄ (Hz)
        </span>
      </div>
    </div>
  );
};
