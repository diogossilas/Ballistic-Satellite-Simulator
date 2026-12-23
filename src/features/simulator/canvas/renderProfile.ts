import {
  TelemetryPoint,
  ProjectileConfig,
  InterceptorState,
  SatelliteDefenseSystemState,
} from '../../../core/types/physics';
import { StarSeed } from '../../../hooks/useAssetPreloader';
import { drawBackgroundAndStars, drawSatelliteGlyph, drawExplosion, drawTag } from './drawHelpers';

export interface RenderProfileParams {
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
  projectile: ProjectileConfig;
  showVectors: boolean;
  showAtmosphereLayers: boolean;
  interceptorState: InterceptorState;
  satelliteDefenseState: SatelliteDefenseSystemState;
}

export function renderProfile(params: RenderProfileParams) {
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
    projectile,
    showVectors,
    showAtmosphereLayers,
    interceptorState,
    satelliteDefenseState,
  } = params;

  drawBackgroundAndStars(ctx, width, height, stars, nowSec);

  const pad = { left: 64, right: 32, top: 64, bottom: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxRangeM = Math.max(20000, projectile.targetRangeKm * 1000) * 1.06;
  const satMax = satelliteDefenseState.satellites.length
    ? Math.max(...satelliteDefenseState.satellites.map((s) => s.altitudeM))
    : 200000;
  const trajMax = fullTrajectory.length ? Math.max(...fullTrajectory.map((p) => p.y)) : satMax * 0.6;
  const maxAltM = Math.max(satMax * 1.18, trajMax * 1.28, 18000);

  const xToPx = (xM: number) => pad.left + (xM / maxRangeM) * plotW * zoom + pan.x;
  const yToPx = (yM: number) => pad.top + plotH - (yM / maxAltM) * plotH * zoom + pan.y;

  // Grade
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.7)';
  ctx.lineWidth = 1;
  ctx.font = '500 10px "JetBrains Mono", monospace';

  for (let i = 0; i <= 5; i++) {
    const a = (maxAltM / 5) * i;
    const y = yToPx(a);
    ctx.beginPath();
    ctx.moveTo(pad.left, y);
    ctx.lineTo(width - pad.right, y);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'right';
    ctx.fillText(`${(a / 1000).toFixed(0)} km`, pad.left - 8, y + 3);
  }

  for (let i = 0; i <= 5; i++) {
    const r = (maxRangeM / 5) * i;
    const x = xToPx(r);
    ctx.beginPath();
    ctx.moveTo(x, pad.top);
    ctx.lineTo(x, pad.top + plotH);
    ctx.stroke();
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.fillText(`${(r / 1000).toFixed(0)} km`, x, pad.top + plotH + 18);
  }

  if (showAtmosphereLayers) {
    const kY = yToPx(Math.min(100000, maxAltM * 0.42));
    ctx.fillStyle = 'rgba(6, 182, 212, 0.08)';
    ctx.fillRect(pad.left, kY, plotW, Math.max(0, yToPx(0) - kY));
  }

  // Linha do solo
  const gY = yToPx(0);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad.left, gY);
  ctx.lineTo(width - pad.right, gY);
  ctx.stroke();

  // Arco planejado
  if (fullTrajectory.length > 1) {
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.25)';
    ctx.setLineDash([4, 5]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    fullTrajectory.forEach((pt, idx) => {
      const px = xToPx(pt.x);
      const py = yToPx(pt.y);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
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
      const px = xToPx(pt.x);
      const py = yToPx(pt.y);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }

  // Interceptor
  if (interceptorState.history.length > 1) {
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    interceptorState.history.forEach((pt, idx) => {
      const px = xToPx(pt.x);
      const py = yToPx(pt.y);
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.stroke();
  }

  // Satélites & Varas de Deus
  satelliteDefenseState.satellites.forEach((sat) => {
    drawSatelliteGlyph(ctx, xToPx(sat.x), yToPx(sat.altitudeM), satelliteDefenseState.retaliationTriggered, 0.85);
  });

  satelliteDefenseState.rods.forEach((rod) => {
    if (rod.history.length > 1) {
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      ctx.beginPath();
      rod.history.forEach((h, idx) => {
        const px = xToPx(h.x);
        const py = yToPx(h.y);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }
    if (rod.status === 'impacted') {
      drawExplosion(ctx, xToPx(rod.x), gY, 10, nowSec);
    }
  });

  // Vetores físicos
  if (currentTelemetry && currentTelemetry.phase !== 'destruido' && currentTelemetry.phase !== 'pronto') {
    const cx = xToPx(currentTelemetry.x);
    const cy = yToPx(currentTelemetry.y);
    if (showVectors) {
      const vAng = Math.atan2(currentTelemetry.vy, currentTelemetry.vx);
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(vAng) * 34, cy - Math.sin(vAng) * 34);
      ctx.stroke();
    }
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  if (interceptorState.status === 'intercepted' && interceptorState.targetInterceptPoint) {
    const ip = interceptorState.targetInterceptPoint;
    drawExplosion(ctx, xToPx(ip.x), yToPx(ip.y), 16, nowSec);
    drawTag(ctx, 'Interceptado', xToPx(ip.x), yToPx(ip.y) - 28, '#ef4444');
  }
}
