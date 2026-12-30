import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Plus, RefreshCw } from 'lucide-react';
import { ReprioritizationEvent, SystemTask, TaskCategory } from '../engine/taskScheduler';
import { PipelineStageId } from '../types/omega7834';

interface TaskPriorityModuleProps {
  tasks: SystemTask[];
  events: ReprioritizationEvent[];
  stage: PipelineStageId;
  onAddTask: (title: string, category: TaskCategory, baseUrgency: number) => void;
  onForceReprioritize: () => void;
  onResetTasks: () => void;
}

export const TaskPriorityModule: React.FC<TaskPriorityModuleProps> = ({
  tasks,
  events,
  stage,
  onAddTask,
  onForceReprioritize,
  onResetTasks,
}) => {
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<TaskCategory>('Faskontroll');
  const [newUrgency, setNewUrgency] = useState(0.7);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTitle.trim();
    if (!trimmed) return;
    onAddTask(trimmed, newCategory, newUrgency);
    setNewTitle('');
  };

  return (
    <section
      id="uppgiftsko"
      className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
    >
      {/* Left 8 cols: Dynamic Priority Queue Table */}
      <div className="lg:col-span-8 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-100 tracking-tight">
              Ω7834 Automatisk Uppgiftsomprioritering
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Analyserar ΔΦ, |χ|, enstrofi ℰ och aktivt steg ({stage}) för att ranka väntande systemuppgifter
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onForceReprioritize}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-cyan-500/15 text-cyan-300 border border-cyan-500/40 rounded hover:bg-cyan-500/25 transition-colors whitespace-nowrap cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Omvärdera kö</span>
            </button>
            <button
              type="button"
              onClick={onResetTasks}
              className="px-3 py-1.5 text-xs font-medium text-slate-300 bg-[#0B0E14] border border-[#1E2636] rounded hover:border-slate-600 transition-colors whitespace-nowrap cursor-pointer"
            >
              Nollställ kö
            </button>
          </div>
        </div>

        {/* Formula strip */}
        <div className="mb-3 px-3 py-2 bg-[#0B0E14] border border-[#1E2636] rounded text-[11px] font-mono text-slate-300 overflow-x-auto whitespace-nowrap">
          Prioriteringsalgoritm: P_j(t) = 0.22·U_j + 0.28·ΔΦ·s_Φ + 0.22·|χ|·s_χ + 0.16·ℰ·s_ℰ + 0.12·I(steg)
        </div>

        {/* Ranked Queue Table */}
        <div className="overflow-x-auto border border-[#1E2636] rounded bg-[#0B0E14] flex-1">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="bg-[#0F141D] text-slate-400 border-b border-[#1E2636] font-mono text-[11px]">
              <tr>
                <th className="py-2 px-3 font-medium">Rang</th>
                <th className="py-2 px-3 font-medium">Uppgift</th>
                <th className="py-2 px-3 font-medium">Kategori</th>
                <th className="py-2 px-3 font-medium">Drivande orsak</th>
                <th className="py-2 px-3 font-medium text-right">Poäng P(t)</th>
                <th className="py-2 px-3 font-medium w-28">Förlopp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2636]">
              {tasks.map((task) => {
                const isActive = task.status === 'Aktiv';
                const isDone = task.status === 'Slutförd';

                return (
                  <tr
                    key={task.id}
                    className={
                      isActive
                        ? 'bg-cyan-500/8 text-slate-100'
                        : isDone
                          ? 'text-slate-500'
                          : 'text-slate-300'
                    }
                  >
                    <td className="py-2 px-3 font-mono whitespace-nowrap">
                      <span className="font-semibold text-slate-200">#{task.currentRank}</span>
                      {task.rankDelta > 0 && (
                        <span className="inline-flex items-center text-[11px] text-emerald-400 ml-1.5">
                          <ArrowUp className="w-3 h-3" />
                          {task.rankDelta}
                        </span>
                      )}
                      {task.rankDelta < 0 && (
                        <span className="inline-flex items-center text-[11px] text-amber-400 ml-1.5">
                          <ArrowDown className="w-3 h-3" />
                          {Math.abs(task.rankDelta)}
                        </span>
                      )}
                    </td>

                    <td className="py-2 px-3 font-medium">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[11px] text-slate-500">{task.id}</span>
                        <span>{task.title}</span>
                      </div>
                    </td>

                    <td className="py-2 px-3 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                      {task.category}
                    </td>

                    <td className="py-2 px-3 font-mono text-[11px] text-slate-300 whitespace-nowrap">
                      {task.rationale}
                    </td>

                    <td className="py-2 px-3 font-mono text-right font-semibold whitespace-nowrap">
                      {isDone ? '—' : task.priorityScore.toFixed(1)}
                    </td>

                    <td className="py-2 px-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-[#1E2636] rounded overflow-hidden">
                          <div
                            className={`h-full transition-all duration-150 ${
                              isDone
                                ? 'bg-emerald-500'
                                : isActive
                                  ? 'bg-cyan-400'
                                  : 'bg-slate-600'
                            }`}
                            style={{ width: `${Math.round(task.progress)}%` }}
                          />
                        </div>
                        <span className="font-mono text-[11px] text-slate-400 w-8 text-right">
                          {Math.round(task.progress)}%
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right 4 cols: Add Pending Task & Reprioritization Log */}
      <div className="lg:col-span-4 bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between gap-4">
        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Lägg till systemuppgift</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Ny uppgift viktas direkt mot aktuell Ω7834-telemetri
            </p>
          </div>

          <div>
            <label htmlFor="task-title" className="block text-xs text-slate-400 mb-1">
              Uppgiftsbeskrivning
            </label>
            <input
              id="task-title"
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="T.ex. Stabilisera 72° Beltrami-nod"
              className="w-full px-3 py-2 text-xs bg-[#0B0E14] border border-[#1E2636] rounded text-slate-100 placeholder:text-slate-600 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label htmlFor="task-category" className="block text-xs text-slate-400 mb-1">
                Kategori
              </label>
              <select
                id="task-category"
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value as TaskCategory)}
                className="w-full px-2.5 py-2 text-xs bg-[#0B0E14] border border-[#1E2636] rounded text-slate-100 focus:outline-none focus:border-cyan-500"
              >
                <option value="Faskontroll">Faskontroll</option>
                <option value="Invarians">Invarians</option>
                <option value="Entropireduktion">Entropireduktion</option>
                <option value="TF1766-revision">TF1766-revision</option>
              </select>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-400 mb-1">
                <label htmlFor="task-urgency">Grundprioritet</label>
                <span className="font-mono text-cyan-300">{Math.round(newUrgency * 100)}%</span>
              </div>
              <input
                id="task-urgency"
                type="range"
                min="0.2"
                max="0.95"
                step="0.05"
                value={newUrgency}
                onChange={(e) => setNewUrgency(parseFloat(e.target.value))}
                className="w-full lab-slider mt-2"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!newTitle.trim()}
            className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium bg-cyan-500 text-slate-950 rounded hover:bg-cyan-400 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Lägg till i självorganiserande kö</span>
          </button>
        </form>

        {/* Live Reprioritization Log */}
        <div className="flex-1 flex flex-col pt-3 border-t border-[#1E2636]">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-slate-200">Omprioriteringslogg</h3>
            <span className="text-[11px] font-mono text-slate-400">{events.length} skiften</span>
          </div>

          <div className="flex-1 max-h-[165px] overflow-y-auto border border-[#1E2636] rounded bg-[#0B0E14] divide-y divide-[#1E2636]">
            {events.length === 0 ? (
              <div className="p-3 text-xs text-slate-500 text-center">
                Kön stabil. Injicera störning för att trigga automatisk omprioritering.
              </div>
            ) : (
              events.map((ev) => (
                <div key={ev.id} className="p-2 text-[11px] font-mono space-y-0.5">
                  <div className="flex items-center justify-between text-slate-400">
                    <span>{ev.timestamp}</span>
                    <span className="text-cyan-300">P={ev.score.toFixed(1)}</span>
                  </div>
                  <div className="text-slate-200 font-sans font-medium truncate">
                    #1: {ev.topTaskTitle}
                  </div>
                  <div className="text-slate-400 truncate">{ev.reason}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
