/**
 * Motor de Simulação em Tempo Real (Otimizado para 60 FPS estáveis)
 * - Loop requestAnimationFrame único (sem tear-down por frame)
 * - Física acumulada em refs e snapshots enviados à UI em ~30 Hz
 * - Interceptação ABM rápida e retaliação automática por satélites Thor
 */

import { useState, useEffect, useRef, useCallback, MutableRefObject } from 'react';
import {
  ProjectileConfig,
  PlanetaryEnvironment,
  TelemetryPoint,
  SimulationSummary,
  InterceptorState,
  InterceptorPoint,
  SatelliteDefenseSystemState,
} from '../core/types/physics';
import {
  createInitialState,
  stepRK4,
  runFullSimulation,
  StateVector,
} from '../core/physics/engine';
import { validateTelemetryPoint, appendBoundedRingBuffer } from '../core/physics/systemSafety';
import {
  createDefaultInterceptorBattery,
  createInitialInterceptorState,
  stepInterceptor,
} from '../core/physics/interceptor';
import {
  createInitialSatelliteDefenseState,
  stepSatelliteDefense,
  triggerKineticBombardment,
} from '../core/physics/satelliteDefense';

export interface SimulationSnapshot {
  state: StateVector;
  telemetry: TelemetryPoint | null;
  history: TelemetryPoint[];
  fullTrajectory: TelemetryPoint[];
  interceptor: InterceptorState;
  satellites: SatelliteDefenseSystemState;
}

export interface UseSimulationEngineOptions {
  projectile: ProjectileConfig;
  environment: PlanetaryEnvironment;
  precomputedTrajectory?: TelemetryPoint[];
  enabled?: boolean;
}

export interface UseSimulationEngineReturn {
  isRunning: boolean;
  timeScale: number;
  currentState: StateVector;
  currentTelemetry: TelemetryPoint | null;
  telemetryHistory: TelemetryPoint[];
  fullTrajectory: TelemetryPoint[];
  summary: SimulationSummary | null;
  interceptorState: InterceptorState;
  satelliteDefenseState: SatelliteDefenseSystemState;
  snapshotRef: MutableRefObject<SimulationSnapshot>;
  setTimeScale: (scale: number) => void;
  togglePlayPause: () => void;
  stepForward: () => void;
  resetSimulation: () => void;
  runInstant: () => SimulationSummary;
  loadInitialStateForConfig: (proj: ProjectileConfig, env: PlanetaryEnvironment) => void;
  toggleInterceptorAutoEngage: () => void;
  manualLaunchInterceptor: () => void;
  triggerManualKineticStrike: () => void;
}

export function useSimulationEngine({
  projectile,
  environment,
  precomputedTrajectory,
  enabled = true,
}: UseSimulationEngineOptions): UseSimulationEngineReturn {
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [timeScale, setTimeScale] = useState<number>(12);
  const [currentState, setCurrentState] = useState<StateVector>(() => createInitialState(projectile));
  const [currentTelemetry, setCurrentTelemetry] = useState<TelemetryPoint | null>(null);
  const [telemetryHistory, setTelemetryHistory] = useState<TelemetryPoint[]>([]);
  const [fullTrajectory, setFullTrajectory] = useState<TelemetryPoint[]>(precomputedTrajectory || []);
  const [summary, setSummary] = useState<SimulationSummary | null>(null);

  const [interceptorState, setInterceptorState] = useState<InterceptorState>(() =>
    createInitialInterceptorState(createDefaultInterceptorBattery(projectile.targetRangeKm * 1000))
  );

  const [satelliteDefenseState, setSatelliteDefenseState] = useState<SatelliteDefenseSystemState>(() =>
    createInitialSatelliteDefenseState(projectile.targetRangeKm * 1000)
  );

  // Refs de alta frequência (sem disparar re-renders do React por sub-passo)
  const isRunningRef = useRef<boolean>(isRunning);
  const timeScaleRef = useRef<number>(timeScale);
  const projectileRef = useRef<ProjectileConfig>(projectile);
  const environmentRef = useRef<PlanetaryEnvironment>(environment);

  const snapshotRef = useRef<SimulationSnapshot>({
    state: currentState,
    telemetry: currentTelemetry,
    history: telemetryHistory,
    fullTrajectory: precomputedTrajectory || [],
    interceptor: interceptorState,
    satellites: satelliteDefenseState,
  });

  useEffect(() => {
    isRunningRef.current = isRunning;
  }, [isRunning]);

  useEffect(() => {
    timeScaleRef.current = timeScale;
  }, [timeScale]);

  useEffect(() => {
    projectileRef.current = projectile;
  }, [projectile]);

  useEffect(() => {
    environmentRef.current = environment;
  }, [environment]);

  // Aproveita a trajetória pré-carregada assim que o preloader conclui
  useEffect(() => {
    if (precomputedTrajectory && precomputedTrajectory.length > 0 && fullTrajectory.length === 0) {
      const firstPt = precomputedTrajectory[0];
      setFullTrajectory(precomputedTrajectory);
      setCurrentTelemetry(firstPt);
      setTelemetryHistory([firstPt]);
      snapshotRef.current = {
        ...snapshotRef.current,
        fullTrajectory: precomputedTrajectory,
        telemetry: firstPt,
        history: [firstPt],
      };
    }
  }, [precomputedTrajectory, fullTrajectory.length]);

  const flushSnapshotToReact = useCallback(() => {
    const snap = snapshotRef.current;
    setCurrentState(snap.state);
    setCurrentTelemetry(snap.telemetry);
    setTelemetryHistory(snap.history);
    setInterceptorState(snap.interceptor);
    setSatelliteDefenseState(snap.satellites);
  }, []);

  const resetForConfig = useCallback(
    (proj: ProjectileConfig, env: PlanetaryEnvironment, cachedTrajectory?: TelemetryPoint[]) => {
      setIsRunning(false);
      isRunningRef.current = false;

      const initial = createInitialState(proj);
      const battery = createDefaultInterceptorBattery(proj.targetRangeKm * 1000);
      const initInterceptor = createInitialInterceptorState(battery);
      const initSatellites = createInitialSatelliteDefenseState(proj.targetRangeKm * 1000);

      const planned =
        cachedTrajectory && cachedTrajectory.length > 0
          ? cachedTrajectory
          : runFullSimulation(proj, env, 900, 0.5).telemetryHistory;
      const firstPt = planned[0] || null;

      snapshotRef.current = {
        state: initial,
        telemetry: firstPt,
        history: firstPt ? [firstPt] : [],
        fullTrajectory: planned,
        interceptor: initInterceptor,
        satellites: initSatellites,
      };

      setFullTrajectory(planned);
      setSummary(null);
      flushSnapshotToReact();
    },
    [flushSnapshotToReact]
  );

  const resetSimulation = useCallback(() => {
    resetForConfig(projectileRef.current, environmentRef.current, snapshotRef.current.fullTrajectory);
  }, [resetForConfig]);

  const loadInitialStateForConfig = useCallback(
    (proj: ProjectileConfig, env: PlanetaryEnvironment) => {
      resetForConfig(proj, env);
    },
    [resetForConfig]
  );

  const toggleInterceptorAutoEngage = useCallback(() => {
    const prev = snapshotRef.current.interceptor;
    const updated: InterceptorState = {
      ...prev,
      battery: { ...prev.battery, autoEngage: !prev.battery.autoEngage },
    };
    snapshotRef.current.interceptor = updated;
    setInterceptorState(updated);
  }, []);

  const manualLaunchInterceptor = useCallback(() => {
    const snap = snapshotRef.current;
    if (snap.interceptor.status !== 'standby') return;

    const target = snap.telemetry;
    const dx = (target?.x ?? 0) - snap.interceptor.battery.x;
    const dy = Math.max(5000, target?.y ?? 20000);
    const dz = (target?.lateralDeviation ?? 0) - snap.interceptor.battery.z;
    const d = Math.max(1, Math.hypot(dx, dy, dz));
    const initSpeed = snap.interceptor.battery.maxSpeedMs * 0.85;

    const initialPoint: InterceptorPoint = {
      time: snap.state.time,
      x: snap.interceptor.battery.x,
      y: 150,
      z: snap.interceptor.battery.z,
      vx: (dx / d) * initSpeed,
      vy: (dy / d) * initSpeed,
      vz: (dz / d) * initSpeed,
      speed: initSpeed,
      distanceToTarget: d,
    };

    const launched: InterceptorState = {
      ...snap.interceptor,
      status: 'launched',
      launchTime: snap.state.time,
      currentPoint: initialPoint,
      history: [initialPoint],
    };

    snap.interceptor = launched;
    setInterceptorState(launched);
    setIsRunning(true);
    isRunningRef.current = true;
  }, []);

  const triggerManualKineticStrike = useCallback(() => {
    const snap = snapshotRef.current;
    const triggered = triggerKineticBombardment(
      snap.satellites,
      snap.state.time,
      projectileRef.current.targetRangeKm
    );
    snap.satellites = triggered;
    setSatelliteDefenseState(triggered);
    setIsRunning(true);
    isRunningRef.current = true;
  }, []);

  const togglePlayPause = useCallback(() => {
    const phase = snapshotRef.current.state.phase;
    const hasPendingRods = snapshotRef.current.satellites.rods.some((r) => r.status !== 'impacted');

    if ((phase === 'impactado' || phase === 'destruido') && !hasPendingRods) {
      resetSimulation();
      setIsRunning(true);
      isRunningRef.current = true;
    } else {
      const next = !isRunningRef.current;
      isRunningRef.current = next;
      setIsRunning(next);
    }
  }, [resetSimulation]);

  const advanceSimulationByDt = useCallback((dt: number) => {
    const snap = snapshotRef.current;
    const proj = projectileRef.current;
    const env = environmentRef.current;

    let st = snap.state;
    let curTel = snap.telemetry;
    let curInt = snap.interceptor;
    let curSat = snap.satellites;
    let history = snap.history;

    const isMissileActive = st.phase !== 'impactado' && st.phase !== 'destruido';

    curSat = stepSatelliteDefense(curSat, curTel, curInt, env, dt, st.time, proj.targetRangeKm);

    if (isMissileActive) {
      const { nextState, telemetry } = stepRK4(st, proj, env, dt);
      st = nextState;
      curTel = telemetry;

      curInt = stepInterceptor(curInt, telemetry, dt, st.time);

      if (curInt.status === 'intercepted') {
        st = { ...st, phase: 'destruido' };
        curTel = { ...telemetry, phase: 'destruido', midAirDestroyed: true };
        if (!curSat.retaliationTriggered) {
          curSat = triggerKineticBombardment(curSat, st.time, proj.targetRangeKm);
        }
      }

      const valid = validateTelemetryPoint(curTel);
      const safeTel = valid.success ? valid.value : curTel;
      curTel = safeTel;
      history = appendBoundedRingBuffer(history, safeTel, 900);
    }

    snap.state = st;
    snap.telemetry = curTel;
    snap.history = history;
    snap.interceptor = curInt;
    snap.satellites = curSat;
  }, []);

  const stepForward = useCallback(() => {
    advanceSimulationByDt(0.4);
    flushSnapshotToReact();
  }, [advanceSimulationByDt, flushSnapshotToReact]);

  const runInstant = useCallback((): SimulationSummary => {
    setIsRunning(false);
    isRunningRef.current = false;

    const proj = projectileRef.current;
    const env = environmentRef.current;
    const { telemetryHistory: fullRun, summary: completedSummary } = runFullSimulation(
      proj,
      env,
      900,
      0.35
    );
    const lastPt = fullRun[fullRun.length - 1] || null;
    const retaliatedSat = triggerKineticBombardment(
      snapshotRef.current.satellites,
      completedSummary.totalFlightTime,
      proj.targetRangeKm
    );

    snapshotRef.current = {
      ...snapshotRef.current,
      state: {
        ...snapshotRef.current.state,
        time: completedSummary.totalFlightTime,
        x: completedSummary.totalRange,
        y: 0,
        phase: 'impactado',
      },
      telemetry: lastPt,
      history: fullRun,
      fullTrajectory: fullRun,
      satellites: retaliatedSat,
    };

    setFullTrajectory(fullRun);
    setSummary(completedSummary);
    flushSnapshotToReact();
    return completedSummary;
  }, [flushSnapshotToReact]);

  // Loop único e estável de animação (nunca reinicia por frame!)
  useEffect(() => {
    if (!enabled) return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastUiFlush = performance.now();

    const tick = (now: number) => {
      const realDt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (isRunningRef.current) {
        const snap = snapshotRef.current;
        const isMissileActive = snap.state.phase !== 'impactado' && snap.state.phase !== 'destruido';
        const hasActiveRods = snap.satellites.rods.some((r) => r.status !== 'impacted');

        if (isMissileActive || hasActiveRods) {
          const totalSimDt = realDt * timeScaleRef.current;
          const maxStep = 0.08;
          const steps = Math.max(1, Math.min(18, Math.ceil(totalSimDt / maxStep)));
          const dt = totalSimDt / steps;

          for (let i = 0; i < steps; i++) {
            advanceSimulationByDt(dt);
          }

          // Checa conclusão total
          const after = snapshotRef.current;
          const stillMissile = after.state.phase !== 'impactado' && after.state.phase !== 'destruido';
          const allRodsDone =
            after.satellites.rods.length > 0 &&
            after.satellites.rods.every((r) => r.status === 'impacted');

          if (!stillMissile && (!after.satellites.retaliationTriggered || allRodsDone)) {
            isRunningRef.current = false;
            setIsRunning(false);
            const { summary: finalSummary } = runFullSimulation(
              projectileRef.current,
              environmentRef.current,
              900,
              0.5
            );
            setSummary(finalSummary);
            flushSnapshotToReact();
            lastUiFlush = now;
          } else if (now - lastUiFlush >= 33) {
            flushSnapshotToReact();
            lastUiFlush = now;
          }
        }
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [enabled, advanceSimulationByDt, flushSnapshotToReact]);

  return {
    isRunning,
    timeScale,
    currentState,
    currentTelemetry,
    telemetryHistory,
    fullTrajectory,
    summary,
    interceptorState,
    satelliteDefenseState,
    snapshotRef,
    setTimeScale,
    togglePlayPause,
    stepForward,
    resetSimulation,
    runInstant,
    loadInitialStateForConfig,
    toggleInterceptorAutoEngage,
    manualLaunchInterceptor,
    triggerManualKineticStrike,
  };
}
