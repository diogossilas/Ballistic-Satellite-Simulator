import React, { MutableRefObject } from 'react';
import {
  TelemetryPoint,
  PlanetaryEnvironment,
  ProjectileConfig,
  ViewMode,
  InterceptorState,
  SatelliteDefenseSystemState,
  FlightPhase,
} from '../../core/types/physics';
import { TerrainMapData } from '../../data/terrainFeatures';
import { StarSeed } from '../../hooks/useAssetPreloader';
import { SimulationSnapshot } from '../../hooks/useSimulationEngine';
import { CanvasViewport } from './canvas/CanvasViewport';
import { TacticalTimeline } from './TacticalTimeline';
import { TelemetryStrip } from './TelemetryStrip';
import { PlaybackBar } from './PlaybackBar';

interface SimulatorViewProps {
  snapshotRef: MutableRefObject<SimulationSnapshot>;
  stars: StarSeed[];
  terrain: TerrainMapData;
  isRunning: boolean;
  timeScale: number;
  phase: FlightPhase;
  currentTelemetry: TelemetryPoint | null;
  telemetryHistory: TelemetryPoint[];
  maxAltitude: number;
  environment: PlanetaryEnvironment;
  projectile: ProjectileConfig;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  showVectors: boolean;
  onToggleVectors: () => void;
  showAtmosphereLayers: boolean;
  onToggleAtmosphere: () => void;
  interceptorState: InterceptorState;
  satelliteDefenseState: SatelliteDefenseSystemState;
  onTogglePlayPause: () => void;
  onReset: () => void;
  onChangeTimeScale: (scale: number) => void;
  onToggleAutoEngage: () => void;
  onManualLaunchInterceptor: () => void;
  onTriggerKineticStrike: () => void;
}

export const SimulatorView: React.FC<SimulatorViewProps> = (props) => {
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TacticalTimeline
          telemetry={props.currentTelemetry}
          interceptor={props.interceptorState}
          satellites={props.satelliteDefenseState}
          phase={props.phase}
          targetRangeKm={props.projectile.targetRangeKm}
        />
        <span className="text-xs font-mono text-slate-500 whitespace-nowrap">
          {props.projectile.name}
        </span>
      </div>

      <CanvasViewport
        snapshotRef={props.snapshotRef}
        stars={props.stars}
        terrain={props.terrain}
        environment={props.environment}
        projectile={props.projectile}
        viewMode={props.viewMode}
        onViewModeChange={props.onViewModeChange}
        showVectors={props.showVectors}
        onToggleVectors={props.onToggleVectors}
        showAtmosphereLayers={props.showAtmosphereLayers}
        onToggleAtmosphere={props.onToggleAtmosphere}
        interceptorState={props.interceptorState}
        satelliteDefenseState={props.satelliteDefenseState}
        onToggleAutoEngage={props.onToggleAutoEngage}
        onManualLaunchInterceptor={props.onManualLaunchInterceptor}
        onTriggerKineticStrike={props.onTriggerKineticStrike}
      />

      <PlaybackBar
        isRunning={props.isRunning}
        phase={props.phase}
        timeScale={props.timeScale}
        telemetryHistory={props.telemetryHistory}
        onTogglePlayPause={props.onTogglePlayPause}
        onReset={props.onReset}
        onChangeTimeScale={props.onChangeTimeScale}
      />

      <TelemetryStrip
        telemetry={props.currentTelemetry}
        maxAltitude={props.maxAltitude}
        satelliteDefenseState={props.satelliteDefenseState}
      />
    </div>
  );
};
