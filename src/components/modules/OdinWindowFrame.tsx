import React, { useRef } from 'react';
import { Maximize2, Minimize2, Minus, X } from 'lucide-react';

export interface OdinWindowState {
  id: string;
  title: string;
  subtitle?: string;
  isOpen: boolean;
  isMinimized: boolean;
  isMaximized: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  minWidth: number;
  minHeight: number;
  zIndex: number;
}

interface OdinWindowFrameProps {
  win: OdinWindowState;
  isActive: boolean;
  icon: React.ReactNode;
  containerRef: React.RefObject<HTMLDivElement | null>;
  onFocus: (id: string) => void;
  onClose: (id: string) => void;
  onMinimize: (id: string) => void;
  onToggleMaximize: (id: string) => void;
  onMove: (id: string, x: number, y: number) => void;
  onResize: (id: string, width: number, height: number) => void;
  children: React.ReactNode;
}

type ResizeDirection = 'e' | 's' | 'se';

export const OdinWindowFrame: React.FC<OdinWindowFrameProps> = ({
  win,
  isActive,
  icon,
  containerRef,
  onFocus,
  onClose,
  onMinimize,
  onToggleMaximize,
  onMove,
  onResize,
  children,
}) => {
  const dragStateRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const resizeStateRef = useRef<{
    dir: ResizeDirection;
    startX: number;
    startY: number;
    origW: number;
    origH: number;
  } | null>(null);

  if (!win.isOpen || win.isMinimized) {
    return null;
  }

  const getBounds = () => {
    const el = containerRef.current;
    if (!el) return { w: 1200, h: 720 };
    return { w: el.clientWidth, h: el.clientHeight };
  };

  const handleTitlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    onFocus(win.id);
    if (win.isMaximized) return;

    e.currentTarget.setPointerCapture(e.pointerId);
    dragStateRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: win.x,
      origY: win.y,
    };
  };

  const handleTitlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStateRef.current;
    if (!drag) return;
    const { w, h } = getBounds();
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const maxX = Math.max(16, w - Math.min(win.width, 180));
    const maxY = Math.max(16, h - 56);
    const nextX = Math.max(8, Math.min(maxX, drag.origX + dx));
    const nextY = Math.max(8, Math.min(maxY, drag.origY + dy));
    onMove(win.id, nextX, nextY);
  };

  const handleTitlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (dragStateRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore if capture already released
      }
      dragStateRef.current = null;
    }
  };

  const startResize =
    (dir: ResizeDirection) => (e: React.PointerEvent<HTMLDivElement>) => {
      e.stopPropagation();
      onFocus(win.id);
      if (win.isMaximized) return;

      e.currentTarget.setPointerCapture(e.pointerId);
      resizeStateRef.current = {
        dir,
        startX: e.clientX,
        startY: e.clientY,
        origW: win.width,
        origH: win.height,
      };
    };

  const handleResizeMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = resizeStateRef.current;
    if (!r) return;
    const { w, h } = getBounds();
    const dx = e.clientX - r.startX;
    const dy = e.clientY - r.startY;

    let nextW = r.origW;
    let nextH = r.origH;

    if (r.dir === 'e' || r.dir === 'se') {
      const maxW = Math.max(win.minWidth, w - win.x - 8);
      nextW = Math.max(win.minWidth, Math.min(maxW, r.origW + dx));
    }
    if (r.dir === 's' || r.dir === 'se') {
      const maxH = Math.max(win.minHeight, h - win.y - 8);
      nextH = Math.max(win.minHeight, Math.min(maxH, r.origH + dy));
    }

    onResize(win.id, Math.round(nextW), Math.round(nextH));
  };

  const handleResizeUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (resizeStateRef.current) {
      try {
        e.currentTarget.releasePointerCapture(e.pointerId);
      } catch {
        // Ignore
      }
      resizeStateRef.current = null;
    }
  };

  const frameStyle: React.CSSProperties = win.isMaximized
    ? {
        left: 8,
        top: 8,
        width: 'calc(100% - 16px)',
        height: 'calc(100% - 16px)',
        zIndex: win.zIndex,
      }
    : {
        left: win.x,
        top: win.y,
        width: win.width,
        height: win.height,
        zIndex: win.zIndex,
      };

  return (
    <div
      style={frameStyle}
      onPointerDown={() => onFocus(win.id)}
      className={`absolute flex flex-col rounded-md overflow-hidden bg-[#111620]/95 backdrop-blur-md border transition-shadow ${
        isActive
          ? 'border-cyan-500/60 shadow-[0_18px_48px_rgba(0,0,0,0.68)]'
          : 'border-[#1E2636] shadow-[0_10px_28px_rgba(0,0,0,0.5)]'
      }`}
    >
      {/* Window Title Bar (Draggable) */}
      <div
        onPointerDown={handleTitlePointerDown}
        onPointerMove={handleTitlePointerMove}
        onPointerUp={handleTitlePointerUp}
        onDoubleClick={() => onToggleMaximize(win.id)}
        className={`h-9 px-3 flex items-center justify-between gap-2 border-b select-none shrink-0 ${
          win.isMaximized ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'
        } ${
          isActive
            ? 'bg-[#131C2B] border-cyan-500/30 text-slate-100'
            : 'bg-[#0D121B] border-[#1E2636] text-slate-400'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className={isActive ? 'text-cyan-400 shrink-0' : 'text-slate-500 shrink-0'}>
            {icon}
          </span>
          <span className="text-xs font-semibold tracking-tight truncate">{win.title}</span>
          {win.subtitle && (
            <span className="hidden sm:inline text-[10px] font-mono text-slate-400 truncate">
              · {win.subtitle}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <span className="hidden md:inline text-[10px] font-mono text-slate-500 mr-1.5 tabular-nums">
            {win.isMaximized ? 'MAX' : `${Math.round(win.width)}×${Math.round(win.height)}`}
          </span>
          <button
            type="button"
            onClick={() => onMinimize(win.id)}
            title="Minimera"
            aria-label={`Minimera ${win.title}`}
            className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-[#1E293B] transition-colors cursor-pointer"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => onToggleMaximize(win.id)}
            title={win.isMaximized ? 'Återställ storlek' : 'Maximera'}
            aria-label={win.isMaximized ? `Återställ ${win.title}` : `Maximera ${win.title}`}
            className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:text-slate-100 hover:bg-[#1E293B] transition-colors cursor-pointer"
          >
            {win.isMaximized ? (
              <Minimize2 className="w-3 h-3" />
            ) : (
              <Maximize2 className="w-3 h-3" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onClose(win.id)}
            title="Stäng fönster"
            aria-label={`Stäng ${win.title}`}
            className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:text-rose-300 hover:bg-rose-500/20 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Window Content Viewport */}
      <div className="flex-1 min-h-0 overflow-auto bg-[#0D111A]/92 p-3">{children}</div>

      {/* Resize Handles (Disabled when maximized) */}
      {!win.isMaximized && (
        <>
          <div
            onPointerDown={startResize('e')}
            onPointerMove={handleResizeMove}
            onPointerUp={handleResizeUp}
            className="absolute top-9 right-0 bottom-3 w-1.5 cursor-ew-resize hover:bg-cyan-500/25 transition-colors"
            aria-hidden="true"
          />
          <div
            onPointerDown={startResize('s')}
            onPointerMove={handleResizeMove}
            onPointerUp={handleResizeUp}
            className="absolute left-2 right-3 bottom-0 h-1.5 cursor-ns-resize hover:bg-cyan-500/25 transition-colors"
            aria-hidden="true"
          />
          <div
            onPointerDown={startResize('se')}
            onPointerMove={handleResizeMove}
            onPointerUp={handleResizeUp}
            title="Dra för att ändra storlek"
            className="absolute right-0 bottom-0 w-4 h-4 cursor-nwse-resize flex items-end justify-end p-0.5 group"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 10 10"
              className="w-2.5 h-2.5 text-slate-500 group-hover:text-cyan-400 transition-colors"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
            >
              <line x1="9" y1="3" x2="3" y2="9" />
              <line x1="9" y1="6.5" x2="6.5" y2="9" />
            </svg>
          </div>
        </>
      )}
    </div>
  );
};
