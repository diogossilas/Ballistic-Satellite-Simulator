import { useState, useCallback, Dispatch, SetStateAction } from 'react';
import {
  ProjectileConfig,
  PlanetaryEnvironment,
  ViewMode,
  PresetScenario,
} from '../core/types/physics';
import { PRESET_SCENARIOS } from '../data/presets';

export interface UseSimulationConfigReturn {
  selectedPresetId: string;
  projectile: ProjectileConfig;
  environment: PlanetaryEnvironment;
  viewMode: ViewMode;
  showVectors: boolean;
  showAtmosphereLayers: boolean;
  autoFollow: boolean;
  setProjectile: Dispatch<SetStateAction<ProjectileConfig>>;
  setEnvironment: Dispatch<SetStateAction<PlanetaryEnvironment>>;
  setViewMode: (mode: ViewMode) => void;
  setShowVectors: Dispatch<SetStateAction<boolean>>;
  setShowAtmosphereLayers: Dispatch<SetStateAction<boolean>>;
  setAutoFollow: Dispatch<SetStateAction<boolean>>;
  applyPreset: (preset: PresetScenario) => {
    newProjectile: ProjectileConfig;
    newEnvironment: PlanetaryEnvironment;
  };
}

export function useSimulationConfig(initialPresetIndex: number = 1): UseSimulationConfigReturn {
  const defaultPreset = PRESET_SCENARIOS[initialPresetIndex] || PRESET_SCENARIOS[0];

  const [selectedPresetId, setSelectedPresetId] = useState<string>(defaultPreset.id);
  const [projectile, setProjectile] = useState<ProjectileConfig>(() => defaultPreset.projectile);
  const [environment, setEnvironment] = useState<PlanetaryEnvironment>(() => defaultPreset.environment);
  const [viewMode, setViewMode] = useState<ViewMode>('view25d');
  const [showVectors, setShowVectors] = useState<boolean>(true);
  const [showAtmosphereLayers, setShowAtmosphereLayers] = useState<boolean>(true);
  const [autoFollow, setAutoFollow] = useState<boolean>(false);

  const applyPreset = useCallback((preset: PresetScenario) => {
    setSelectedPresetId(preset.id);
    setProjectile(preset.projectile);
    setEnvironment(preset.environment);
    // Mantém sempre a visão 2.5D tática por padrão, pois ela agora escala perfeitamente para qualquer cenário
    setViewMode('view25d');
    return {
      newProjectile: preset.projectile,
      newEnvironment: preset.environment,
    };
  }, []);

  return {
    selectedPresetId,
    projectile,
    environment,
    viewMode,
    showVectors,
    showAtmosphereLayers,
    autoFollow,
    setProjectile,
    setEnvironment,
    setViewMode,
    setShowVectors,
    setShowAtmosphereLayers,
    setAutoFollow,
    applyPreset,
  };
}
