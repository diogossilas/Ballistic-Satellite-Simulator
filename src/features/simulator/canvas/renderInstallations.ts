import { TelemetryPoint, InterceptorState } from '../../../core/types/physics';
import { ProjectFns, drawTag } from './drawHelpers';

export function drawLaunchSite(
  ctx: CanvasRenderingContext2D,
  proj: ProjectFns,
  telemetry: TelemetryPoint | null,
  mapRangeM: number
) {
  const pad = proj.toGround(0, 0);

  // Base hexagonal discreta
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(pad.x, pad.y, 18, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#0f172a';
  ctx.fill();
  ctx.strokeStyle = '#06b6d4';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Torre de lançamento
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(pad.x - 8, pad.y);
  ctx.lineTo(pad.x - 8, pad.y - 24);
  ctx.lineTo(pad.x - 2, pad.y - 24);
  ctx.stroke();

  // Míssil na rampa antes da decolagem
  const onPad = !telemetry || telemetry.time < 0.4 || telemetry.y < mapRangeM * 0.004;
  if (onPad && telemetry?.phase !== 'destruido') {
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(pad.x - 2.5, pad.y - 22, 5, 19);
    ctx.fillStyle = '#06b6d4';
    ctx.beginPath();
    ctx.moveTo(pad.x - 2.5, pad.y - 22);
    ctx.lineTo(pad.x, pad.y - 29);
    ctx.lineTo(pad.x + 2.5, pad.y - 22);
    ctx.closePath();
    ctx.fill();
  }

  // Pluma de ignição
  if (telemetry && telemetry.time > 0 && telemetry.y < mapRangeM * 0.04) {
    const glow = ctx.createRadialGradient(pad.x, pad.y - 2, 2, pad.x, pad.y - 2, 28);
    glow.addColorStop(0, 'rgba(251, 191, 36, 0.85)');
    glow.addColorStop(0.5, 'rgba(249, 115, 22, 0.35)');
    glow.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pad.x, pad.y - 2, 28, 0, Math.PI * 2);
    ctx.fill();
  }

  drawTag(ctx, 'Base Alpha', pad.x, pad.y + 22, 'rgba(6, 182, 212, 0.65)');
  ctx.restore();
}

export function drawDefenseSite(
  ctx: CanvasRenderingContext2D,
  proj: ProjectFns,
  interceptor: InterceptorState,
  nowSec: number
) {
  const bx = interceptor.battery.x;
  const bz = interceptor.battery.z;
  const base = proj.toGround(bx, bz);

  // Domo de radar semicircular elevado no espaço aéreo
  const radarLeft = proj.toGround(bx - interceptor.battery.radarRangeM * 0.85, bz);
  const domeR = Math.max(46, Math.abs(base.x - radarLeft.x));

  ctx.save();
  const domeGrad = ctx.createRadialGradient(base.x, base.y, 6, base.x, base.y, domeR);
  domeGrad.addColorStop(0, interceptor.battery.autoEngage ? 'rgba(16, 185, 129, 0.14)' : 'rgba(100, 116, 139, 0.08)');
  domeGrad.addColorStop(1, 'rgba(16, 185, 129, 0.01)');
  ctx.fillStyle = domeGrad;
  ctx.beginPath();
  ctx.arc(base.x, base.y, domeR, Math.PI, 0);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = interceptor.battery.autoEngage
    ? 'rgba(16, 185, 129, 0.45)'
    : 'rgba(100, 116, 139, 0.35)';
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(base.x, base.y, domeR, Math.PI, 0);
  ctx.stroke();
  ctx.setLineDash([]);

  // Feixe de varredura giratório do radar
  if (interceptor.battery.autoEngage) {
    const sweepAngle = Math.PI + (Math.sin(nowSec * 1.1) * 0.5 + 0.5) * Math.PI;
    ctx.strokeStyle = 'rgba(52, 211, 153, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(base.x + Math.cos(sweepAngle) * domeR, base.y + Math.sin(sweepAngle) * domeR);
    ctx.stroke();
  }

  // Plataforma da bateria ABM
  ctx.beginPath();
  ctx.ellipse(base.x, base.y, 18, 8, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#052e1e';
  ctx.fill();
  ctx.strokeStyle = '#10b981';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Lançador inclinado
  ctx.strokeStyle = '#6ee7b7';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(base.x, base.y - 2);
  ctx.lineTo(base.x - 10, base.y - 16);
  ctx.stroke();

  drawTag(ctx, 'Defesa ABM', base.x, base.y + 22, 'rgba(16, 185, 129, 0.65)');
  ctx.restore();
}
