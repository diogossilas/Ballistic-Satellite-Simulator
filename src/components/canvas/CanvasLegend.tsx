import React from 'react';
import { ViewMode, InterceptorState } from '../../types/physics';
import { ShieldCheck, ShieldAlert } from 'lucide-react';

interface CanvasLegendProps {
  viewMode: ViewMode;
  interceptorState: InterceptorState;
  zoom: number;
}

export const CanvasLegend: React.FC<CanvasLegendProps> = ({
  viewMode,
  interceptorState,
  zoom,
}) => {
  return (
    <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-4 px-4 py-3 bg-[#050506]/95 backdrop-blur border border-[#27272a] rounded-lg text-xs text-zinc-400 pointer-events-none">
      <div className="flex flex-wrap items-center gap-4 font-mono">
        <span className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 shadow-[0_0_8px_rgba(34,211,238,0.6)]" />
          <strong className="text-zinc-200 uppercase">Míssil Agressor</strong>
        </span>
        <span className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.6)]" />
          <strong className="text-zinc-200 uppercase">Interceptor</strong>
        </span>
        <span className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.6)]" />
          <strong className="text-zinc-200 uppercase">Varas de Deus</strong>
        </span>
        {viewMode === 'view25d' && (
          <span className="hidden lg:flex items-center gap-3 text-zinc-400">
            <span className="text-slate-300">⛰️ Montanhas</span>
            <span className="text-amber-300">🏙️ Cidades</span>
            <span className="text-red-400">💥 Destruição</span>
          </span>
        )}
      </div>

      <div className="flex items-center gap-4 font-mono text-zinc-400">
        {interceptorState.status === 'intercepted' ? (
          <span className="text-emerald-400 font-bold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Destruição no Céu
          </span>
        ) : interceptorState.status === 'tracking' ? (
          <span className="text-emerald-300 font-bold animate-pulse flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4" />
            Interceptor em Voo
          </span>
        ) : null}
        <span className="text-amber-400 font-bold bg-amber-500/10 px-2 py-1 rounded">Zoom: {(zoom * 100).toFixed(0)}%</span>
      </div>
    </div>
  );
};
