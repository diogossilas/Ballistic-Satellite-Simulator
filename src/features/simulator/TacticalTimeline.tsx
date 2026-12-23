import React from 'react';
import {
  TelemetryPoint,
  InterceptorState,
  SatelliteDefenseSystemState,
  FlightPhase,
} from '../../core/types/physics';

interface TacticalTimelineProps {
  telemetry: TelemetryPoint | null;
  interceptor: InterceptorState;
  satellites: SatelliteDefenseSystemState;
  phase: FlightPhase;
  targetRangeKm: number;
}

const STEPS = ['Lançamento', 'Espaço', 'Radar', 'Interceptação', 'Varas de Deus', 'Impacto'];

export const TacticalTimeline: React.FC<TacticalTimelineProps> = ({
  telemetry,
  interceptor,
  satellites,
  phase,
  targetRangeKm,
}) => {
  const x = telemetry?.x || 0;
  const rangeM = Math.max(20000, targetRangeKm * 1000);
  const destroyed = phase === 'destruido' || interceptor.status === 'intercepted';
  const allImpacted = satellites.rods.length > 0 && satellites.rods.every((r) => r.status === 'impacted');

  let activeIdx = 0;
  if (phase === 'pronto') activeIdx = 0;
  else if (!destroyed && phase !== 'impactado') {
    if (interceptor.status === 'launched' || interceptor.status === 'tracking') activeIdx = 2;
    else if (x >= rangeM * 0.2) activeIdx = 1;
    else activeIdx = 0;
  } else if (destroyed) {
    if (allImpacted) activeIdx = 5;
    else if (satellites.retaliationTriggered) activeIdx = 4;
    else activeIdx = 3;
  } else {
    activeIdx = 5;
  }

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      {STEPS.map((label, idx) => {
        const done = idx < activeIdx;
        const current = idx === activeIdx;
        return (
          <React.Fragment key={label}>
            <span
              className={`text-xs whitespace-nowrap shrink-0 transition-colors ${
                current
                  ? 'text-cyan-300 font-semibold'
                  : done
                  ? 'text-emerald-400/90'
                  : 'text-slate-500'
              }`}
            >
              {idx + 1}. {label}
            </span>
            {idx < STEPS.length - 1 && (
              <span className="text-slate-700 shrink-0" aria-hidden="true">
                /
              </span>
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};
