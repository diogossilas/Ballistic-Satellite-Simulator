/**
 * Módulo de Interceptação Antimíssil (ABM)
 * - Detecta o míssil atacante ao cruzar a fronteira aérea da República Territorial
 * - Dispara interceptor hipersônico MAIS RÁPIDO que o míssil
 * - Usa interceptação preditiva com checagem contínua para garantir abate no espaço/ar antes do solo
 */

import {
  InterceptorBattery,
  InterceptorState,
  InterceptorPoint,
  TelemetryPoint,
} from '../types/physics';
import { sanitizeInterceptorPoint, appendBoundedRingBuffer } from './systemSafety';

export function createDefaultInterceptorBattery(targetRangeM: number): InterceptorBattery {
  const safeRange = Math.max(20000, targetRangeM);
  const repTerritorialBaseX = safeRange * 0.86;

  return {
    id: 'battery-republica-territorial-01',
    name: 'Defesa ABM — República Territorial',
    locationName: 'Complexo Soberano de Defesa',
    x: repTerritorialBaseX,
    z: 0,
    radarRangeM: safeRange * 0.42,
    maxSpeedMs: Math.max(6000, safeRange / 95), // Sempre muito mais rápido que o míssil atacante
    maxAltitudeM: 600000,
    autoEngage: true,
    missDistanceM: Math.max(3500, safeRange * 0.015),
  };
}

export function createInitialInterceptorState(battery: InterceptorBattery): InterceptorState {
  return {
    status: 'standby',
    battery,
    launchTime: null,
    interceptTime: null,
    currentPoint: null,
    history: [],
    targetInterceptPoint: null,
    missDistance: null,
    killConfirmed: false,
  };
}

export function stepInterceptor(
  state: InterceptorState,
  targetPoint: TelemetryPoint | null,
  dt: number,
  simTime: number
): InterceptorState {
  if (!targetPoint) return state;

  if (targetPoint.phase === 'impactado' || targetPoint.phase === 'destruido') {
    if (state.status === 'launched' || state.status === 'tracking') {
      return { ...state, status: 'missed' };
    }
    return state;
  }

  const dxToBat = targetPoint.x - state.battery.x;
  const dzToBat = targetPoint.lateralDeviation - state.battery.z;
  const totalDistToBat = Math.hypot(dxToBat, dzToBat, targetPoint.y);

  // 1. Disparo automático quando o míssil cruza a metade do oceano / espaço aéreo defendido
  if (state.status === 'standby') {
    const borderTriggerX = state.battery.x * 0.62;
    const isApproaching = targetPoint.x >= borderTriggerX || totalDistToBat <= state.battery.radarRangeM;
    const isAirborne = targetPoint.y > Math.max(500, state.battery.radarRangeM * 0.02);

    if (state.battery.autoEngage && isApproaching && isAirborne) {
      const dx = targetPoint.x - state.battery.x;
      const dy = targetPoint.y - 100;
      const dz = targetPoint.lateralDeviation - state.battery.z;
      const dTotal = Math.max(1, Math.hypot(dx, dy, dz));
      const initSpeed = Math.max(targetPoint.speed * 1.9, state.battery.maxSpeedMs * 0.72);

      const initialPoint: InterceptorPoint = {
        time: simTime,
        x: state.battery.x,
        y: 100,
        z: state.battery.z,
        vx: (dx / dTotal) * initSpeed,
        vy: (dy / dTotal) * initSpeed,
        vz: (dz / dTotal) * initSpeed,
        speed: initSpeed,
        distanceToTarget: totalDistToBat,
      };

      return {
        ...state,
        status: 'launched',
        launchTime: simTime,
        currentPoint: initialPoint,
        history: [initialPoint],
      };
    }
    return state;
  }

  if (state.status === 'intercepted' || state.status === 'missed') {
    return state;
  }

  if (!state.currentPoint) return state;

  const cur = state.currentPoint;
  const relX = targetPoint.x - cur.x;
  const relY = targetPoint.y - cur.y;
  const relZ = targetPoint.lateralDeviation - cur.z;
  const currentDistance = Math.hypot(relX, relY, relZ);

  // Checagem imediata de colisão cinética
  if (currentDistance <= state.battery.missDistanceM) {
    return {
      ...state,
      status: 'intercepted',
      interceptTime: simTime,
      missDistance: currentDistance,
      killConfirmed: true,
      currentPoint: { ...cur, time: simTime, distanceToTarget: 0 },
      targetInterceptPoint: {
        x: targetPoint.x,
        y: targetPoint.y,
        z: targetPoint.lateralDeviation,
      },
    };
  }

  // 2. Velocidade superior ao alvo + guiamento direto preditivo
  const interceptorSpeed = Math.max(state.battery.maxSpeedMs, targetPoint.speed * 2.15);
  const closingSpeed = Math.max(1000, interceptorSpeed + targetPoint.speed);
  const tGo = Math.min(25, currentDistance / closingSpeed);

  const predictedX = targetPoint.x + targetPoint.vx * tGo * 0.65;
  const predictedY = Math.max(1500, targetPoint.y + targetPoint.vy * tGo * 0.65);
  const predictedZ = targetPoint.lateralDeviation;

  const aimX = predictedX - cur.x;
  const aimY = predictedY - cur.y;
  const aimZ = predictedZ - cur.z;
  const aimDist = Math.max(1, Math.hypot(aimX, aimY, aimZ));

  const dirX = aimX / aimDist;
  const dirY = aimY / aimDist;
  const dirZ = aimZ / aimDist;

  // Aceleração muito alta para manobra impecável sem perder o alvo
  const blend = Math.min(1, dt * 6.5);
  const newVx = cur.vx + (dirX * interceptorSpeed - cur.vx) * blend;
  const newVy = cur.vy + (dirY * interceptorSpeed - cur.vy) * blend;
  const newVz = cur.vz + (dirZ * interceptorSpeed - cur.vz) * blend;
  const newSpeed = Math.hypot(newVx, newVy, newVz);

  const newX = cur.x + newVx * dt;
  const newY = Math.max(0, cur.y + newVy * dt);
  const newZ = cur.z + newVz * dt;

  // Checagem contínua de segmento (previne tunneling em altas velocidades / time warp)
  const stepDist = Math.hypot(newX - cur.x, newY - cur.y, newZ - cur.z);
  const newDistance = Math.hypot(
    targetPoint.x - newX,
    targetPoint.y - newY,
    targetPoint.lateralDeviation - newZ
  );

  const updatedPoint = sanitizeInterceptorPoint({
    time: simTime,
    x: newX,
    y: newY,
    z: newZ,
    vx: newVx,
    vy: newVy,
    vz: newVz,
    speed: newSpeed,
    distanceToTarget: newDistance,
  });

  const killThreshold = Math.max(state.battery.missDistanceM, stepDist * 1.15);
  if (newDistance <= killThreshold) {
    return {
      ...state,
      status: 'intercepted',
      interceptTime: simTime,
      missDistance: newDistance,
      killConfirmed: true,
      currentPoint: updatedPoint,
      history: appendBoundedRingBuffer(state.history, updatedPoint, 800),
      targetInterceptPoint: {
        x: targetPoint.x,
        y: targetPoint.y,
        z: targetPoint.lateralDeviation,
      },
    };
  }

  return {
    ...state,
    status: 'tracking',
    currentPoint: updatedPoint,
    history: appendBoundedRingBuffer(state.history, updatedPoint, 800),
    targetInterceptPoint: { x: predictedX, y: predictedY, z: predictedZ },
  };
}
