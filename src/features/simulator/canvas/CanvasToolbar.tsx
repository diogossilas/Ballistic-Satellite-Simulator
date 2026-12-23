import React, { useState } from 'react';
import { ViewMode, InterceptorState, SatelliteDefenseSystemState } from '../../../core/types/physics';
import {
  SlidersHorizontal,
  ShieldCheck,
  Shield,
  Target,
  Flame,
  Wind,
  Activity,
  ZoomIn,
  ZoomOut,
  RotateCcw,
} from 'lucide-react';

interface CanvasToolbarProps {
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  showVectors: boolean;
  onToggleVectors: () => void;
  showAtmosphereLayers: boolean;
  onToggleAtmosphere: () => void;
  interceptorState: InterceptorState;
  satelliteDefenseState: SatelliteDefenseSystemState;
  onToggleAutoEngage: () => void;
  onManualLaunchInterceptor: () => void;
  onTriggerKineticStrike: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetCamera: () => void;
}

const VIEW_TABS: Array<{ id: ViewMode; label: string }> = [
  { id: 'view25d', label: '2.5D' },
  { id: 'orbital', label: 'Órbita' },
  { id: 'profile', label: 'Perfil' },
  { id: 'radar', label: 'Radar' },
];

export const CanvasToolbar: React.FC<CanvasToolbarProps> = ({
  viewMode,
  onViewModeChange,
  showVectors,
  onToggleVectors,
  showAtmosphereLayers,
  onToggleAtmosphere,
  interceptorState,
  satelliteDefenseState,
  onToggleAutoEngage,
  onManualLaunchInterceptor,
  onTriggerKineticStrike,
  onZoomIn,
  onZoomOut,
  onResetCamera,
}) => {
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Seletor de câmera compacto (topo esquerdo) */}
      <div className="absolute top-3 left-3 flex items-center gap-0.5 p-1 bg-[#0B111C]/90 backdrop-blur border border-slate-800 rounded-lg">
        {VIEW_TABS.map((tab) => (
          <button
            key={tab.id}
            id={`btn-view-${tab.id}`}
            onClick={() => onViewModeChange(tab.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              viewMode === tab.id
                ? 'bg-cyan-500/15 text-cyan-300 border border-cyan-500/35'
                : 'text-slate-400 hover:text-slate-100 border border-transparent'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Menu retrátil de controles de defesa e câmera (topo direito) */}
      <div className="absolute top-3 right-3 flex flex-col items-end gap-2">
        <button
          id="btn-canvas-options"
          onClick={() => setOpen((v) => !v)}
          className={`flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border backdrop-blur transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
            open
              ? 'bg-slate-800/95 text-white border-slate-600'
              : 'bg-[#0B111C]/90 text-slate-300 hover:text-white border-slate-800'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Controles</span>
        </button>

        {open && (
          <div className="w-56 p-2 bg-[#0B111C]/95 backdrop-blur border border-slate-800 rounded-xl shadow-2xl space-y-1.5">
            <button
              onClick={onToggleAutoEngage}
              className={`w-full flex items-center gap-2 px-2.5 py-2 text-xs rounded-lg transition-colors cursor-pointer ${
                interceptorState.battery.autoEngage
                  ? 'bg-emerald-500/15 text-emerald-300'
                  : 'text-slate-400 hover:bg-slate-800 hover:text-slate-200'
              }`}
            >
              {interceptorState.battery.autoEngage ? (
                <ShieldCheck className="w-3.5 h-3.5" />
              ) : (
                <Shield className="w-3.5 h-3.5" />
              )}
              <span>{interceptorState.battery.autoEngage ? 'Auto-defesa ativa' : 'Auto-defesa manual'}</span>
            </button>

            {interceptorState.status === 'standby' && (
              <button
                onClick={onManualLaunchInterceptor}
                className="w-full flex items-center gap-2 px-2.5 py-2 text-xs rounded-lg text-emerald-300 hover:bg-emerald-500/15 transition-colors cursor-pointer"
              >
                <Target className="w-3.5 h-3.5" />
                <span>Lançar interceptor</span>
              </button>
            )}

            <button
              onClick={onTriggerKineticStrike}
              className={`w-full flex items-center gap-2 px-2.5 py-2 text-xs rounded-lg transition-colors cursor-pointer ${
                satelliteDefenseState.retaliationTriggered
                  ? 'bg-amber-500/15 text-amber-300'
                  : 'text-amber-300 hover:bg-amber-500/10'
              }`}
            >
              <Flame className="w-3.5 h-3.5" />
              <span>
                {satelliteDefenseState.retaliationTriggered
                  ? 'Varas de Deus lançadas'
                  : 'Disparar Varas de Deus'}
              </span>
            </button>

            <div className="h-px bg-slate-800 my-1" />

            <button
              onClick={onToggleAtmosphere}
              className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-xs rounded-lg transition-colors cursor-pointer ${
                showAtmosphereLayers ? 'text-cyan-300 bg-cyan-500/10' : 'text-slate-400 hover:bg-slate-800'
              }`}
            >
              <Wind className="w-3.5 h-3.5" />
              <span>Atmosfera e Kármán</span>
            </button>

            {viewMode === 'profile' && (
              <button
                onClick={onToggleVectors}
                className={`w-full flex items-center gap-2 px-2.5 py-1.5 text-xs rounded-lg transition-colors cursor-pointer ${
                  showVectors ? 'text-amber-300 bg-amber-500/10' : 'text-slate-400 hover:bg-slate-800'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Vetor velocidade</span>
              </button>
            )}

            <div className="h-px bg-slate-800 my-1" />

            <div className="flex items-center justify-between gap-1 px-1">
              <button
                onClick={onZoomOut}
                className="flex-1 flex items-center justify-center py-1.5 rounded-md text-slate-300 hover:bg-slate-800 cursor-pointer"
                title="Afastar"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onZoomIn}
                className="flex-1 flex items-center justify-center py-1.5 rounded-md text-slate-300 hover:bg-slate-800 cursor-pointer"
                title="Aproximar"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={onResetCamera}
                className="flex-1 flex items-center justify-center py-1.5 rounded-md text-slate-300 hover:bg-slate-800 cursor-pointer"
                title="Centralizar"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
};
