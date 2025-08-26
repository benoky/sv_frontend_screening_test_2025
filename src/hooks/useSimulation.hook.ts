/**
 * 시뮬레이션 상태 및 물리 엔진 관리 훅
 */

import { useCallback, useRef, useState } from 'react';
import type {
  SimulationState,
  RunParams,
  RunPoint,
  RunSummary,
  SimulationContextState,
} from '@/types/simulation.types';
import { DEFAULT_PARAMS, PHYSICS_CONSTANTS } from '@/types/simulation.types';
import {
  integrateEuler,
  handleGroundCollision,
  checkTerminationCondition,
  calculateTerminalVelocity,
} from '@/utils/physics';
import { downsampleSmart } from '@/utils/downsample';
import { useRafLoop } from './useRafLoop.hook';

interface UseSimulationOptions {
  /** 시뮬레이션 완료 콜백 */
  onComplete?: (summary: RunSummary, data: RunPoint[]) => void;
  /** 상태 변경 콜백 */
  onStateChange?: (state: SimulationState) => void;
  /** 에러 콜백 */
  onError?: (error: Error) => void;
}

/**
 * 시뮬레이션 관리 훅
 * @param options - 훅 옵션
 * @returns 시뮬레이션 상태와 제어 함수들
 */
export const useSimulation = (options: UseSimulationOptions = {}) => {
  const { onComplete, onStateChange, onError } = options;

  // 시뮬레이션 상태
  const [state, setState] = useState<SimulationState>('idle');
  const [params, setParams] = useState<RunParams>(DEFAULT_PARAMS);
  const [currentData, setCurrentData] = useState<RunPoint[]>([]);
  const [currentSummary, setCurrentSummary] = useState<RunSummary | null>(null);

  // 현재 시뮬레이션 값들
  const [currentTime, setCurrentTime] = useState(0);
  const [currentPosition, setCurrentPosition] = useState(0);
  const [currentVelocity, setCurrentVelocity] = useState(0);

  // 시뮬레이션 실행 상태 (ref로 관리하여 RAF 콜백에서 최신값 참조)
  const simulationStateRef = useRef({
    data: [] as RunPoint[],
    bounceCount: 0,
    isComplete: false,
    startTime: 0,
    maxVelocity: 0,
    maxHeight: 0,
    minHeight: 0,
  });

  const rafLoop = useRafLoop();

  /**
   * 상태 변경 및 콜백 호출
   */
  const changeState = useCallback(
    (newState: SimulationState) => {
      setState(newState);
      onStateChange?.(newState);
    },
    [onStateChange]
  );

  /**
   * 시뮬레이션 파라미터 설정
   */
  const setSimulationParams = useCallback((newParams: Partial<RunParams>) => {
    setParams(prev => ({ ...prev, ...newParams }));
  }, []);

  /**
   * 시뮬레이션 파라미터 초기화
   */
  const resetParams = useCallback(() => {
    setParams(DEFAULT_PARAMS);
  }, []);

  /**
   * 시뮬레이션 데이터 초기화
   */
  const resetSimulationData = useCallback(() => {
    setCurrentData([]);
    setCurrentSummary(null);
    setCurrentTime(0);
    setCurrentPosition(0);
    setCurrentVelocity(0);

    simulationStateRef.current = {
      data: [],
      bounceCount: 0,
      isComplete: false,
      startTime: 0,
      maxVelocity: 0,
      maxHeight: 0,
      minHeight: params.h0,
    };
  }, [params.h0]);

  /**
   * 초기 상태 계산
   */
  const calculateInitialState = useCallback((): RunPoint => {
    const { h0, v0, g, m } = params;

    return {
      t: 0,
      y: 0, // 초기 위치 (y=0은 h0 높이)
      v: v0,
      a: g,
      E_p: m * g * h0,
      E_k: 0.5 * m * v0 * v0,
      E_total: m * g * h0 + 0.5 * m * v0 * v0,
    };
  }, [params]);

  /**
   * 결과 요약 계산
   */
  const calculateSummary = useCallback(
    (data: RunPoint[]): RunSummary => {
      if (data.length === 0) {
        return {
          totalTime: 0,
          maxVelocity: 0,
          finalVelocity: 0,
          bounceCount: 0,
          maxHeight: 0,
          minHeight: 0,
        };
      }

      const lastPoint = data[data.length - 1];
      const maxVelocity = Math.max(...data.map(p => Math.abs(p.v)));
      const maxHeight = Math.max(...data.map(p => p.y));
      const minHeight = Math.min(...data.map(p => p.y));

      const summary: RunSummary = {
        totalTime: lastPoint.t,
        maxVelocity: maxVelocity,
        finalVelocity: Math.abs(lastPoint.v),
        bounceCount: simulationStateRef.current.bounceCount,
        maxHeight: maxHeight,
        minHeight: minHeight,
      };

      // 공기저항이 활성화된 경우 종단속도 계산
      if (params.airResistanceEnabled && params.k > 0) {
        summary.terminalVelocity = calculateTerminalVelocity(params.m, params.g, params.k);
      }

      return summary;
    },
    [params]
  );

  /**
   * 시뮬레이션 스텝 실행
   */
  const simulationStep = useCallback(() => {
    const simState = simulationStateRef.current;

    if (simState.isComplete) {
      rafLoop.stop();
      return;
    }

    try {
      const currentData = simState.data;
      const lastPoint = currentData[currentData.length - 1];

      if (!lastPoint) {
        throw new Error('시뮬레이션 데이터가 없습니다');
      }

      // 다음 상태 계산
      const nextPoint = integrateEuler(lastPoint, params, PHYSICS_CONSTANTS.TIME_STEP);

      // 지면 충돌 검사
      const { point: collisionPoint, didBounce } = handleGroundCollision(nextPoint, params);

      if (didBounce) {
        simState.bounceCount++;
      }

      // 통계 업데이트
      simState.maxVelocity = Math.max(simState.maxVelocity, Math.abs(collisionPoint.v));
      simState.maxHeight = Math.max(simState.maxHeight, collisionPoint.y);
      simState.minHeight = Math.min(simState.minHeight, collisionPoint.y);

      // 데이터 추가
      simState.data.push(collisionPoint);

      // 현재 상태 업데이트
      setCurrentTime(collisionPoint.t);
      setCurrentPosition(collisionPoint.y);
      setCurrentVelocity(collisionPoint.v);

      // 종료 조건 검사
      if (checkTerminationCondition(collisionPoint, params, simState.bounceCount)) {
        simState.isComplete = true;

        // 데이터 다운샘플링
        const finalData = downsampleSmart(simState.data);
        const summary = calculateSummary(finalData);

        setCurrentData(finalData);
        setCurrentSummary(summary);
        changeState('finished');

        onComplete?.(summary, finalData);
        rafLoop.stop();
        return;
      }

      // 최대 데이터 포인트 수 체크 (메모리 보호)
      if (simState.data.length >= PHYSICS_CONSTANTS.MAX_DATA_POINTS * 2) {
        // 중간 다운샘플링
        simState.data = downsampleSmart(simState.data, PHYSICS_CONSTANTS.MAX_DATA_POINTS);
      }

      // UI 업데이트 (매 프레임마다 업데이트하지 않고 간헐적으로)
      const currentTime = performance.now();
      if (currentTime - simState.startTime > 16) {
        // ~60fps
        setCurrentData([...simState.data]);
        simState.startTime = currentTime;
      }
    } catch (error) {
      console.error('시뮬레이션 스텝 에러:', error);
      simState.isComplete = true;
      changeState('idle');
      rafLoop.stop();
      onError?.(error instanceof Error ? error : new Error('시뮬레이션 에러'));
    }
  }, [params, calculateSummary, changeState, onComplete, onError, rafLoop]);

  /**
   * 시뮬레이션 시작
   */
  const start = useCallback(() => {
    try {
      if (state === 'running') {
        return; // 이미 실행 중
      }

      resetSimulationData();

      // 초기 상태 설정
      const initialPoint = calculateInitialState();
      simulationStateRef.current = {
        data: [initialPoint],
        bounceCount: 0,
        isComplete: false,
        startTime: performance.now(),
        maxVelocity: Math.abs(initialPoint.v),
        maxHeight: initialPoint.y,
        minHeight: initialPoint.y,
      };

      setCurrentData([initialPoint]);
      setCurrentTime(initialPoint.t);
      setCurrentPosition(initialPoint.y);
      setCurrentVelocity(initialPoint.v);

      changeState('running');
      rafLoop.start(simulationStep);
    } catch (error) {
      console.error('시뮬레이션 시작 에러:', error);
      onError?.(error instanceof Error ? error : new Error('시뮬레이션 시작 실패'));
    }
  }, [state, resetSimulationData, calculateInitialState, changeState, rafLoop, simulationStep, onError]);

  /**
   * 시뮬레이션 재시작
   */
  const restart = useCallback(() => {
    rafLoop.stop();
    changeState('idle');
    setTimeout(() => start(), 100); // 약간의 지연 후 재시작
  }, [rafLoop, changeState, start]);

  /**
   * 시뮬레이션 일시정지
   */
  const pause = useCallback(() => {
    if (state === 'running') {
      rafLoop.pause();
      changeState('paused');
    }
  }, [state, rafLoop, changeState]);

  /**
   * 시뮬레이션 재개
   */
  const resume = useCallback(() => {
    if (state === 'paused') {
      rafLoop.resume(simulationStep);
      changeState('running');
    }
  }, [state, rafLoop, simulationStep, changeState]);

  /**
   * 시뮬레이션 정지 및 초기화
   */
  const stop = useCallback(() => {
    rafLoop.stop();
    resetSimulationData();
    changeState('idle');
  }, [rafLoop, resetSimulationData, changeState]);

  /**
   * 현재 시뮬레이션 컨텍스트 상태 반환
   */
  const getContextState = useCallback((): SimulationContextState => {
    return {
      state,
      params,
      currentData,
      currentSummary,
      currentTime,
      currentPosition,
      currentVelocity,
    };
  }, [state, params, currentData, currentSummary, currentTime, currentPosition, currentVelocity]);

  return {
    // 상태
    state,
    params,
    currentData,
    currentSummary,
    currentTime,
    currentPosition,
    currentVelocity,

    // 제어 함수
    start,
    restart,
    pause,
    resume,
    stop,

    // 설정 함수
    setParams: setSimulationParams,
    resetParams,

    // 유틸리티
    getContextState,
  };
};
