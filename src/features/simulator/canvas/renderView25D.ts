/**
 * Renderizador 2.5D Principal:
 * - Escala dinâmica ligada ao cenário (fim do "tudo colado no chão")
 * - Dois territórios elevados distintos separados por oceano central
 * - Linha de Kármán e satélites Thor suspensos no topo espacial
 * - Arco balístico amplo, interceptação ABM rápida no ar e Varas de Deus
 */

import {
  TelemetryPoint,
  ProjectileConfig,
  InterceptorState,
  SatelliteDefenseSystemState,
} from '../../../core/types/physics';
import { TerrainMapData } from '../../../data/terrainFeatures';
import { StarSeed } from '../../../hooks/useAssetPreloader';
import {
  drawBackgroundAndStars,
  drawTag,
  drawSatelliteGlyph,
  drawExplosion,
  ProjectFns,
} from './drawHelpers';
import { drawLaunchSite, drawDefenseSite } from './renderInstallations';

export interface Render25DParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  zoom: number;
  pan: { x: number; y: number };
  nowSec: number;
  stars: StarSeed[];
  terrain: TerrainMapData;
  currentTelemetry: TelemetryPoint | null;
  telemetryHistory: TelemetryPoint[];
  fullTrajectory: TelemetryPoint[];
  projectile: ProjectileConfig;
  showAtmosphereLayers: boolean;
  interceptorState: InterceptorState;
  satelliteDefenseState: SatelliteDefenseSystemState;
}

export function renderView25D(params: Render25DParams) {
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
    showAtmosphereLayers,
    interceptorState,
    satelliteDefenseState,
  } = params;

  drawBackgroundAndStars(ctx, width, height, stars, nowSec);

  // Escala dinâmica: sempre enquadra os dois territórios E a órbita dos satélites com folga vertical
  const mapRangeM = Math.max(20000, projectile.targetRangeKm * 1000);
  const plannedMaxAlt = fullTrajectory.length
    ? Math.max(...fullTrajectory.map((p) => p.y))
    : mapRangeM * 0.14;
  const satMaxAlt = satelliteDefenseState.satellites.length
    ? Math.max(...satelliteDefenseState.satellites.map((s) => s.altitudeM))
    : mapRangeM * 0.22;
  const maxSkyAltM = Math.max(plannedMaxAlt * 1.45, satMaxAlt * 1.24, 18000);

  const usableW = width * 0.8 * zoom;
  const usableH = height * 0.67 * zoom;
  const originX = width * 0.1 + pan.x;
  const groundY = height * 0.81 + pan.y;

  const scaleX = usableW / mapRangeM;
  const scaleY = usableH / maxSkyAltM;
  const tiltY = 0.24;

  const proj: ProjectFns = {
    toScreen: (xM, yM, zM = 0) => ({
      x: originX + xM * scaleX,
      y: groundY + zM * scaleX * tiltY - yM * scaleY,
    }),
    toGround: (xM, zM = 0) => ({
      x: originX + xM * scaleX,
      y: groundY + zM * scaleX * tiltY,
    }),
  };

  // 1. Camada atmosférica e Linha de Kármán (100 km ou proporcional em cenários curtos)
  const karmanAltM = Math.min(100000, maxSkyAltM * 0.42);
  if (showAtmosphereLayers) {
    const kY = proj.toScreen(0, karmanAltM, 0).y;
    const atmoGrad = ctx.createLinearGradient(0, kY, 0, groundY);
    atmoGrad.addColorStop(0, 'rgba(6, 182, 212, 0)');
    atmoGrad.addColorStop(0.55, 'rgba(14, 165, 233, 0.08)');
    atmoGrad.addColorStop(1, 'rgba(6, 182, 212, 0.18)');
    ctx.fillStyle = atmoGrad;
    ctx.fillRect(0, Math.max(0, kY - 12), width, Math.max(0, groundY - kY + 12));

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(originX - 24, kY);
    ctx.lineTo(originX + usableW + 24, kY);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.font = '500 10px "JetBrains Mono", monospace';
    ctx.fillStyle = 'rgba(125, 211, 252, 0.72)';
    ctx.textAlign = 'left';
    ctx.fillText(
      `Espaço / Linha de Kármán (${Math.round(karmanAltM / 1000)} km)`,
      originX,
      kY - 7
    );
  }

  // 2. Superfície em dois blocos territoriais elevados + oceano central
  const slabDepth = Math.max(26, Math.min(44, height * 0.055));
  const halfPersp = Math.max(32, Math.min(62, height * 0.078));

  const alphaEndX = originX + usableW * 0.34;
  const omegaStartX = originX + usableW * 0.66;
  const leftEdge = originX - usableW * 0.06;
  const rightEdge = originX + usableW * 1.06;

  // Oceano central
  const oceanGrad = ctx.createLinearGradient(0, groundY - halfPersp * 0.45, 0, groundY + halfPersp);
  oceanGrad.addColorStop(0, '#091B30');
  oceanGrad.addColorStop(1, '#05101D');
  ctx.fillStyle = oceanGrad;
  ctx.beginPath();
  ctx.moveTo(alphaEndX - 18, groundY - halfPersp * 0.42);
  ctx.lineTo(omegaStartX + 18, groundY - halfPersp * 0.42);
  ctx.lineTo(omegaStartX + 8, groundY + halfPersp * 0.75);
  ctx.lineTo(alphaEndX - 8, groundY + halfPersp * 0.75);
  ctx.closePath();
  ctx.fill();

  // Ondas / grade marítima sutil
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 1; i <= 3; i++) {
    const wy = groundY - halfPersp * 0.25 + i * (halfPersp * 0.22);
    ctx.beginPath();
    ctx.moveTo(alphaEndX + 8, wy);
    ctx.lineTo(omegaStartX - 8, wy);
    ctx.stroke();
  }

  // Fronteira marítima central
  const midX = (alphaEndX + omegaStartX) / 2;
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.3)';
  ctx.setLineDash([4, 5]);
  ctx.beginPath();
  ctx.moveTo(midX, groundY - halfPersp * 0.42);
  ctx.lineTo(midX, groundY + halfPersp * 0.75);
  ctx.stroke();
  ctx.setLineDash([]);

  // Bloco Territorial 1: Federação Alpha (esquerda)
  ctx.fillStyle = '#0F1C2E';
  ctx.strokeStyle = 'rgba(6, 182, 212, 0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(leftEdge, groundY - halfPersp * 0.45);
  ctx.lineTo(alphaEndX - 10, groundY - halfPersp * 0.45);
  ctx.lineTo(alphaEndX + 6, groundY + halfPersp * 0.55);
  ctx.lineTo(leftEdge, groundY + halfPersp * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lateral em relevo do continente Alpha
  ctx.fillStyle = '#09121E';
  ctx.beginPath();
  ctx.moveTo(leftEdge, groundY + halfPersp * 0.55);
  ctx.lineTo(alphaEndX + 6, groundY + halfPersp * 0.55);
  ctx.lineTo(alphaEndX + 6, groundY + halfPersp * 0.55 + slabDepth * 0.45);
  ctx.lineTo(leftEdge, groundY + halfPersp * 0.55 + slabDepth * 0.45);
  ctx.closePath();
  ctx.fill();

  // Bloco Territorial 2: República Territorial (direita)
  ctx.fillStyle = '#0E201D';
  ctx.strokeStyle = 'rgba(16, 185, 129, 0.5)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(omegaStartX + 10, groundY - halfPersp * 0.45);
  ctx.lineTo(rightEdge, groundY - halfPersp * 0.45);
  ctx.lineTo(rightEdge, groundY + halfPersp * 0.55);
  ctx.lineTo(omegaStartX - 6, groundY + halfPersp * 0.55);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Lateral em relevo da República Territorial
  ctx.fillStyle = '#071210';
  ctx.beginPath();
  ctx.moveTo(omegaStartX - 6, groundY + halfPersp * 0.55);
  ctx.lineTo(rightEdge, groundY + halfPersp * 0.55);
  ctx.lineTo(rightEdge, groundY + halfPersp * 0.55 + slabDepth * 0.45);
  ctx.lineTo(omegaStartX - 6, groundY + halfPersp * 0.55 + slabDepth * 0.45);
  ctx.closePath();
  ctx.fill();

  // Silhuetas de relevo/montanhas proporcionais (dão escala real aos territórios)
  const mountainH = Math.min(34, height * 0.052);
  const drawRidge = (cx: number, by: number, w: number, h: number, col: string) => {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(cx - w / 2, by);
    ctx.lineTo(cx - w * 0.12, by - h);
    ctx.lineTo(cx + w * 0.16, by - h * 0.65);
    ctx.lineTo(cx + w / 2, by);
    ctx.closePath();
    ctx.fill();
  };
  drawRidge(originX + usableW * 0.14, groundY - 4, 70, mountainH, 'rgba(30, 58, 95, 0.55)');
  drawRidge(originX + usableW * 0.24, groundY - 2, 54, mountainH * 0.72, 'rgba(30, 58, 95, 0.45)');
  drawRidge(originX + usableW * 0.76, groundY - 3, 66, mountainH * 0.88, 'rgba(6, 78, 59, 0.5)');
  drawRidge(originX + usableW * 0.92, groundY - 2, 58, mountainH * 0.65, 'rgba(6, 78, 59, 0.45)');

  // Rótulos discretos dos territórios
  ctx.font = '600 11px "Outfit", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(103, 232, 249, 0.88)';
  ctx.fillText('Federação Alpha', (originX + alphaEndX) / 2, groundY + halfPersp * 0.55 + 14);
  ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
  ctx.fillText('Oceano Central', midX, groundY + halfPersp * 0.55 + 14);
  ctx.fillStyle = 'rgba(110, 231, 183, 0.88)';
  ctx.fillText('República Territorial', (omegaStartX + rightEdge - usableW * 0.04) / 2, groundY + halfPersp * 0.55 + 14);

  // 3. Arco balístico planejado (visível antes mesmo do disparo)
  if (fullTrajectory.length > 1) {
    ctx.save();
    ctx.beginPath();
    const step = Math.max(1, Math.floor(fullTrajectory.length / 90));
    for (let i = 0; i < fullTrajectory.length; i += step) {
      const pt = proj.toScreen(fullTrajectory[i].x, fullTrajectory[i].y, 0);
      if (i === 0) ctx.moveTo(pt.x, pt.y);
      else ctx.lineTo(pt.x, pt.y);
    }
    const last = fullTrajectory[fullTrajectory.length - 1];
    const lp = proj.toScreen(last.x, last.y, 0);
    ctx.lineTo(lp.x, lp.y);
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.22)';
    ctx.setLineDash([5, 6]);
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();
  }

  // 4. Instalações principais
  drawLaunchSite(ctx, proj, currentTelemetry, mapRangeM);
  drawDefenseSite(ctx, proj, interceptorState, nowSec);

  // Marcador do alvo no território direito
  const targetPt = proj.toGround(mapRangeM, 0);
  ctx.strokeStyle = 'rgba(245, 158, 11, 0.85)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(targetPt.x, targetPt.y, 13, 5.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(targetPt.x, targetPt.y, 2.5, 0, Math.PI * 2);
  ctx.fillStyle = '#f59e0b';
  ctx.fill();

  // 5. Constelação orbital de satélites Thor suspensos no topo
  const sats = satelliteDefenseState.satellites;
  if (sats.length > 0) {
    // Linha de órbita
    ctx.strokeStyle = 'rgba(245, 158, 11, 0.2)';
    ctx.setLineDash([3, 7]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    const orbitY = proj.toScreen(0, sats[0].altitudeM, 0).y;
    ctx.moveTo(originX - 20, orbitY);
    ctx.lineTo(originX + usableW + 20, orbitY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Enlaces laser entre satélites
    ctx.strokeStyle = 'rgba(251, 191, 36, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    sats.forEach((sat, idx) => {
      const p = proj.toScreen(sat.x, sat.altitudeM, sat.z);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();

    sats.forEach((sat, idx) => {
      const p = proj.toScreen(sat.x, sat.altitudeM, sat.z);
      const isRetaliating = satelliteDefenseState.retaliationTriggered;
      drawSatelliteGlyph(ctx, p.x, p.y, isRetaliating, 1);
      if (idx === 0 || idx === sats.length - 1 || zoom >= 1.1) {
        ctx.font = '500 9.5px "JetBrains Mono", monospace';
        ctx.fillStyle = isRetaliating ? '#fcd34d' : 'rgba(226, 232, 240, 0.72)';
        ctx.textAlign = 'center';
        ctx.fillText(sat.name, p.x, p.y - 16);
      }
    });
  }

  // 6. Trajetória real do míssil atacante
  if (telemetryHistory.length > 1) {
    ctx.save();
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 2.6;
    ctx.shadowColor = 'rgba(6, 182, 212, 0.55)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    telemetryHistory.forEach((pt, idx) => {
      const p = proj.toScreen(pt.x, pt.y, pt.lateralDeviation);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    ctx.restore();
  }

  // 7. Trajetória e feixe de travamento do interceptor ABM
  if (interceptorState.history.length > 1) {
    ctx.save();
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2.6;
    ctx.shadowColor = 'rgba(16, 185, 129, 0.6)';
    ctx.shadowBlur = 8;
    ctx.beginPath();
    interceptorState.history.forEach((pt, idx) => {
      const p = proj.toScreen(pt.x, pt.y, pt.z);
      if (idx === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    });
    ctx.stroke();
    ctx.restore();
  }

  if (
    currentTelemetry &&
    currentTelemetry.phase !== 'destruido' &&
    (interceptorState.status === 'launched' || interceptorState.status === 'tracking')
  ) {
    const pBat = proj.toGround(interceptorState.battery.x, interceptorState.battery.z);
    const pMis = proj.toScreen(currentTelemetry.x, currentTelemetry.y, currentTelemetry.lateralDeviation);
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.42)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pBat.x, pBat.y);
    ctx.lineTo(pMis.x, pMis.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // 8. Míssil atacante ativo
  if (currentTelemetry && currentTelemetry.phase !== 'destruido' && currentTelemetry.phase !== 'pronto') {
    const pm = proj.toScreen(currentTelemetry.x, currentTelemetry.y, currentTelemetry.lateralDeviation);
    const pg = proj.toGround(currentTelemetry.x, currentTelemetry.lateralDeviation);

    // Linha guia vertical de altitude
    ctx.strokeStyle = 'rgba(6, 182, 212, 0.35)';
    ctx.setLineDash([2, 3]);
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pg.x, pg.y);
    ctx.lineTo(pm.x, pm.y);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#06b6d4';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pm.x, pm.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    drawTag(ctx, `${(currentTelemetry.y / 1000).toFixed(0)} km`, pm.x + 12, pm.y - 16, 'rgba(6, 182, 212, 0.7)', 'left');
  }

  // 9. Interceptor ABM ativo
  if (
    interceptorState.currentPoint &&
    (interceptorState.status === 'launched' || interceptorState.status === 'tracking')
  ) {
    const pi = proj.toScreen(
      interceptorState.currentPoint.x,
      interceptorState.currentPoint.y,
      interceptorState.currentPoint.z
    );
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pi.x, pi.y, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }

  // 10. Explosão de interceptação no céu / espaço
  if (interceptorState.status === 'intercepted' && interceptorState.targetInterceptPoint) {
    const ip = proj.toScreen(
      interceptorState.targetInterceptPoint.x,
      interceptorState.targetInterceptPoint.y,
      interceptorState.targetInterceptPoint.z
    );
    drawExplosion(ctx, ip.x, ip.y, 20, nowSec);
    drawTag(ctx, 'Interceptado no espaço', ip.x, ip.y - 40, '#ef4444');
  }

  // 11. Retaliação orbital: Varas de Deus
  satelliteDefenseState.rods.forEach((rod) => {
    const pr = proj.toScreen(rod.x, rod.y, rod.z);
    const pg = proj.toGround(rod.x, rod.z);

    if (rod.history.length > 1) {
      ctx.save();
      ctx.strokeStyle = 'rgba(249, 115, 22, 0.85)';
      ctx.lineWidth = 2.4;
      ctx.shadowColor = 'rgba(249, 115, 22, 0.6)';
      ctx.shadowBlur = 7;
      ctx.beginPath();
      rod.history.forEach((h, idx) => {
        const hp = proj.toScreen(h.x, h.y, h.z);
        if (idx === 0) ctx.moveTo(hp.x, hp.y);
        else ctx.lineTo(hp.x, hp.y);
      });
      ctx.stroke();
      ctx.restore();
    }

    if (rod.status === 'impacted') {
      drawExplosion(ctx, pg.x, pg.y, 12, nowSec);
      ctx.beginPath();
      ctx.ellipse(pg.x, pg.y, 16, 6, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.25)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.75)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    } else {
      ctx.fillStyle = '#fff7ed';
      ctx.strokeStyle = '#f97316';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(pr.x, pr.y, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  });
}
