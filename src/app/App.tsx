import React, { useState } from 'react';
import { MainTab } from './routes';
import { AppShell } from '../layout/AppShell';
import { LoadingScreen } from '../layout/LoadingScreen';
import { SimulatorView } from '../features/simulator';
import { PresetScenarios } from '../features/scenarios/PresetScenarios';
import { ProjectileBuilder } from '../features/builder/ProjectileBuilder';
import { EnvironmentConfig } from '../features/environment/EnvironmentConfig';
import { ChartsPanel } from '../features/charts/ChartsPanel';
import { PhysicsLab } from '../features/lab/PhysicsLab';
import { PostFlightReport } from '../features/report/PostFlightReport';
import { ArchitectureView } from '../features/docs/ArchitectureView';
import { useAssetPreloader, useSimulationConfig, useSimulationEngine } from '../hooks';
import { extractMaxTelemetry } from '../core/telemetry';
import { PresetScenario } from '../core/types/physics';

export default function App() {
  const [activeTab, setActiveTab] = useState<MainTab>('simulador');

  const {
    selectedPresetId,
    projectile,
    environment,
    viewMode,
    showVectors,
    showAtmosphereLayers,
    setProjectile,
    setEnvironment,
    setViewMode,
    setShowVectors,
    setShowAtmosphereLayers,
    applyPreset,
  } = useSimulationConfig(1);

  const preloader = useAssetPreloader(projectile, environment);

  const engine = useSimulationEngine({
    projectile,
    environment,
    precomputedTrajectory: preloader.assets?.initialTrajectory,
    enabled: preloader.ready,
  });

  if (!preloader.ready || !preloader.assets) {
    return <LoadingScreen progress={preloader.progress} stageLabel={preloader.stageLabel} />;
  }

  const handleSelectPreset = (preset: PresetScenario) => {
    const { newProjectile, newEnvironment } = applyPreset(preset);
    engine.loadInitialStateForConfig(newProjectile, newEnvironment);
    setActiveTab('simulador');
  };

  const { maxAltitude } = extractMaxTelemetry(engine.telemetryHistory);

  return (
    <AppShell activeTab={activeTab} onChangeTab={setActiveTab}>
      {activeTab === 'simulador' && (
        <SimulatorView
          snapshotRef={engine.snapshotRef}
          stars={preloader.assets.stars}
          terrain={preloader.assets.terrain}
          isRunning={engine.isRunning}
          timeScale={engine.timeScale}
          phase={engine.currentState.phase}
          currentTelemetry={engine.currentTelemetry}
          telemetryHistory={engine.telemetryHistory}
          maxAltitude={maxAltitude}
          environment={environment}
          projectile={projectile}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          showVectors={showVectors}
          onToggleVectors={() => setShowVectors((v) => !v)}
          showAtmosphereLayers={showAtmosphereLayers}
          onToggleAtmosphere={() => setShowAtmosphereLayers((a) => !a)}
          interceptorState={engine.interceptorState}
          satelliteDefenseState={engine.satelliteDefenseState}
          onTogglePlayPause={engine.togglePlayPause}
          onReset={engine.resetSimulation}
          onChangeTimeScale={engine.setTimeScale}
          onToggleAutoEngage={engine.toggleInterceptorAutoEngage}
          onManualLaunchInterceptor={engine.manualLaunchInterceptor}
          onTriggerKineticStrike={engine.triggerManualKineticStrike}
        />
      )}

      {activeTab === 'cenarios' && (
        <PresetScenarios
          selectedPresetId={selectedPresetId}
          onSelectPreset={handleSelectPreset}
          disabled={engine.isRunning}
        />
      )}

      {activeTab === 'construtor' && (
        <div className="space-y-4">
          <ProjectileBuilder
            projectile={projectile}
            onChangeProjectile={setProjectile}
            disabled={engine.isRunning}
          />
          <div className="flex justify-end">
            <button
              onClick={() => {
                engine.loadInitialStateForConfig(projectile, environment);
                setActiveTab('simulador');
              }}
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#06090F] text-sm font-semibold transition-colors cursor-pointer"
            >
              Aplicar ao simulador
            </button>
          </div>
        </div>
      )}

      {activeTab === 'ambiente' && (
        <div className="space-y-4">
          <EnvironmentConfig
            environment={environment}
            onChangeEnvironment={setEnvironment}
            disabled={engine.isRunning}
          />
          <div className="flex justify-end">
            <button
              onClick={() => {
                engine.loadInitialStateForConfig(projectile, environment);
                setActiveTab('simulador');
              }}
              className="px-4 py-2 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-[#06090F] text-sm font-semibold transition-colors cursor-pointer"
            >
              Aplicar ao simulador
            </button>
          </div>
        </div>
      )}

      {activeTab === 'graficos' && <ChartsPanel telemetryHistory={engine.telemetryHistory} />}

      {activeTab === 'relatorio' && (
        <PostFlightReport
          summary={engine.summary}
          projectile={projectile}
          environment={environment}
        />
      )}

      {activeTab === 'laboratorio' && <PhysicsLab />}

      {activeTab === 'arquitetura' && <ArchitectureView />}
    </AppShell>
  );
}
