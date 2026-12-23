/**
 * Pré-carregador escalonado em estágios:
 * Prepara mapa de relevo, campo estelar, constantes atmosféricas e trajetória RK4
 * cedendo o event loop entre etapas para garantir abertura fluida e zero travamentos.
 */

import { useEffect, useState } from 'react';
import { createDefaultTerrainMap, TerrainMapData } from '../data/terrainFeatures';
import { runFullSimulation } from '../core/physics/engine';
import { ProjectileConfig, PlanetaryEnvironment, TelemetryPoint } from '../core/types/physics';

export interface StarSeed {
  x: number;
  y: number;
  size: number;
  alpha: number;
}

export interface PreloadedAssets {
  terrain: TerrainMapData;
  stars: StarSeed[];
  initialTrajectory: TelemetryPoint[];
}

export interface PreloaderState {
  ready: boolean;
  progress: number;
  stageLabel: string;
  assets: PreloadedAssets | null;
}

function generateStarfield(count: number): StarSeed[] {
  const stars: StarSeed[] = [];
  let seed = 9137;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    stars.push({
      x: rand(),
      y: rand() * 0.78,
      size: rand() > 0.85 ? 2 : rand() > 0.45 ? 1.3 : 0.9,
      alpha: 0.25 + rand() * 0.6,
    });
  }
  return stars;
}

function nextTick(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function useAssetPreloader(
  projectile: ProjectileConfig,
  environment: PlanetaryEnvironment
): PreloaderState {
  const [state, setState] = useState<PreloaderState>({
    ready: false,
    progress: 0,
    stageLabel: 'Inicializando motor físico',
    assets: null,
  });

  useEffect(() => {
    let cancelled = false;

    async function runPreload() {
      await nextTick(220);
      if (cancelled) return;

      setState((s) => ({ ...s, progress: 22, stageLabel: 'Preparando territórios e relevo' }));
      const terrain = createDefaultTerrainMap(Math.max(400, projectile.targetRangeKm * 1.15));
      await nextTick(280);
      if (cancelled) return;

      setState((s) => ({ ...s, progress: 52, stageLabel: 'Gerando camada orbital e estrelas' }));
      const stars = generateStarfield(110);
      await nextTick(260);
      if (cancelled) return;

      setState((s) => ({ ...s, progress: 78, stageLabel: 'Calculando arco balístico inicial' }));
      const { telemetryHistory: initialTrajectory } = runFullSimulation(
        projectile,
        environment,
        900,
        0.5
      );
      await nextTick(280);
      if (cancelled) return;

      setState({
        ready: true,
        progress: 100,
        stageLabel: 'Pronto',
        assets: {
          terrain,
          stars,
          initialTrajectory,
        },
      });
    }

    runPreload();
    return () => {
      cancelled = true;
    };
    // Executado apenas uma vez no boot da aplicação
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return state;
}
