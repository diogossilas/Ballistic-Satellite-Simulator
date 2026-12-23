/**
 * Módulo de Satélites de Defesa Orbital (Constelação Thor — "Varas de Deus")
 * - Posicionados em órbita alta claramente acima da Linha de Kármán
 * - Escalam proporcionalmente ao alcance do cenário atual
 * - Após interceptação no céu, disparam hastes cinéticas rápidas sobre o território Alpha
 */

import {
  OrbitalSatellite,
  KineticRod,
  SatelliteDefenseSystemState,
  TelemetryPoint,
  PlanetaryEnvironment,
  InterceptorState,
} from '../types/physics';
import { CONSTANTS } from './constants';
import { getAtmosphericState, calculateDynamicCd, calculateDragForce } from './atmosphere';
import { appendBoundedRingBuffer, sanitizeKineticRod } from './systemSafety';

export function createDefaultSatelliteConstellation(targetRangeM: number): OrbitalSatellite[] {
  const safeRange = Math.max(20000, targetRangeM);
  const orbitAltBase = Math.min(460000, Math.max(safeRange * 0.22, 18000));

  return [
    {
      id: 'sat-thor-01',
      name: 'Thor I',
      code: 'THOR-1',
      type: 'rods_from_god',
      status: 'orbiting',
      altitudeM: orbitAltBase * 0.96,
      x: safeRange * 0.14,
      z: -safeRange * 0.025,
      orbitalSpeedMs: 7660,
      assignedRegion: 'enemy_territory',
      rodsLoaded: 2,
      rodsLaunched: 0,
      description: 'Satélite orbital sobre a Plataforma Alpha.',
    },
    {
      id: 'sat-thor-02',
      name: 'Thor II',
      code: 'THOR-2',
      type: 'rods_from_god',
      status: 'orbiting',
      altitudeM: orbitAltBase * 1.05,
      x: safeRange * 0.34,
      z: safeRange * 0.02,
      orbitalSpeedMs: 7650,
      assignedRegion: 'enemy_territory',
      rodsLoaded: 2,
      rodsLaunched: 0,
      description: 'Satélite de vigilância e retaliação sobre a costa Alpha.',
    },
    {
      id: 'sat-thor-03',
      name: 'Thor III',
      code: 'THOR-3',
      type: 'rods_from_god',
      status: 'orbiting',
      altitudeM: orbitAltBase * 1.02,
      x: safeRange * 0.56,
      z: -safeRange * 0.015,
      orbitalSpeedMs: 7670,
      assignedRegion: 'enemy_territory',
      rodsLoaded: 2,
      rodsLaunched: 0,
      description: 'Satélite de enlace central acima do oceano.',
    },
    {
      id: 'sat-thor-04',
      name: 'Thor IV',
      code: 'THOR-4',
      type: 'rods_from_god',
      status: 'orbiting',
      altitudeM: orbitAltBase * 0.98,
      x: safeRange * 0.78,
      z: safeRange * 0.02,
      orbitalSpeedMs: 7640,
      assignedRegion: 'enemy_territory',
      rodsLoaded: 2,
      rodsLaunched: 0,
      description: 'Satélite de defesa espacial sobre a República Territorial.',
    },
  ];
}

export function createInitialSatelliteDefenseState(targetRangeM: number): SatelliteDefenseSystemState {
  return {
    satellites: createDefaultSatelliteConstellation(targetRangeM),
    rods: [],
    retaliationTriggered: false,
    retaliationTriggerTime: null,
    totalRodsImpacted: 0,
    totalKineticDamageJoules: 0,
  };
}

export function triggerKineticBombardment(
  state: SatelliteDefenseSystemState,
  simTime: number,
  targetRangeKm: number
): SatelliteDefenseSystemState {
  if (state.retaliationTriggered) return state;

  const safeRangeM = Math.max(20000, targetRangeKm * 1000);
  const targets = [
    { name: 'Base Alpha-1', x: safeRangeM * 0.03, z: -safeRangeM * 0.01 },
    { name: 'Silos Alpha', x: safeRangeM * 0.14, z: safeRangeM * 0.02 },
    { name: 'Comando Alpha', x: safeRangeM * 0.24, z: -safeRangeM * 0.015 },
    { name: 'Radar Costeiro', x: safeRangeM * 0.31, z: safeRangeM * 0.01 },
  ];

  const newRods: KineticRod[] = [];
  const updatedSatellites = state.satellites.map((sat, idx) => {
    if (sat.rodsLoaded <= 0) return sat;
    const target = targets[idx % targets.length];
    const dx = target.x - sat.x;
    const dy = -sat.altitudeM;
    const dz = target.z - sat.z;
    const dist = Math.max(1, Math.hypot(dx, dy, dz));
    const launchSpeed = Math.max(4200, sat.altitudeM / 38);

    const rod: KineticRod = {
      id: `rod-${sat.id}-${idx}`,
      satelliteId: sat.id,
      satelliteName: sat.name,
      releaseTime: simTime,
      x: sat.x,
      y: sat.altitudeM,
      z: sat.z,
      vx: (dx / dist) * launchSpeed,
      vy: (dy / dist) * launchSpeed,
      vz: (dz / dist) * launchSpeed,
      speed: launchSpeed,
      mach: launchSpeed / 340,
      massKg: 9000,
      targetX: target.x,
      targetZ: target.z,
      targetName: target.name,
      status: 'falling',
      blastRadiusKm: Math.max(10, targetRangeKm * 0.018),
      history: [{ x: sat.x, y: sat.altitudeM, z: sat.z, time: simTime }],
    };

    newRods.push(rod);
    return {
      ...sat,
      status: 'launching_rod' as const,
      rodsLoaded: sat.rodsLoaded - 1,
      rodsLaunched: sat.rodsLaunched + 1,
    };
  });

  return {
    ...state,
    satellites: updatedSatellites,
    rods: [...state.rods, ...newRods],
    retaliationTriggered: true,
    retaliationTriggerTime: simTime,
  };
}

export function stepSatelliteDefense(
  state: SatelliteDefenseSystemState,
  targetPoint: TelemetryPoint | null,
  interceptorState: InterceptorState,
  env: PlanetaryEnvironment,
  dt: number,
  simTime: number,
  targetRangeKm: number
): SatelliteDefenseSystemState {
  let updatedState = state;

  const isTargetDestroyed =
    interceptorState.status === 'intercepted' ||
    interceptorState.killConfirmed ||
    (targetPoint !== null && targetPoint.phase === 'destruido');

  if (isTargetDestroyed && !updatedState.retaliationTriggered) {
    updatedState = triggerKineticBombardment(updatedState, simTime, targetRangeKm);
  }

  let newlyImpactedCount = 0;
  let additionalDamageJoules = 0;

  const updatedRods = updatedState.rods.map((rod) => {
    if (rod.status === 'impacted') return rod;

    const r = env.planetRadius + Math.max(0, rod.y);
    const gLocal = env.surfaceGravity * Math.pow(env.planetRadius / r, 2);

    let dragX = 0;
    let dragY = 0;
    let dragZ = 0;
    let mach = rod.mach;

    const currentSpeed = Math.hypot(rod.vx, rod.vy, rod.vz);
    if (env.enableAtmosphere && rod.y < env.atmosphereCeiling) {
      const atmo = getAtmosphericState(rod.y, env.seaLevelAirDensity);
      mach = atmo.speedOfSound > 0 ? currentSpeed / atmo.speedOfSound : 0;
      const dynamicCd = calculateDynamicCd(0.08, mach, 'pontiagudo');
      const dragForce = calculateDragForce(atmo.density, currentSpeed, dynamicCd, 0.07);
      if (currentSpeed > 1e-3) {
        dragX = -dragForce * (rod.vx / currentSpeed) * 0.2;
        dragY = -dragForce * (rod.vy / currentSpeed) * 0.2;
        dragZ = -dragForce * (rod.vz / currentSpeed) * 0.2;
      }
    }

    // Correção de rota sutil para atingir exatamente os alvos designados
    const toTargetX = rod.targetX - rod.x;
    const toTargetY = -rod.y;
    const toTargetZ = rod.targetZ - rod.z;
    const dist = Math.max(1, Math.hypot(toTargetX, toTargetY, toTargetZ));
    const guideSpeed = Math.max(4500, currentSpeed);
    const guideStrength = Math.min(1, dt * 1.4);

    const vx = rod.vx + ((toTargetX / dist) * guideSpeed - rod.vx) * guideStrength + (dragX / rod.massKg) * dt;
    const vy =
      rod.vy +
      ((toTargetY / dist) * guideSpeed - rod.vy) * guideStrength +
      (dragY / rod.massKg - gLocal) * dt;
    const vz = rod.vz + ((toTargetZ / dist) * guideSpeed - rod.vz) * guideStrength + (dragZ / rod.massKg) * dt;

    const newX = rod.x + vx * dt;
    const newY = Math.max(0, rod.y + vy * dt);
    const newZ = rod.z + vz * dt;
    const newSpeed = Math.hypot(vx, vy, vz);

    if (newY <= 0) {
      newlyImpactedCount++;
      const kineticEnergyJ = 0.5 * rod.massKg * newSpeed * newSpeed;
      const tntEquivalentTons = kineticEnergyJ / (CONSTANTS.TNT_JOULES_PER_KG * 1000);
      const craterDiameterM = Math.round(0.075 * Math.pow(kineticEnergyJ, 1 / 3.4));
      additionalDamageJoules += kineticEnergyJ;

      return {
        ...rod,
        x: newX,
        y: 0,
        z: newZ,
        vx: 0,
        vy: 0,
        vz: 0,
        speed: 0,
        mach,
        status: 'impacted' as const,
        impactTime: simTime,
        impactSpeed: newSpeed,
        impactKineticEnergyJ: kineticEnergyJ,
        impactTntEquivalentTons: tntEquivalentTons,
        craterDiameterM,
        history: appendBoundedRingBuffer(rod.history, { x: newX, y: 0, z: newZ, time: simTime }, 400),
      };
    }

    return sanitizeKineticRod({
      ...rod,
      x: newX,
      y: newY,
      z: newZ,
      vx,
      vy,
      vz,
      speed: newSpeed,
      mach,
      status: newY < 80000 ? 'reentering' : 'falling',
      history: appendBoundedRingBuffer(rod.history, { x: newX, y: newY, z: newZ, time: simTime }, 400),
    });
  });

  if (updatedState === state && updatedState.rods.length === 0) {
    return state;
  }

  return {
    ...updatedState,
    rods: updatedRods,
    totalRodsImpacted: updatedState.totalRodsImpacted + newlyImpactedCount,
    totalKineticDamageJoules: updatedState.totalKineticDamageJoules + additionalDamageJoules,
  };
}
