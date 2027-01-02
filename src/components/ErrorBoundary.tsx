import React from 'react';
import { clearPersistedWorkspace } from '../engine/workspacePersistence';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    const message =
      error instanceof Error ? error.message : typeof error === 'string' ? error : 'Okänt rendreringsfel';
    return { hasError: true, errorMessage: message };
  }

  componentDidCatch(error: unknown, info: React.ErrorInfo): void {
    console.error('OdinOS ErrorBoundary caught:', error, info.componentStack);
  }

  handleReload = (): void => {
    window.location.reload();
  };

  handleResetAndReload = (): void => {
    clearPersistedWorkspace();
    try {
      window.localStorage.clear();
    } catch {
      // ignore storage errors
    }
    window.location.reload();
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div
        className="min-h-screen bg-[#0B0E14] text-slate-100 flex items-center justify-center p-6"
        style={{ backgroundColor: '#0B0E14', color: '#f1f5f9' }}
      >
        <div className="max-w-lg w-full bg-[#111620] border border-rose-500/40 rounded-lg p-6 space-y-4">
          <div className="text-xs font-mono uppercase tracking-wider text-rose-400">
            Ω7834 · 0D-Återställningsskydd
          </div>
          <h1 className="text-lg font-semibold text-slate-100">
            Ett oväntat fel stoppade gränssnittet
          </h1>
          <p className="text-xs font-mono text-slate-300 bg-[#0B0E14] border border-[#1E2636] rounded p-3 break-words">
            {this.state.errorMessage || 'Okänt fel i komponentträdet.'}
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={this.handleReload}
              className="px-3.5 py-2 text-xs font-medium rounded bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 hover:bg-cyan-500/30 cursor-pointer"
            >
              Ladda om appen
            </button>
            <button
              type="button"
              onClick={this.handleResetAndReload}
              className="px-3.5 py-2 text-xs font-medium rounded bg-rose-500/15 text-rose-200 border border-rose-500/40 hover:bg-rose-500/25 cursor-pointer"
            >
              Återställ sparat arbetsutrymme &amp; ladda om
            </button>
          </div>
        </div>
      </div>
    );
  }
}
