import React from 'react';
import { Orbit } from 'lucide-react';

interface LoadingScreenProps {
  progress: number;
  stageLabel: string;
}

export const LoadingScreen: React.FC<LoadingScreenProps> = ({ progress, stageLabel }) => {
  return (
    <div className="fixed inset-0 z-50 bg-[#06090F] flex flex-col items-center justify-center px-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#0E1626] border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <Orbit className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-slate-100">
              Simulador Balístico
            </h1>
            <p className="text-xs text-slate-400">Preparando simulação orbital</p>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="h-1.5 w-full bg-slate-900 rounded-full overflow-hidden border border-slate-800/80">
            <div
              className="h-full bg-cyan-500 transition-[width] duration-300 ease-out"
              style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="text-slate-400">{stageLabel}</span>
            <span className="text-cyan-400 font-semibold">{Math.round(progress)}%</span>
          </div>
        </div>
      </div>
    </div>
  );
};
