import React from 'react';
import { ExternalLink, GitBranch, Smartphone } from 'lucide-react';
import { OdinKernelState } from '../../engine/modules/odinOsKernelModule';
import { DerivedPhysicsState } from '../../engine/physicsDerivations';
import { SystemTask } from '../../engine/taskScheduler';
import {
  AppTabId,
  Eta7834FeedbackState,
  InvariantMetrics,
  OdinAppId,
} from '../../types/omega7834';
import { AngelicaOmega8200Pack } from './AngelicaOmega8200Pack';
import { CoreArchitectureOsPanel } from './CoreArchitectureOsPanel';
import { InsideOut36912Panel } from './InsideOut36912Panel';

export interface MobileNodeRoomProps {
  kernel: OdinKernelState;
  metrics: InvariantMetrics;
  physics: DerivedPhysicsState;
  eta7834: Eta7834FeedbackState;
  tasks: SystemTask[];
  enabledSkillCount: number;
  totalSkillCount: number;
  enabledSwarmCount: number;
  totalSwarmCount: number;
  onOpenOdinApp: (appId: OdinAppId) => void;
  onNavigateTab: (tab: AppTabId) => void;
  onTriggerDrift: () => void;
  onTriggerHeal: () => void;
  onForceReprioritize: () => void;
}

export const MobileNodeRoom: React.FC<MobileNodeRoomProps> = ({
  kernel,
  metrics,
  physics,
  eta7834,
  tasks,
  enabledSkillCount,
  totalSkillCount,
  enabledSwarmCount,
  totalSwarmCount,
  onOpenOdinApp,
  onNavigateTab,
  onTriggerDrift,
  onTriggerHeal,
  onForceReprioritize,
}) => {
  return (
    <div className="space-y-4">
      {/* Room Header Strip */}
      <section
        aria-label="OdenOS Mobilnod-rum"
        className="rounded-lg border border-cyan-500/35 bg-gradient-to-r from-[#101826] via-[#111620] to-[#17130E] px-4 py-3 flex flex-wrap items-center justify-between gap-3"
      >
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-cyan-300">
            <Smartphone className="w-4 h-4 shrink-0" />
            <span>OdenOS Mobilnod · Samsung S20 (10.10.10.10:8080)</span>
          </div>
          <p className="text-xs text-slate-300 mt-1">
            Dedikerat nodrum i huvudpanelen: 3→6→9→12 självbygge inifrån och ut till vänster, Core Architecture &amp; OS-telemetri till höger.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigateTab('odinos')}
            className="mobile-touch-target inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#111620] border border-[#263247] hover:border-cyan-400/60 text-xs font-mono text-slate-200 cursor-pointer"
          >
            <GitBranch className="w-3.5 h-3.5 text-amber-300" />
            <span>Öppna OdinOS Skrivbord</span>
          </button>
          <a
            href="http://10.10.10.10:8178/"
            target="_blank"
            rel="noopener noreferrer"
            className="mobile-touch-target inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-cyan-500/15 border border-cyan-500/45 hover:bg-cyan-500/25 text-xs font-mono text-cyan-200"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>S20 Native (:8178)</span>
          </a>
        </div>
      </section>

      <AngelicaOmega8200Pack />

      {/* Dual-Pane Workspace: Inside-Out 3-6-9-12 Self-Builder + Core Architecture & OS */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        <div className="xl:col-span-6">
          <InsideOut36912Panel
            kernel={kernel}
            metrics={metrics}
            physics={physics}
            eta7834={eta7834}
            onOpenApp={onOpenOdinApp}
            onTriggerDrift={onTriggerDrift}
            onTriggerHeal={onTriggerHeal}
            onForceReprioritize={onForceReprioritize}
          />
        </div>

        <div className="xl:col-span-6">
          <CoreArchitectureOsPanel
            kernel={kernel}
            metrics={metrics}
            physics={physics}
            eta7834={eta7834}
            tasks={tasks}
            enabledSkillCount={enabledSkillCount}
            totalSkillCount={totalSkillCount}
            enabledSwarmCount={enabledSwarmCount}
            totalSwarmCount={totalSwarmCount}
            onOpenApp={onOpenOdinApp}
            onTriggerDrift={onTriggerDrift}
            onTriggerHeal={onTriggerHeal}
            onForceReprioritize={onForceReprioritize}
          />
        </div>
      </section>
    </div>
  );
};
