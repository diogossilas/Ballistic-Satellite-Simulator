import React from 'react';
import { Play, Pause, RotateCcw, Download } from 'lucide-react';
import { TelemetryPoint, FlightPhase } from '../../core/types/physics';

interface PlaybackBarProps {
  isRunning: boolean;
  phase: FlightPhase;
  timeScale: number;
  telemetryHistory: TelemetryPoint[];
  onTogglePlayPause: () => void;
  onReset: () => void;
  onChangeTimeScale: (scale: number) => void;
}

const SPEEDS = [4, 12, 25, 50];

export const PlaybackBar: React.FC<PlaybackBarProps> = ({
  isRunning,
  phase,
  timeScale,
  telemetryHistory,
  onTogglePlayPause,
  onReset,
  onChangeTimeScale,
}) => {
  const isCompleted = phase === 'impactado' || phase === 'destruido';

  const handleExportCSV = () => {
    if (telemetryHistory.length === 0) return;
    const header = 'tempo_s,alcance_m,altitude_m,velocidade_ms,mach,fase';
    const rows = telemetryHistory.map((pt) =>
      [
        pt.time.toFixed(2),
        pt.x.toFixed(1),
        pt.y.toFixed(1),
        pt.speed.toFixed(1),
        pt.mach.toFixed(2),
        pt.phase,
      ].join(',')
    );
    const csv = 'data:text/csv;charset=utf-8,' + [header, ...rows].join('\n');
    const link = document.createElement('a');
    link.href = encodeURI(csv);
    link.download = `simulacao_${Date.now()}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-2">
        <button
          id="btn-play-pause"
          onClick={onTogglePlayPause}
          className="flex items-center gap-2 px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#06090F] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {isRunning ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current" />}
          <span>{isRunning ? 'Pausar' : isCompleted ? 'Repetir' : 'Iniciar'}</span>
        </button>

        <button
          id="btn-reset"
          onClick={onReset}
          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reiniciar</span>
        </button>
      </div>

      <div className="flex items-center gap-2">
        <div className="flex items-center gap-0.5 p-1 bg-[#0B111C] border border-slate-800 rounded-lg">
          {SPEEDS.map((s) => (
            <button
              key={s}
              onClick={() => onChangeTimeScale(s)}
              className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                timeScale === s
                  ? 'bg-slate-800 text-cyan-300 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {s}x
            </button>
          ))}
        </div>

        <button
          onClick={handleExportCSV}
          disabled={telemetryHistory.length < 2}
          className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-35 text-slate-300 border border-slate-800 transition-colors cursor-pointer"
          title="Exportar CSV"
          aria-label="Exportar CSV"
        >
          <Download className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
