import React, { useState } from 'react';
import { Cpu, Network, Play, Zap } from 'lucide-react';
import {
  OdinSkill,
  SWARM_TOPOLOGIES,
  SwarmAgent,
  SwarmTopology,
} from '../../engine/modules/odinOsSkillsSwarmModule';

interface OdinOsSkillsSwarmPanelProps {
  skills: OdinSkill[];
  onToggleSkill: (skillId: string) => void;
  onRunSkill: (skill: OdinSkill) => void;
  swarmAgents: SwarmAgent[];
  swarmTopology: SwarmTopology;
  onToggleSwarmAgent: (agentId: string) => void;
  onChangeSwarmTopology: (topology: SwarmTopology) => void;
  onRunSwarmSync: () => void;
}

type SkillCategoryFilter = 'Alla' | OdinSkill['category'];

export const OdinOsSkillsSwarmPanel: React.FC<OdinOsSkillsSwarmPanelProps> = ({
  skills,
  onToggleSkill,
  onRunSkill,
  swarmAgents,
  swarmTopology,
  onToggleSwarmAgent,
  onChangeSwarmTopology,
  onRunSwarmSync,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<SkillCategoryFilter>('Alla');

  const categories: SkillCategoryFilter[] = [
    'Alla',
    'Kavitetskontroll',
    'Fysik & Krypto',
    'Styrning & Kö',
  ];

  const visibleSkills =
    categoryFilter === 'Alla'
      ? skills
      : skills.filter((s) => s.category === categoryFilter);

  const enabledSkillsCount = skills.filter((s) => s.enabled).length;
  const enabledSwarmCount = swarmAgents.filter((a) => a.enabled).length;
  const activeTopologySpec =
    SWARM_TOPOLOGIES.find((t) => t.id === swarmTopology) ?? SWARM_TOPOLOGIES[0];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
      {/* Left 6 cols: OdinOS Skills Menu */}
      <div className="lg:col-span-6 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between gap-3">
        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan-400" />
              <div>
                <h3 className="text-sm font-semibold text-slate-100 tracking-tight">
                  OdinOS Skills-meny
                </h3>
                <p className="text-xs font-mono text-slate-400">
                  {enabledSkillsCount}/{skills.length} aktiva färdigheter i Agent &amp; CLI Mode
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-1 p-0.5 bg-[#0B0E14] border border-[#1E2636] rounded text-[11px] font-mono">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`px-2 py-0.5 rounded transition-colors whitespace-nowrap cursor-pointer ${
                    categoryFilter === cat
                      ? 'bg-[#1B2434] text-cyan-300'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {visibleSkills.map((skill) => (
              <div
                key={skill.id}
                className={`p-3 rounded border bg-[#0B0E14] flex flex-col justify-between gap-2 ${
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
                    onClick={() => onRunSkill(skill)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-mono bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 rounded hover:bg-cyan-500/25 transition-colors cursor-pointer"
                  >
                    <Play className="w-3 h-3" />
                    <span>Kör skill</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right 6 cols: OdinOS Swarm Menu */}
      <div className="lg:col-span-6 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between gap-3">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Network className="w-4 h-4 text-cyan-400" />
              <div>
                <h3 className="text-sm font-semibold text-slate-100 tracking-tight">
                  OdinOS Swarm-meny
                </h3>
                <p className="text-xs font-mono text-slate-400">
                  {enabledSwarmCount}/{swarmAgents.length} agenter aktiva · {activeTopologySpec.label}
                </p>
              </div>
            </div>

            <button
              type="button"
              disabled={enabledSwarmCount === 0}
              onClick={onRunSwarmSync}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-cyan-500 text-slate-950 rounded hover:bg-cyan-400 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Cpu className="w-3.5 h-3.5" />
              <span>Kör Swarm-synk</span>
            </button>
          </div>

          {/* Topology Selector */}
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0B0E14] border border-[#1E2636] rounded text-[11px] font-mono">
              {SWARM_TOPOLOGIES.map((topo) => (
                <button
                  key={topo.id}
                  type="button"
                  onClick={() => onChangeSwarmTopology(topo.id)}
                  className={`px-2.5 py-1 rounded transition-colors whitespace-nowrap cursor-pointer ${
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

          {/* Agent Roster */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                  className={`text-left p-3 rounded border transition-colors flex flex-col justify-between gap-1.5 cursor-pointer ${
                    agent.enabled
                      ? 'bg-[#0B0E14] border-cyan-500/35 hover:border-cyan-400/60'
                      : 'bg-[#0B0E14]/60 border-[#1E2636] opacity-65 hover:opacity-90'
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
      </div>
    </div>
  );
};
