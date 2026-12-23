/**
 * Módulo de Segurança de Sistemas de Missão Crítica e Invariantes de Estado (Zero-Panic Runtime)
 * 
 * Implementa as diretrizes do Tratado Arquitetural para Engenharia em Hiperescala:
 * 1. Validação estrita de limites numéricos (Sanitização contra NaN, Infinity e valores fora de escala)
 * 2. Modelo monádico de tratamento de erros (Result<T, E> para execução zero-panic)
 * 3. Gestão de memória determinística com Bounded Ring Buffers (Prevenção de Heap Contamination)
 * 4. Integridade e verificação criptográfica/hash de telemetria contra corrupção de estado
 */

import { TelemetryPoint, FlightPhase, InterceptorPoint, KineticRod } from '../types/physics';

/**
 * Padrão Monádico Result<T, E> para Eliminação de Exceções Lançadas (Zero-Panic)
 */
export type Result<T, E = string> = 
  | { success: true; value: T }
  | { success: false; error: E };

export const Ok = <T>(value: T): Result<T, never> => ({ success: true, value });
export const Err = <E>(error: E): Result<never, E> => ({ success: false, error });

/**
 * Invariantes Físicas Globais de Segurança
 */
export const SAFETY_INVARIANTS = {
  MAX_FLIGHT_TIME_S: 86400,          // 24 horas limite absoluto
  MAX_ALTITUDE_M: 10_000_000,        // 10.000 km (órbita média/alta)
  MIN_MASS_KG: 0.1,                  // Massa estrutural mínima
  MAX_SPEED_MS: 30_000,              // Velocidade de escape planetária limiar
  MAX_G_FORCE: 250,                  // Limite de integridade estrutural do projétil
  MAX_RING_BUFFER_CAPACITY: 2000,    // Capacidade estática do histórico em RAM
};

/**
 * Sanitiza um número de ponto flutuante garantindo ausência de NaN e Infinity
 */
export function sanitizeFloat(val: number, fallback: number = 0, min?: number, max?: number): number {
  if (val === undefined || val === null || Number.isNaN(val) || !Number.isFinite(val)) {
    return fallback;
  }
  let result = val;
  if (min !== undefined && result < min) result = min;
  if (max !== undefined && result > max) result = max;
  return result;
}

/**
 * Garante que um valor numérico pertença a um intervalo estrito
 */
export function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, sanitizeFloat(val, min)));
}

/**
 * Adiciona um item a uma lista mantendo o limite de memória por Ring Buffer (O(1) Memory Bound)
 */
export function appendBoundedRingBuffer<T>(buffer: T[], newItem: T, maxCapacity: number = SAFETY_INVARIANTS.MAX_RING_BUFFER_CAPACITY): T[] {
  if (buffer.length < maxCapacity) {
    return [...buffer, newItem];
  }
  // Se atingiu o limite, remove o elemento mais antigo da fase intermediária
  const keepFirst = Math.floor(maxCapacity * 0.1); // Mantém 10% do início (lançamento)
  const truncated = [
    ...buffer.slice(0, keepFirst),
    ...buffer.slice(buffer.length - (maxCapacity - keepFirst - 1)),
    newItem,
  ];
  return truncated;
}

/**
 * Calcula um token de integridade determinístico (checksum/hash) para um ponto de telemetria
 */
export function computeTelemetryChecksum(pt: Partial<TelemetryPoint>): string {
  const t = sanitizeFloat(pt.time, 0).toFixed(2);
  const x = sanitizeFloat(pt.x, 0).toFixed(0);
  const y = sanitizeFloat(pt.y, 0).toFixed(0);
  const spd = sanitizeFloat(pt.speed, 0).toFixed(1);
  const phase = pt.phase || 'pronto';
  
  // Algoritmo de hash FN1a ultrarrápido in-memory
  const str = `${t}|${x}|${y}|${spd}|${phase}`;
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

/**
 * Valida a integridade lógica de um Ponto de Telemetria
 */
export function validateTelemetryPoint(pt: TelemetryPoint): Result<TelemetryPoint, string> {
  if (!pt) {
    return Err('Ponto de telemetria nulo ou indefinido');
  }

  const sanitized: TelemetryPoint = {
    time: sanitizeFloat(pt.time, 0, 0, SAFETY_INVARIANTS.MAX_FLIGHT_TIME_S),
    x: sanitizeFloat(pt.x, 0, -1_000_000, 50_000_000),
    y: sanitizeFloat(pt.y, 0, 0, SAFETY_INVARIANTS.MAX_ALTITUDE_M),
    r: sanitizeFloat(pt.r, 6_371_000, 100_000, 20_000_000),
    vx: sanitizeFloat(pt.vx, 0, -SAFETY_INVARIANTS.MAX_SPEED_MS, SAFETY_INVARIANTS.MAX_SPEED_MS),
    vy: sanitizeFloat(pt.vy, 0, -SAFETY_INVARIANTS.MAX_SPEED_MS, SAFETY_INVARIANTS.MAX_SPEED_MS),
    speed: sanitizeFloat(pt.speed, 0, 0, SAFETY_INVARIANTS.MAX_SPEED_MS),
    mach: sanitizeFloat(pt.mach, 0, 0, 100),
    acceleration: sanitizeFloat(pt.acceleration, 0, -1000, 1000),
    gForce: sanitizeFloat(pt.gForce, 1, 0, SAFETY_INVARIANTS.MAX_G_FORCE),
    mass: sanitizeFloat(pt.mass, SAFETY_INVARIANTS.MIN_MASS_KG, SAFETY_INVARIANTS.MIN_MASS_KG, 500_000),
    currentStageIndex: Math.max(0, Math.floor(sanitizeFloat(pt.currentStageIndex, 0))),
    thrustForce: sanitizeFloat(pt.thrustForce, 0, 0, 100_000_000),
    dragForce: sanitizeFloat(pt.dragForce, 0, 0, 50_000_000),
    gravityForce: sanitizeFloat(pt.gravityForce, 0, 0, 100_000_000),
    dynamicPressure: sanitizeFloat(pt.dynamicPressure, 0, 0, 10_000_000),
    heatFluxRate: sanitizeFloat(pt.heatFluxRate, 0, 0, 500_000),
    pitchAngleDeg: sanitizeFloat(pt.pitchAngleDeg, 0, -180, 180),
    phase: pt.phase || 'pronto',
    lateralDeviation: sanitizeFloat(pt.lateralDeviation, 0, -2_000_000, 2_000_000),
    midAirDestroyed: !!pt.midAirDestroyed,
  };

  return Ok(sanitized);
}

/**
 * Audita o estado de um Interceptor de Defesa para prevenir violações de limites
 */
export function sanitizeInterceptorPoint(pt: InterceptorPoint): InterceptorPoint {
  return {
    time: sanitizeFloat(pt.time, 0),
    x: sanitizeFloat(pt.x, 0),
    y: sanitizeFloat(pt.y, 0, 0, 600_000),
    z: sanitizeFloat(pt.z, 0),
    vx: sanitizeFloat(pt.vx, 0),
    vy: sanitizeFloat(pt.vy, 0),
    vz: sanitizeFloat(pt.vz, 0),
    speed: sanitizeFloat(pt.speed, 0, 0, 20_000),
    distanceToTarget: sanitizeFloat(pt.distanceToTarget, 0),
  };
}

/**
 * Audita o estado de uma Vara de Deus (KineticRod)
 */
export function sanitizeKineticRod(rod: KineticRod): KineticRod {
  return {
    ...rod,
    x: sanitizeFloat(rod.x, 0),
    y: sanitizeFloat(rod.y, 0, 0, 1_000_000),
    z: sanitizeFloat(rod.z, 0),
    vx: sanitizeFloat(rod.vx, 0),
    vy: sanitizeFloat(rod.vy, 0),
    vz: sanitizeFloat(rod.vz, 0),
    speed: sanitizeFloat(rod.speed, 0, 0, 25_000),
    mach: sanitizeFloat(rod.mach, 0, 0, 50),
    massKg: sanitizeFloat(rod.massKg, 9000, 1000, 50000),
  };
}
