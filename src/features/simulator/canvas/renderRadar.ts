import {
  TelemetryPoint,
  ProjectileConfig,
  InterceptorState,
  SatelliteDefenseSystemState,
} from '../../../core/types/physics';
import { StarSeed } from '../../../hooks/useAssetPreloader';
import { drawBackgroundAndStars, drawExplosion, drawTag } from './drawHelpers';

export interface RenderRadarParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  zoom: number;
  pan: { x: number; y: number };
  nowSec: number;
  stars: StarSeed[];
  currentTelemetry: TelemetryPoint | null;
  telemetryHistory: TelemetryPoint[];
  projectile: ProjectileConfig;
  interceptorState: InterceptorState;
  satelliteDefenseState: SatelliteDefenseSystemState;
}

export function renderRadar(params: RenderRadarParams) {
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
    projectile,
    interceptorState,
    satelliteDefenseState,
  } = params;

  drawBackgroundAndStars(ctx, width, height, stars, nowSec);

  const cx = width / 2 + pan.x;
  const cy = height / 2 + pan.y;
  const radius = Math.min(width, height) * 0.39 * zoom;
  const maxRangeM = Math.max(20000, projectile.targetRangeKm * 1000);
  const scale = (radius * 1.8) / maxRangeM;

  // Anéis concêntricos
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.22)';
  ctx.lineWidth = 1;
  [0.25, 0.5, 0.75, 1].forEach((f) => {
    ctx.beginPath();
    ctx.arc(cx, cy, radius * f, 0, Math.PI * 2);
    ctx.stroke();
  });

  // Varredura suave
  const sweep = (nowSec * 0.9) % (Math.PI * 2);
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(sweep) * radius, cy + Math.sin(sweep) * radius);
  ctx.stroke();

  const toXY = (xM: number, zM: number) => ({
    x: cx + (xM - maxRangeM / 2) * scale,
    y: cy + zM * scale,
  });

  // Trajetória míssil
  if (telemetryHistory.length > 1) {
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    telemetryHistory.forEach((pt, idx) => {
      const p = toXY(pt.x, pt.lateralDeviation);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  }

  // Trajetória interceptor
  if (interceptorState.history.length > 1) {
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    interceptorState.history.forEach((pt, idx) => {
      const p = toXY(pt.x, pt.z);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
  }

  // Bases
  const pA = toXY(0, 0);
  const pB = toXY(interceptorState.battery.x, interceptorState.battery.z);
  ctx.fillStyle = '#06b6d4';
  ctx.beginPath();
  ctx.arc(pA.x, pA.y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  drawTag(ctx, 'Alpha', pA.x, pA.y + 16, 'rgba(6, 182, 212, 0.7)');

  ctx.fillStyle = '#10b981';
  ctx.beginPath();
  ctx.arc(pB.x, pB.y, 4.5, 0, Math.PI * 2);
  ctx.fill();
  drawTag(ctx, 'ABM', pB.x, pB.y + 16, 'rgba(16, 185, 129, 0.7)');

  // Satélites & impactos
  satelliteDefenseState.satellites.forEach((sat) => {
    const ps = toXY(sat.x, sat.z);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(ps.x, ps.y, 3.5, 0, Math.PI * 2);
    ctx.fill();
  });

  satelliteDefenseState.rods.forEach((rod) => {
    const pr = toXY(rod.x, rod.z);
    if (rod.status === 'impacted') {
      drawExplosion(ctx, pr.x, pr.y, 9, nowSec);
    } else {
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  if (interceptorState.status === 'intercepted' && interceptorState.targetInterceptPoint) {
    const ip = toXY(interceptorState.targetInterceptPoint.x, interceptorState.targetInterceptPoint.z);
    drawExplosion(ctx, ip.x, ip.y, 14, nowSec);
  } else if (currentTelemetry && currentTelemetry.phase !== 'pronto') {
    const pm = toXY(currentTelemetry.x, currentTelemetry.lateralDeviation);
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pm.x, pm.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
}
