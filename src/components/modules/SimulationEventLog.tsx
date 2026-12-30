import React, { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { SimulationEvent, SimulationEventType } from '../../types/omega7834';

interface SimulationEventLogProps {
  events: SimulationEvent[];
  onClearEvents: () => void;
}

type EventFilter = 'all' | SimulationEventType;

export const SimulationEventLog: React.FC<SimulationEventLogProps> = ({
  events,
  onClearEvents,
}) => {
  const [filter, setFilter] = useState<EventFilter>('all');

  const filtered =
    filter === 'all' ? events : events.filter((ev) => ev.type === filter);

  const filterTabs: Array<{ id: EventFilter; label: string }> = [
    { id: 'all', label: 'Alla' },
    { id: 'phase_transition', label: 'Fas' },
    { id: 'topology_recluster', label: 'Kluster' },
    { id: 'drift_occurrence', label: 'Drift' },
    { id: 'entropy_spike', label: 'Entropi' },
    { id: 'recovery_complete', label: 'Läkning' },
  ];

  const getSeverityPresentation = (severity: SimulationEvent['severity']) => {
    switch (severity) {
      case 'critical':
        return { glyph: '✖', textClass: 'text-rose-400', label: 'KRITISK' };
      case 'warning':
        return { glyph: '▲', textClass: 'text-amber-400', label: 'DRIFT' };
      case 'resolved':
        return { glyph: '●', textClass: 'text-emerald-400', label: 'KOHERENT' };
      default:
        return { glyph: '◆', textClass: 'text-cyan-300', label: 'FAS' };
    }
  };

  return (
    <div
      id="simulation-event-log"
      className="bg-[#111620] border border-[#1E2636] rounded-md p-4 flex flex-col justify-between h-full"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Simulation Event Log
            </h3>
            <p className="text-xs font-mono text-slate-400">
              Fasövergångar, drift &amp; entropitoppar ({events.length})
            </p>
          </div>

          <button
            type="button"
            onClick={onClearEvents}
            disabled={events.length === 0}
            className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-mono text-slate-300 bg-[#0B0E14] border border-[#1E2636] rounded hover:border-slate-600 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            title="Rensa händelselogg"
          >
            <Trash2 className="w-3 h-3" />
            <span>Rensa</span>
          </button>
        </div>

        {/* Filter Chips (Segmented, zero pill clutter) */}
        <div className="flex flex-wrap items-center gap-1 p-1 mb-2 bg-[#0B0E14] border border-[#1E2636] rounded">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-2 py-0.5 text-[11px] font-mono rounded transition-colors cursor-pointer ${
                filter === tab.id
                  ? 'bg-[#1B2434] text-cyan-300'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Event List */}
      <div className="flex-1 overflow-y-auto max-h-[180px] border border-[#1E2636] rounded bg-[#0B0E14] divide-y divide-[#1E2636]">
        {filtered.length === 0 ? (
          <div className="p-4 text-xs text-slate-500 text-center">
            Inga systemhändelser registrerade i valt filter. Injicera störning eller ändra parametrar.
          </div>
        ) : (
          filtered.map((ev) => {
            const sev = getSeverityPresentation(ev.severity);
            return (
              <div key={ev.id} className="px-2.5 py-2 text-[11px] space-y-0.5">
                <div className="flex items-center justify-between gap-2 font-mono">
                  <span className={`font-semibold ${sev.textClass}`}>
                    {sev.glyph} {sev.label}
                  </span>
                  <span className="text-slate-400">
                    {ev.timestamp} · t={ev.simTimeSec.toFixed(1)}s
                  </span>
                </div>
                <div className="text-slate-100 font-medium truncate">{ev.title}</div>
                <div className="flex items-center justify-between gap-2 font-mono text-[10px] text-slate-400">
                  <span className="truncate">{ev.detail}</span>
                  <span className="shrink-0 text-slate-300">
                    r={ev.coherenceR.toFixed(2)} · S={ev.entropyNats.toFixed(2)}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
