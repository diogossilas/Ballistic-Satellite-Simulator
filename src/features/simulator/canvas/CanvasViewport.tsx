import React, { useRef, useEffect, useState, useCallback, MutableRefObject } from 'react';
import {
  ViewMode,
  PlanetaryEnvironment,
  ProjectileConfig,
  InterceptorState,
  SatelliteDefenseSystemState,
} from '../../../core/types/physics';
import { TerrainMapData } from '../../../data/terrainFeatures';
import { StarSeed } from '../../../hooks/useAssetPreloader';
import { SimulationSnapshot } from '../../../hooks/useSimulationEngine';
import { renderView25D } from './renderView25D';
import { renderOrbital } from './renderOrbital';
import { renderProfile } from './renderProfile';
import { renderRadar } from './renderRadar';
import { CanvasToolbar } from './CanvasToolbar';
import { CanvasLegend } from './CanvasLegend';

interface CanvasViewportProps {
  snapshotRef: MutableRefObject<SimulationSnapshot>;
  stars: StarSeed[];
  terrain: TerrainMapData;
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
  onToggleAutoEngage: () => void;
  onManualLaunchInterceptor: () => void;
  onTriggerKineticStrike: () => void;
}

export const CanvasViewport: React.FC<CanvasViewportProps> = ({
  snapshotRef,
  stars,
  terrain,
  environment,
  projectile,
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
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [zoom, setZoom] = useState(1);
  const zoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  const dragRef = useRef({ active: false, startX: 0, startY: 0 });

  const viewModeRef = useRef(viewMode);
  const showVectorsRef = useRef(showVectors);
  const showAtmoRef = useRef(showAtmosphereLayers);
  const projRef = useRef(projectile);
  const envRef = useRef(environment);
  const terrainRef = useRef(terrain);
  const starsRef = useRef(stars);

  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);
  useEffect(() => {
    showVectorsRef.current = showVectors;
  }, [showVectors]);
  useEffect(() => {
    showAtmoRef.current = showAtmosphereLayers;
  }, [showAtmosphereLayers]);
  useEffect(() => {
    projRef.current = projectile;
  }, [projectile]);
  useEffect(() => {
    envRef.current = environment;
  }, [environment]);
  useEffect(() => {
    terrainRef.current = terrain;
  }, [terrain]);
  useEffect(() => {
    starsRef.current = stars;
  }, [stars]);

  const setZoomBoth = useCallback((next: number) => {
    const clamped = Math.min(4, Math.max(0.55, next));
    zoomRef.current = clamped;
    setZoom(clamped);
  }, []);

  const handleResetCamera = useCallback(() => {
    panRef.current = { x: 0, y: 0 };
    setZoomBoth(1);
  }, [setZoomBoth]);

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.12 : 0.9;
    setZoomBoth(zoomRef.current * factor);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    dragRef.current = {
      active: true,
      startX: e.clientX - panRef.current.x,
      startY: e.clientY - panRef.current.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    panRef.current = {
      x: e.clientX - dragRef.current.startX,
      y: e.clientY - dragRef.current.startY,
    };
  };

  const handlePointerUp = () => {
    dragRef.current.active = false;
  };

  useEffect(() => {
    const resize = () => {
      if (!canvasRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvasRef.current.width = Math.max(1, Math.floor(rect.width * dpr));
      canvasRef.current.height = Math.max(1, Math.floor(rect.height * dpr));
    };
    resize();
    const obs = new ResizeObserver(resize);
    if (containerRef.current) obs.observe(containerRef.current);
    return () => obs.disconnect();
  }, []);

  // Loop de renderização dedicado 60 FPS lendo direto de refs (sem re-render React!)
  useEffect(() => {
    let rafId = 0;

    const draw = (nowMs: number) => {
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          const width = canvas.width / dpr;
          const height = canvas.height / dpr;
          const snap = snapshotRef.current;
          const nowSec = nowMs / 1000;

          ctx.save();
          ctx.scale(dpr, dpr);

          if (viewModeRef.current === 'view25d') {
            renderView25D({
              ctx,
              width,
              height,
              zoom: zoomRef.current,
              pan: panRef.current,
              nowSec,
              stars: starsRef.current,
              terrain: terrainRef.current,
              currentTelemetry: snap.telemetry,
              telemetryHistory: snap.history,
              fullTrajectory: snap.fullTrajectory,
              projectile: projRef.current,
              showAtmosphereLayers: showAtmoRef.current,
              interceptorState: snap.interceptor,
              satelliteDefenseState: snap.satellites,
            });
          } else if (viewModeRef.current === 'orbital') {
            renderOrbital({
              ctx,
              width,
              height,
              zoom: zoomRef.current,
              pan: panRef.current,
              nowSec,
              stars: starsRef.current,
              currentTelemetry: snap.telemetry,
              telemetryHistory: snap.history,
              fullTrajectory: snap.fullTrajectory,
              environment: envRef.current,
              projectile: projRef.current,
              showAtmosphereLayers: showAtmoRef.current,
              interceptorState: snap.interceptor,
              satelliteDefenseState: snap.satellites,
            });
          } else if (viewModeRef.current === 'profile') {
            renderProfile({
              ctx,
              width,
              height,
              zoom: zoomRef.current,
              pan: panRef.current,
              nowSec,
              stars: starsRef.current,
              currentTelemetry: snap.telemetry,
              telemetryHistory: snap.history,
              fullTrajectory: snap.fullTrajectory,
              projectile: projRef.current,
              showVectors: showVectorsRef.current,
              showAtmosphereLayers: showAtmoRef.current,
              interceptorState: snap.interceptor,
              satelliteDefenseState: snap.satellites,
            });
          } else {
            renderRadar({
              ctx,
              width,
              height,
              zoom: zoomRef.current,
              pan: panRef.current,
              nowSec,
              stars: starsRef.current,
              currentTelemetry: snap.telemetry,
              telemetryHistory: snap.history,
              projectile: projRef.current,
              interceptorState: snap.interceptor,
              satelliteDefenseState: snap.satellites,
            });
          }

          ctx.restore();
        }
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [snapshotRef]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[460px] sm:h-[520px] lg:h-[calc(100vh-210px)] lg:min-h-[480px] rounded-xl overflow-hidden border border-slate-800/90 bg-[#06090F]"
    >
      <canvas
        ref={canvasRef}
        onWheel={handleWheel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
      />

      <CanvasToolbar
        viewMode={viewMode}
        onViewModeChange={onViewModeChange}
        showVectors={showVectors}
        onToggleVectors={onToggleVectors}
        showAtmosphereLayers={showAtmosphereLayers}
        onToggleAtmosphere={onToggleAtmosphere}
        interceptorState={interceptorState}
        satelliteDefenseState={satelliteDefenseState}
        onToggleAutoEngage={onToggleAutoEngage}
        onManualLaunchInterceptor={onManualLaunchInterceptor}
        onTriggerKineticStrike={onTriggerKineticStrike}
        onZoomIn={() => setZoomBoth(zoomRef.current * 1.18)}
        onZoomOut={() => setZoomBoth(zoomRef.current * 0.85)}
        onResetCamera={handleResetCamera}
      />

      <CanvasLegend zoom={zoom} />
    </div>
  );
};
