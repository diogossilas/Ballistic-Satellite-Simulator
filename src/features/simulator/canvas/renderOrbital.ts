import {
  TelemetryPoint,
  PlanetaryEnvironment,
  ProjectileConfig,
  InterceptorState,
  SatelliteDefenseSystemState,
} from '../../../core/types/physics';
import { StarSeed } from '../../../hooks/useAssetPreloader';
import { drawBackgroundAndStars, drawSatelliteGlyph, drawExplosion, drawTag } from './drawHelpers';

export interface RenderOrbitalParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  zoom: number;
  pan: { x: number; y: number };
  nowSec: number;
  stars: StarSeed[];
  currentTelemetry: TelemetryPoint | null;
  telemetryHistory: TelemetryPoint[];
  fullTrajectory: TelemetryPoint[];
  environment: PlanetaryEnvironment;
  projectile: ProjectileConfig;
  showAtmosphereLayers: boolean;
  interceptorState: InterceptorState;
  satelliteDefenseState: SatelliteDefenseSystemState;
}

export function renderOrbital(params: RenderOrbitalParams) {
  const {
    ctx,
    width,
    height,
    zoom,
    pan,
    nowSec,
    stars,
    currentTelemetry,
    telemetryHistory,
    fullTrajectory,
    environment,
    projectile,
    showAtmosphereLayers,
    interceptorState,
    satelliteDefenseState,
  } = params;

  drawBackgroundAndStars(ctx, width, height, stars, nowSec);

  const mapRangeM = Math.max(20000, projectile.targetRangeKm * 1000);
  const planetRadiusPx = Math.min(width, height) * 0.85 * zoom;
  const cx = width / 2 + pan.x;
  const cy = height * 0.92 + pan.y;

  // Escala angular exagerada em cenários curtos para manter o arco orbital bem visível
  const arcSpanRad = Math.min(Math.PI * 0.56, Math.max(Math.PI * 0.42, mapRangeM / environment.planetRadius));
  const startTheta = -Math.PI / 2 - arcSpanRad / 2;
  const toTheta = (xM: number) => startTheta + (xM / mapRangeM) * arcSpanRad;
  const altScale = (planetRadiusPx * 0.32) / Math.max(mapRangeM * 0.24, 18000);

  if (showAtmosphereLayers) {
    const atmoR = planetRadiusPx + Math.min(100000, mapRangeM * 0.12) * altScale;
    const atmoGrad = ctx.createRadialGradient(cx, cy, planetRadiusPx, cx, cy, atmoR + 28);
    atmoGrad.addColorStop(0, 'rgba(6, 182, 212, 0.32)');
    atmoGrad.addColorStop(0.55, 'rgba(14, 165, 233, 0.1)');
    atmoGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = atmoGrad;
    ctx.beginPath();
    ctx.arc(cx, cy, atmoR + 28, 0, Math.PI * 2);
    ctx.fill();
  }

  // Globo planetário
  const pGrad = ctx.createRadialGradient(cx, cy - planetRadiusPx * 0.7, 30, cx, cy, planetRadiusPx);
  pGrad.addColorStop(0, '#16243A');
  pGrad.addColorStop(0.65, '#0B1320');
  pGrad.addColorStop(1, '#05080F');
  ctx.fillStyle = pGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, planetRadiusPx, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.38)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Arcos dos territórios na curvatura
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#06b6d4';
  ctx.beginPath();
  ctx.arc(cx, cy, planetRadiusPx + 2, toTheta(0), toTheta(mapRangeM * 0.34));
  ctx.stroke();

  ctx.strokeStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(cx, cy, planetRadiusPx + 2, toTheta(mapRangeM * 0.66), toTheta(mapRangeM));
  ctx.stroke();

  const toXY = (xM: number, yM: number) => {
    const th = toTheta(xM);
    const r = planetRadiusPx + yM * altScale;
    return { x: cx + r * Math.cos(th), y: cy + r * Math.sin(th) };
  };

  // Trajetória planejada
  if (fullTrajectory.length > 1) {
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.2)';
    ctx.setLineDash([4, 6]);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    fullTrajectory.forEach((pt, idx) => {
      const p = toXY(pt.x, pt.y);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // Trajetória real
  if (telemetryHistory.length > 1) {
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    telemetryHistory.forEach((pt, idx) => {
      const p = toXY(pt.x, pt.y);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  }

  // Interceptor
  if (interceptorState.history.length > 1) {
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    interceptorState.history.forEach((pt, idx) => {
      const p = toXY(pt.x, pt.y);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  }

  // Satélites Thor
  satelliteDefenseState.satellites.forEach((sat) => {
    const p = toXY(sat.x, sat.altitudeM);
    drawSatelliteGlyph(ctx, p.x, p.y, satelliteDefenseState.retaliationTriggered, 0.85);
  });

  // Varas de Deus
  satelliteDefenseState.rods.forEach((rod) => {
    if (rod.history.length > 1) {
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      ctx.beginPath();
      rod.history.forEach((h, idx) => {
        const p = toXY(h.x, h.y);
        if (idx === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
    }
    const pr = toXY(rod.x, rod.y);
    if (rod.status === 'impacted') {
      drawExplosion(ctx, pr.x, pr.y, 10, nowSec);
    } else {
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Explosão ABM
  if (interceptorState.status === 'intercepted' && interceptorState.targetInterceptPoint) {
    const p = toXY(interceptorState.targetInterceptPoint.x, interceptorState.targetInterceptPoint.y);
    drawExplosion(ctx, p.x, p.y, 16, nowSec);
    drawTag(ctx, 'Interceptado', p.x, p.y - 28, '#ef4444');
  }

  // Míssil ativo
  if (currentTelemetry && currentTelemetry.phase !== 'destruido' && currentTelemetry.phase !== 'pronto') {
    const p = toXY(currentTelemetry.x, currentTelemetry.y);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  const pAlpha = toXY(0, 0);
  const pRep = toXY(mapRangeM, 0);
  drawTag(ctx, 'Alpha', pAlpha.x, pAlpha.y + 18, 'rgba(6, 182, 212, 0.7)');
  drawTag(ctx, 'República Territorial', pRep.x, pRep.y + 18, 'rgba(16, 185, 129, 0.7)');
}
