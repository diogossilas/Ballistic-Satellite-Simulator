import React from 'react';

interface CanvasLegendProps {
  zoom: number;
}

export const CanvasLegend: React.FC<CanvasLegendProps> = ({ zoom }) => {
  return (
    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-4 px-3 py-1.5 bg-[#06090F]/75 backdrop-blur border border-slate-800/80 rounded-lg text-[11px] font-mono text-slate-400 pointer-events-none">
      <div className="flex items-center gap-3 overflow-x-auto whitespace-nowrap">
        <span className="text-cyan-400">— Míssil Alpha</span>
        <span className="text-slate-600" aria-hidden="true">·</span>
        <span className="text-emerald-400">— Interceptor ABM</span>
        <span className="text-slate-600" aria-hidden="true">·</span>
        <span className="text-amber-400">— Varas de Deus</span>
      </div>
      <span className="tabular-nums shrink-0 text-slate-400">{Math.round(zoom * 100)}%</span>
    </div>
  );
};
