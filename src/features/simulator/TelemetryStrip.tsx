import React from 'react';
import { TelemetryPoint, SatelliteDefenseSystemState } from '../../core/types/physics';

interface TelemetryStripProps {
  telemetry: TelemetryPoint | null;
  maxAltitude: number;
  satelliteDefenseState: SatelliteDefenseSystemState;
}

export const TelemetryStrip: React.FC<TelemetryStripProps> = ({
  telemetry,
  maxAltitude,
  satelliteDefenseState,
}) => {
  const altKm = (telemetry?.y ?? 0) / 1000;
  const speed = telemetry?.speed ?? 0;
  const rangeKm = (telemetry?.x ?? 0) / 1000;
  const timeSec = telemetry?.time ?? 0;
  const rodsDone = satelliteDefenseState.rods.filter((r) => r.status === 'impacted').length;
  const rodsTotal = satelliteDefenseState.rods.length;

  const metrics = [
    { label: 'Altitude', value: `${altKm.toFixed(1)}`, unit: 'km', sub: `máx ${(maxAltitude / 1000).toFixed(0)} km` },
    { label: 'Velocidade', value: `${speed.toFixed(0)}`, unit: 'm/s', sub: `Mach ${(telemetry?.mach ?? 0).toFixed(1)}` },
    { label: 'Alcance', value: `${rangeKm.toFixed(0)}`, unit: 'km', sub: `${timeSec.toFixed(1)} s` },
    {
      label: 'Varas de Deus',
      value: rodsTotal > 0 ? `${rodsDone}/${rodsTotal}` : 'Pronto',
      unit: rodsTotal > 0 ? 'impactos' : '',
      sub: satelliteDefenseState.retaliationTriggered ? 'em retaliação' : 'em órbita',
    },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 py-3 border-y border-slate-800/80">
      {metrics.map((m) => (
        <div key={m.label} className="min-w-0">
          <div className="text-[11px] text-slate-400">{m.label}</div>
          <div className="flex items-baseline gap-1.5 mt-0.5 font-mono tabular-nums">
            <span className="text-lg sm:text-xl font-semibold text-slate-100">{m.value}</span>
            {m.unit && <span className="text-xs text-slate-400">{m.unit}</span>}
          </div>
          <div className="text-[11px] font-mono tabular-nums text-slate-500">{m.sub}</div>
        </div>
      ))}
    </div>
  );
};
