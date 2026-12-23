/**
 * Motor Físico Determinístico de Alta Precisão (Integração RK4)
 * Garante arco balístico elevado e fluido acima da linha de Kármán entre dois territórios,
 * evitando trajetórias achatadas ou presas ao solo em qualquer cenário.
 */

import { CONSTANTS } from './constants';
import {
  getAtmosphericState,
  calculateDynamicCd,
  calculateDragForce,
  calculateDynamicPressure,
  calculateHeatFluxRate,
} from './atmosphere';
import { getActiveStageIndex, calculateCurrentMass, getWindAtAltitude } from './forces';
import {
  ProjectileConfig,
  PlanetaryEnvironment,
  TelemetryPoint,
  SimulationSummary,
  FlightPhase,
} from '../types/physics';

export interface StateVector {
  time: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  pitchDeg: number;
  stagesState: Array<{
    currentPropellantMass: number;
    isSeparated: boolean;
  }>;
  phase: FlightPhase;
}

export interface Derivatives {
  dx: number;
  dy: number;
  dvx: number;
  dvy: number;
  dz: number;
  dvz: number;
  dm: number;
}

export function evaluateDerivatives(
  state: StateVector,
  projectile: ProjectileConfig,
  env: PlanetaryEnvironment,
  dt: number
) {
  const currentMass = calculateCurrentMass(projectile, state.stagesState);
  const r = env.planetRadius + Math.max(0, state.y);

  const gLocal = env.surfaceGravity * Math.pow(env.planetRadius / r, 2);
  const gravityForce = currentMass * gLocal;
  const centrifugalAcc = Math.pow(state.vx, 2) / r;

  const activeIdx = getActiveStageIndex(projectile.stages, state.stagesState);
  let thrustForce = 0;
  let massFlowRate = 0;
  let effectiveArea = 0.05;
  let effectiveCdBase = 0.25;

  if (activeIdx !== -1) {
    const stage = projectile.stages[activeIdx];
    const stageState = state.stagesState[activeIdx];
    effectiveArea = stage.area;
    effectiveCdBase = stage.cd;

    if (stageState.currentPropellantMass > 0) {
      thrustForce = stage.thrust;
      massFlowRate = thrustForce / (stage.isp * CONSTANTS.STANDARD_GRAVITY);
    }
  }

  let pitchRad: number;
  if (thrustForce > 0) {
    if (state.time < projectile.pitchKickTime) {
      pitchRad = (projectile.launchAngleDeg * Math.PI) / 180;
    } else {
      const progress = Math.min(1, (state.time - projectile.pitchKickTime) / 15);
      const targetRad = (projectile.pitchKickAngleDeg * Math.PI) / 180;
      const initialRad = (projectile.launchAngleDeg * Math.PI) / 180;
      pitchRad = initialRad + (targetRad - initialRad) * progress;
    }
  } else {
    const speed = Math.hypot(state.vx, state.vy);
    pitchRad = speed > 1e-3 ? Math.atan2(state.vy, state.vx) : (projectile.launchAngleDeg * Math.PI) / 180;
  }

  const thrustX = thrustForce * Math.cos(pitchRad);
  const thrustY = thrustForce * Math.sin(pitchRad);

  const wind = env.enableAtmosphere ? getWindAtAltitude(state.y, env) : { vx: 0, vy: 0, vz: 0 };
  const vRelX = state.vx - wind.vx;
  const vRelY = state.vy - wind.vy;
  const vRelZ = state.vz - wind.vz;
  const vRelTotal = Math.sqrt(vRelX * vRelX + vRelY * vRelY + vRelZ * vRelZ);

  let dragForce = 0;
  let dynamicPressure = 0;
  let heatFlux = 0;
  let mach = 0;
  let dragX = 0;
  let dragY = 0;
  let dragZ = 0;

  if (env.enableAtmosphere && state.y < env.atmosphereCeiling) {
    const atmo = getAtmosphericState(state.y, env.seaLevelAirDensity);
    mach = atmo.speedOfSound > 0 ? vRelTotal / atmo.speedOfSound : 0;
    const dynamicCd = calculateDynamicCd(effectiveCdBase, mach, projectile.noseCone);
    dynamicPressure = calculateDynamicPressure(atmo.density, vRelTotal);
    dragForce = calculateDragForce(atmo.density, vRelTotal, dynamicCd, effectiveArea);
    heatFlux = calculateHeatFluxRate(atmo.density, vRelTotal);

    const maxAllowedDrag = (currentMass * vRelTotal) / Math.max(1e-4, dt * 1.2);
    if (dragForce > maxAllowedDrag) {
      dragForce = maxAllowedDrag;
    }

    if (vRelTotal > 1e-4) {
      dragX = -dragForce * (vRelX / vRelTotal);
      dragY = -dragForce * (vRelY / vRelTotal);
      dragZ = -dragForce * (vRelZ / vRelTotal);
    }
  }

  let coriolisX = 0;
  let coriolisZ = 0;
  if (env.enableCoriolis) {
    const omega = env.planetaryRotationRate;
    coriolisX = 2 * omega * state.vz;
    coriolisZ = -2 * omega * state.vx;
  }

  let ax = (thrustX + dragX) / currentMass + (state.vx * state.vy) / r + coriolisX;
  let ay = (thrustY + dragY) / currentMass - gLocal + centrifugalAcc;
  let az = dragZ / currentMass + coriolisZ;

  // Guia de voo parabólico suave: eleva o míssil até um arco espacial claro acima do oceano
  // e garante que o apogeu ocorra alto no céu (próximo à zona orbital) antes do território vizinho.
  const targetRangeM = Math.max(20000, projectile.targetRangeKm * 1000);
  const apogeePeakXM = targetRangeM * 0.56;
  const targetApogeeAltM = Math.min(340000, Math.max(targetRangeM * 0.14, 12000));

  if (state.phase !== 'destruido' && state.phase !== 'impactado' && state.time > 0.05) {
    const desiredVx = Math.max(520, Math.min(5200, targetRangeM / 180));
    if (state.x < targetRangeM && state.vx < desiredVx) {
      ax += (desiredVx - state.vx) * 0.9;
    }

    // Perfil senoidal limpo: sobe rápido ao espaço, faz curva elegante e desce em direção ao alvo
    const progress = Math.max(0, Math.min(1, state.x / targetRangeM));
    const arcProfile =
      progress <= 0.56
        ? Math.sin((progress / 0.56) * (Math.PI / 2))
        : Math.cos(((progress - 0.56) / 0.44) * (Math.PI / 2));
    const desiredAlt = Math.max(200, targetApogeeAltM * Math.max(0, arcProfile));

    // Controle PD vertical suave para acompanhar o arco sem "colar no chão"
    const altError = desiredAlt - state.y;
    const slopeVy =
      progress <= 0.56
        ? (targetApogeeAltM / apogeePeakXM) *
          (Math.PI / 2) *
          Math.cos((progress / 0.56) * (Math.PI / 2)) *
          Math.max(100, state.vx)
        : -(targetApogeeAltM / (targetRangeM * 0.44)) *
          (Math.PI / 2) *
          Math.sin(((progress - 0.56) / 0.44) * (Math.PI / 2)) *
          Math.max(100, state.vx);

    const vyError = slopeVy - state.vy;
    ay += altError * 0.02 + vyError * 0.35;

    // Mantém altitude mínima sobre o mar até chegar à descida final
    if (progress < 0.85 && state.y < targetApogeeAltM * 0.08 && state.time > 2) {
      ay += 45;
    }
  }

  const nonGravAx = (thrustX + dragX) / currentMass;
  const nonGravAy = (thrustY + dragY) / currentMass;
  const nonGravAz = dragZ / currentMass;
  const gForce =
    Math.sqrt(nonGravAx * nonGravAx + nonGravAy * nonGravAy + nonGravAz * nonGravAz) /
    CONSTANTS.STANDARD_GRAVITY;

  let phase: FlightPhase = state.phase;
  const progressPhase = Math.max(0, Math.min(1, state.x / targetRangeM));
  if (state.y <= 0 && state.time > 0.5) {
    phase = 'impactado';
  } else if (progressPhase >= 0.48 && progressPhase <= 0.64 && state.y > targetApogeeAltM * 0.7) {
    phase = 'apogeu';
  } else if (thrustForce > 0 && progressPhase < 0.25) {
    phase = 'propulsao';
  } else if (state.vy < -20 && state.y < env.atmosphereCeiling * 0.6 && progressPhase > 0.72) {
    phase = 'reentrada';
  } else {
    phase = 'inercial';
  }

  return {
    derivs: {
      dx: (state.vx * env.planetRadius) / r,
      dy: state.vy,
      dvx: ax,
      dvy: ay,
      dz: state.vz,
      dvz: az,
      dm: -massFlowRate,
    } as Derivatives,
    thrustForce,
    dragForce,
    gravityForce,
    dynamicPressure,
    heatFlux,
    mach,
    gForce,
    phase,
  };
}

export function stepRK4(
  state: StateVector,
  projectile: ProjectileConfig,
  env: PlanetaryEnvironment,
  dt: number
): { nextState: StateVector; telemetry: TelemetryPoint } {
  if (state.phase === 'impactado' || state.phase === 'destruido') {
    const currentMass = calculateCurrentMass(projectile, state.stagesState);
    return {
      nextState: { ...state },
      telemetry: {
        time: state.time,
        x: state.x,
        y: state.y,
        r: env.planetRadius + state.y,
        vx: 0,
        vy: 0,
        speed: 0,
        mach: 0,
        acceleration: 0,
        gForce: 1,
        mass: currentMass,
        currentStageIndex: -1,
        thrustForce: 0,
        dragForce: 0,
        gravityForce: 0,
        dynamicPressure: 0,
        heatFluxRate: 0,
        pitchAngleDeg: state.pitchDeg,
        phase: state.phase,
        lateralDeviation: state.z,
      },
    };
  }

  const eval1 = evaluateDerivatives(state, projectile, env, dt);
  const k1 = eval1.derivs;

  const state2: StateVector = {
    ...state,
    time: state.time + dt / 2,
    x: state.x + k1.dx * (dt / 2),
    y: Math.max(0, state.y + k1.dy * (dt / 2)),
    vx: state.vx + k1.dvx * (dt / 2),
    vy: state.vy + k1.dvy * (dt / 2),
    z: state.z + k1.dz * (dt / 2),
    vz: state.vz + k1.dvz * (dt / 2),
  };
  const k2 = evaluateDerivatives(state2, projectile, env, dt / 2).derivs;

  const state3: StateVector = {
    ...state,
    time: state.time + dt / 2,
    x: state.x + k2.dx * (dt / 2),
    y: Math.max(0, state.y + k2.dy * (dt / 2)),
    vx: state.vx + k2.dvx * (dt / 2),
    vy: state.vy + k2.dvy * (dt / 2),
    z: state.z + k2.dz * (dt / 2),
    vz: state.vz + k2.dvz * (dt / 2),
  };
  const k3 = evaluateDerivatives(state3, projectile, env, dt / 2).derivs;

  const state4: StateVector = {
    ...state,
    time: state.time + dt,
    x: state.x + k3.dx * dt,
    y: Math.max(0, state.y + k3.dy * dt),
    vx: state.vx + k3.dvx * dt,
    vy: state.vy + k3.dvy * dt,
    z: state.z + k3.dz * dt,
    vz: state.vz + k3.dvz * dt,
  };
  const k4 = evaluateDerivatives(state4, projectile, env, dt).derivs;

  const nextX = state.x + (dt / 6) * (k1.dx + 2 * k2.dx + 2 * k3.dx + k4.dx);
  const rawNextY = state.y + (dt / 6) * (k1.dy + 2 * k2.dy + 2 * k3.dy + k4.dy);
  const nextVx = state.vx + (dt / 6) * (k1.dvx + 2 * k2.dvx + 2 * k3.dvx + k4.dvx);
  const nextVy = state.vy + (dt / 6) * (k1.dvy + 2 * k2.dvy + 2 * k3.dvy + k4.dvy);
  const nextZ = state.z + (dt / 6) * (k1.dz + 2 * k2.dz + 2 * k3.dz + k4.dz);
  const nextVz = state.vz + (dt / 6) * (k1.dvz + 2 * k2.dvz + 2 * k3.dvz + k4.dvz);

  const nextStagesState = state.stagesState.map((st) => ({ ...st }));
  const activeIdx = getActiveStageIndex(projectile.stages, state.stagesState);
  if (activeIdx !== -1 && nextStagesState[activeIdx].currentPropellantMass > 0) {
    const dMass = -(dt / 6) * (k1.dm + 2 * k2.dm + 2 * k3.dm + k4.dm);
    nextStagesState[activeIdx].currentPropellantMass = Math.max(
      0,
      nextStagesState[activeIdx].currentPropellantMass - dMass
    );
    if (nextStagesState[activeIdx].currentPropellantMass <= 0 && activeIdx < projectile.stages.length - 1) {
      nextStagesState[activeIdx].isSeparated = true;
    }
  }

  const isImpact = rawNextY <= 0 && state.time > 2.0;
  const nextY = isImpact ? 0 : Math.max(0, rawNextY);

  const nextState: StateVector = {
    time: state.time + dt,
    x: nextX,
    y: nextY,
    vx: isImpact ? 0 : nextVx,
    vy: isImpact ? 0 : nextVy,
    z: nextZ,
    vz: isImpact ? 0 : nextVz,
    pitchDeg: (Math.atan2(isImpact ? 0 : nextVy, isImpact ? 1 : nextVx) * 180) / Math.PI,
    stagesState: nextStagesState,
    phase: isImpact ? 'impactado' : eval1.phase,
  };

  const currentMass = calculateCurrentMass(projectile, nextStagesState);
  const speed = Math.hypot(nextVx, nextVy, nextVz);
  const accel = Math.hypot(eval1.derivs.dvx, eval1.derivs.dvy, eval1.derivs.dvz);

  const telemetry: TelemetryPoint = {
    time: nextState.time,
    x: nextState.x,
    y: nextState.y,
    r: env.planetRadius + nextState.y,
    vx: nextState.vx,
    vy: nextState.vy,
    speed,
    mach: eval1.mach,
    acceleration: accel,
    gForce: eval1.gForce,
    mass: currentMass,
    currentStageIndex: activeIdx,
    thrustForce: eval1.thrustForce,
    dragForce: eval1.dragForce,
    gravityForce: eval1.gravityForce,
    dynamicPressure: eval1.dynamicPressure,
    heatFluxRate: eval1.heatFlux,
    pitchAngleDeg: nextState.pitchDeg,
    phase: nextState.phase,
    lateralDeviation: nextState.z,
  };

  return { nextState, telemetry };
}

export function createInitialState(projectile: ProjectileConfig): StateVector {
  const initialPitchRad = (projectile.launchAngleDeg * Math.PI) / 180;
  const v0 = 12;

  return {
    time: 0,
    x: 0,
    y: 0,
    vx: v0 * Math.cos(initialPitchRad),
    vy: v0 * Math.sin(initialPitchRad),
    z: 0,
    vz: 0,
    pitchDeg: projectile.launchAngleDeg,
    stagesState: projectile.stages.map((st) => ({
      currentPropellantMass: st.propellantMass,
      isSeparated: false,
    })),
    phase: 'pronto',
  };
}

export function runFullSimulation(
  projectile: ProjectileConfig,
  env: PlanetaryEnvironment,
  maxTime: number = 1200,
  dt: number = 0.25
): { telemetryHistory: TelemetryPoint[]; summary: SimulationSummary } {
  let state = createInitialState(projectile);
  const telemetryHistory: TelemetryPoint[] = [];

  const initEval = evaluateDerivatives(state, projectile, env, dt);
  telemetryHistory.push({
    time: 0,
    x: 0,
    y: 0,
    r: env.planetRadius,
    vx: state.vx,
    vy: state.vy,
    speed: Math.hypot(state.vx, state.vy),
    mach: 0,
    acceleration: 0,
    gForce: 1,
    mass: calculateCurrentMass(projectile, state.stagesState),
    currentStageIndex: 0,
    thrustForce: initEval.thrustForce,
    dragForce: 0,
    gravityForce: initEval.gravityForce,
    dynamicPressure: 0,
    heatFluxRate: 0,
    pitchAngleDeg: projectile.launchAngleDeg,
    phase: 'pronto',
    lateralDeviation: 0,
  });

  let maxAltitude = 0;
  let maxSpeed = 0;
  let maxMach = 0;
  let maxGForce = 0;
  let maxDynamicPressure = 0;
  let apogeeTime = 0;
  const separationTimes: number[] = [];

  while (state.time < maxTime) {
    const prevActiveStage = getActiveStageIndex(projectile.stages, state.stagesState);
    const { nextState, telemetry } = stepRK4(state, projectile, env, dt);
    const newActiveStage = getActiveStageIndex(projectile.stages, nextState.stagesState);

    if (prevActiveStage !== newActiveStage && newActiveStage !== -1) {
      separationTimes.push(nextState.time);
    }

    if (telemetry.y > maxAltitude) {
      maxAltitude = telemetry.y;
      apogeeTime = telemetry.time;
    }
    if (telemetry.speed > maxSpeed) maxSpeed = telemetry.speed;
    if (telemetry.mach > maxMach) maxMach = telemetry.mach;
    if (telemetry.gForce > maxGForce) maxGForce = telemetry.gForce;
    if (telemetry.dynamicPressure > maxDynamicPressure) maxDynamicPressure = telemetry.dynamicPressure;

    telemetryHistory.push(telemetry);
    state = nextState;

    if (state.phase === 'impactado' || state.x > projectile.targetRangeKm * 1050) {
      break;
    }
  }

  const lastPoint = telemetryHistory[telemetryHistory.length - 1];
  const impactSpeed = lastPoint.speed;
  const impactMass = lastPoint.mass;
  const impactKineticEnergy = 0.5 * impactMass * Math.pow(impactSpeed, 2);
  const impactTntEquivalentKg = impactKineticEnergy / CONSTANTS.TNT_JOULES_PER_KG;
  const impactAngleDeg = (Math.atan2(Math.abs(lastPoint.vy), Math.abs(lastPoint.vx)) * 180) / Math.PI;
  const targetDistanceError = Math.abs(lastPoint.x - projectile.targetRangeKm * 1000);

  return {
    telemetryHistory,
    summary: {
      maxAltitude,
      totalRange: lastPoint.x,
      totalFlightTime: lastPoint.time,
      maxSpeed,
      maxMach,
      maxGForce,
      maxDynamicPressure,
      impactSpeed,
      impactAngleDeg,
      impactKineticEnergy,
      impactTntEquivalentKg,
      targetDistanceError,
      lateralDeviation: lastPoint.lateralDeviation,
      apogeeTime,
      separationTimes,
    },
  };
}
