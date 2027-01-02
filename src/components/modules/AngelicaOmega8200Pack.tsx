import React, { useEffect, useState } from 'react';

type PackFile = { path: string; bytes: number };

type PackReport = {
  ok?: boolean;
  error?: string;
  source?: string;
  commit?: string;
  file_count?: number;
  groups?: Record<string, PackFile[]>;
  marker_note?: string;
  assigns_est?: boolean;
  kernel_su_installed?: boolean;
  runs_foundation_service?: boolean;
};

const GROUP_LABEL: Record<string, string> = {
  stam: 'Stam',
  kod: 'Kod, körs inte',
  modul: 'Modul, startas inte',
  text: 'Övriga filer',
  ororda: 'Dagböcker, orörda',
};

const GROUP_ORDER = ['stam', 'kod', 'modul', 'text', 'ororda'] as const;

export const AngelicaOmega8200Pack: React.FC = () => {
  const [report, setReport] = useState<PackReport | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    const ctrl = new AbortController();
    fetch('/api/odinos/angelica-omega8200', { signal: ctrl.signal, cache: 'no-store' })
      .then(async (res) => {
        const data = (await res.json()) as PackReport;
        if (!res.ok || data.ok === false) throw new Error(data.error || `HTTP ${res.status}`);
        setReport(data);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setError(err instanceof Error ? err.message : 'Kunde inte läsa paketet.');
      });
    return () => ctrl.abort();
  }, []);

  return (
    <section
      aria-labelledby="angelica-omega8200-h"
      className="rounded-lg border border-amber-400/35 bg-[#14110e] px-4 py-3 space-y-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="angelica-omega8200-h" className="text-sm font-mono text-amber-200">
          Angelica Ω8200
        </h2>
        <p className="text-[11px] font-mono text-slate-400">
          {report ? `${report.file_count ?? 0} filer` : 'läser'}
        </p>
      </div>
      <p className="text-xs text-slate-300" aria-live="polite">
        {error
          ? `Fel: ${error}`
          : report?.marker_note || 'Läser VR-HASI-CO-Angelica-Omega8200.'}
      </p>
      {report?.source ? (
        <p className="text-xs">
          <a
            href={report.source}
            className="font-mono text-cyan-200 underline decoration-cyan-500/50 underline-offset-2"
          >
            {report.source}
          </a>
        </p>
      ) : null}
      {report?.commit ? (
        <p className="text-[11px] font-mono text-slate-400">
          commit <code>{report.commit}</code>
          {report.assigns_est === false ? ' · assigns_est=false' : ''}
          {report.kernel_su_installed === false && report.runs_foundation_service === false
            ? ' · modulen startas inte'
            : ''}
        </p>
      ) : null}
      {report?.groups ? (
        <div className="space-y-2">
          {GROUP_ORDER.map((key) => {
            const items = report.groups?.[key] ?? [];
            if (!items.length) return null;
            const list = (
              <ul className="mt-2 space-y-1">
                {items.map((item) => (
                  <li key={item.path} className="text-[11px] font-mono text-slate-400 break-all">
                    <code>{item.path}</code>
                    <span> · {item.bytes} B</span>
                  </li>
                ))}
              </ul>
            );
            if (key === 'stam') {
              return (
                <div key={key} className="rounded-md border border-[#263247] px-3 py-2">
                  <h3 className="text-xs font-mono text-slate-200">
                    {GROUP_LABEL[key]} · {items.length}
                  </h3>
                  {list}
                </div>
              );
            }
            return (
              <details key={key} className="rounded-md border border-[#263247] px-3 py-2">
                <summary className="cursor-pointer text-xs font-mono text-slate-200">
                  {GROUP_LABEL[key]} · {items.length}
                </summary>
                {list}
              </details>
            );
          })}
        </div>
      ) : null}
    </section>
  );
};
