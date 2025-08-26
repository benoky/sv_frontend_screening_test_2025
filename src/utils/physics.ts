/**
 * 물리 계산 관련 순수 함수들
 */

import type { RunParams, RunPoint } from '@/types/simulation.types';
import { PHYSICS_CONSTANTS } from '@/types/simulation.types';

/**
 * 종단 속도 계산 (공기저항 고려)
 * v_terminal = sqrt(mg/k)
 * @param m - 질량 (kg)
 * @param g - 중력 가속도 (m/s²)
 * @param k - 공기저항 계수
 * @returns 종단 속도 (m/s)
 */
export function calculateTerminalVelocity(m: number, g: number, k: number): number {
  if (k <= 0) return Infinity;
  return Math.sqrt((m * g) / k);
}

/**
 * 공기저항을 고려한 가속도 계산
 * a = g - (k/m) * v²
 * @param v - 현재 속도 (m/s)
 * @param params - 시뮬레이션 파라미터
 * @returns 가속도 (m/s²)
 */
export function calculateAcceleration(v: number, params: RunParams): number {
  const { g, m, k, airResistanceEnabled } = params;

  if (!airResistanceEnabled || k <= 0) {
    return g;
  }

  // 공기저항 = (k/m) * v²
  const airResistance = (k / m) * v * v;
  return g - airResistance;
}

/**
 * 위치 에너지 계산
 * E_p = mgh (h는 지면으로부터의 높이)
 * @param y - 현재 위치 (m, y축 아래로 증가)
 * @param params - 시뮬레이션 파라미터
 * @returns 위치 에너지 (J)
 */
export function calculatePotentialEnergy(y: number, params: RunParams): number {
  const { m, g, h0 } = params;
  const heightFromGround = h0 - y; // 지면으로부터의 높이
  return m * g * Math.max(0, heightFromGround);
}

/**
 * 운동 에너지 계산
 * E_k = (1/2) * m * v²
 * @param v - 현재 속도 (m/s)
 * @param params - 시뮬레이션 파라미터
 * @returns 운동 에너지 (J)
 */
export function calculateKineticEnergy(v: number, params: RunParams): number {
  const { m } = params;
  return 0.5 * m * v * v;
}

/**
 * 총 에너지 계산
 * E_total = E_p + E_k
 * @param y - 현재 위치 (m)
 * @param v - 현재 속도 (m/s)
 * @param params - 시뮬레이션 파라미터
 * @returns 총 에너지 (J)
 */
export function calculateTotalEnergy(y: number, v: number, params: RunParams): number {
  const E_p = calculatePotentialEnergy(y, params);
  const E_k = calculateKineticEnergy(v, params);
  return E_p + E_k;
}

/**
 * 오일러 적분법을 이용한 다음 상태 계산 (에너지 보존 보정 포함)
 * @param currentPoint - 현재 상태
 * @param params - 시뮬레이션 파라미터
 * @param dt - 시간 스텝 (s)
 * @returns 다음 상태
 */
export function integrateEuler(
  currentPoint: RunPoint,
  params: RunParams,
  dt: number = PHYSICS_CONSTANTS.TIME_STEP
): RunPoint {
  const { t, y, v } = currentPoint;
  const { h0, m, g, airResistanceEnabled } = params;

  // 가속도 계산
  const a = calculateAcceleration(v, params);

  // 다음 상태 계산
  const nextT = t + dt;
  let nextV = v + a * dt;
  let nextY = y + v * dt + 0.5 * a * dt * dt;

  // 공기저항이 없는 경우에만 에너지 보존 보정 적용
  if (!airResistanceEnabled) {
    // 초기 총 에너지 (v0=0 가정으로 mgh0)
    const initialTotalEnergy = m * g * h0;

    // 현재 계산된 에너지
    const currentE_p = calculatePotentialEnergy(nextY, params);
    const currentE_k = calculateKineticEnergy(nextV, params);
    const currentTotalEnergy = currentE_p + currentE_k;

    // 에너지가 초기값을 초과하는 경우 보정
    if (currentTotalEnergy > initialTotalEnergy * 1.001) {
      // 0.1% 허용 오차
      // 위치 에너지는 그대로 두고 운동 에너지만 조정
      const correctedE_k = initialTotalEnergy - currentE_p;
      if (correctedE_k >= 0) {
        const correctedSpeed = Math.sqrt((2 * correctedE_k) / m);
        nextV = nextV >= 0 ? correctedSpeed : -correctedSpeed;
      }
    }

    // 위치가 초기 높이보다 위로 올라가지 않도록 제한
    if (nextY < 0) {
      // y=0이 초기 높이, 음수는 초기 높이보다 위
      nextY = 0;
      // 정점에서는 속도가 0
      if (nextV < 0) {
        nextV = 0;
      }
    }
  }

  // 최종 에너지 계산
  const E_p = calculatePotentialEnergy(nextY, params);
  const E_k = calculateKineticEnergy(nextV, params);
  const E_total = E_p + E_k;

  return {
    t: nextT,
    y: nextY,
    v: nextV,
    a,
    E_p,
    E_k,
    E_total,
  };
}

/**
 * 지면 충돌 검사 및 반발 처리
 * @param point - 현재 상태
 * @param params - 시뮬레이션 파라미터
 * @returns 충돌 처리된 상태 { point, didBounce }
 */
export function handleGroundCollision(point: RunPoint, params: RunParams): { point: RunPoint; didBounce: boolean } {
  const { h0, e, m, g } = params;
  const groundLevel = h0; // 지면 레벨

  if (point.y >= groundLevel && point.v > 0) {
    // 지면에 도달하고 아래로 이동 중인 경우
    let bouncedV = -point.v * e; // 기본 반발 속도

    // 완전탄성충돌(e≥0.99) 시 에너지 보존 엄격 적용
    if (e >= 0.99) {
      // 지면 충돌 순간의 이론적 속도로 보정
      const theoreticalSpeed = Math.sqrt(2 * g * h0);
      bouncedV = -Math.min(theoreticalSpeed, Math.abs(point.v));
    } else {
      // 일반적인 비탄성충돌
      bouncedV = -Math.abs(point.v) * e;
    }

    // 반발 후 최대 도달 높이가 초기 높이를 초과하지 않도록 보정
    const bounceEnergy = 0.5 * m * bouncedV * bouncedV;
    const maxReachableHeight = bounceEnergy / (m * g);

    if (maxReachableHeight > h0 * (e * e + 0.001)) {
      // 수치 오차 허용 범위
      // 에너지가 너무 크면 속도를 조정
      const correctedSpeed = Math.sqrt(2 * g * h0 * e * e);
      bouncedV = bouncedV > 0 ? correctedSpeed : -correctedSpeed;
    }

    const bouncedPoint: RunPoint = {
      ...point,
      y: groundLevel, // 지면 레벨로 위치 조정
      v: bouncedV,
      E_k: calculateKineticEnergy(bouncedV, params),
      E_p: 0, // 지면에서는 위치 에너지가 0
      E_total: calculateKineticEnergy(bouncedV, params), // 지면에서 총 에너지는 운동 에너지만
    };

    return {
      point: bouncedPoint,
      didBounce: true,
    };
  }

  return {
    point,
    didBounce: false,
  };
}

/**
 * 시뮬레이션 종료 조건 검사
 * @param point - 현재 상태
 * @param params - 시뮬레이션 파라미터
 * @param bounceCount - 현재 충돌 횟수
 * @returns 종료 여부
 */
export function checkTerminationCondition(point: RunPoint, params: RunParams, bounceCount: number): boolean {
  const { e } = params;
  const { y, v } = point;
  const groundLevel = params.h0;

  // 반발계수가 0인 경우: 첫 번째 접지 후 정지
  if (e === 0 && y >= groundLevel && Math.abs(v) < PHYSICS_CONSTANTS.VELOCITY_THRESHOLD) {
    return true;
  }

  // 반발계수가 0보다 큰 경우: 충돌 5회 또는 속도가 임계값 이하
  if (e > 0) {
    if (bounceCount >= PHYSICS_CONSTANTS.MAX_BOUNCES) {
      return true;
    }
    if (y >= groundLevel && Math.abs(v) < PHYSICS_CONSTANTS.VELOCITY_THRESHOLD) {
      return true;
    }
  }

  return false;
}

/**
 * 단위 변환 유틸리티들
 */
export const UnitConverter = {
  // 길이 변환
  meterToCentimeter: (m: number) => m * 100,
  meterToMillimeter: (m: number) => m * 1000,
  centimeterToMeter: (cm: number) => cm / 100,
  millimeterToMeter: (mm: number) => mm / 1000,

  // 속도 변환
  mpsToKmph: (mps: number) => mps * 3.6,
  mpsToMmps: (mps: number) => mps * 1000,
  kmphToMps: (kmph: number) => kmph / 3.6,
  mmpsToMps: (mmps: number) => mmps / 1000,

  // 시간 변환
  secondToMillisecond: (s: number) => s * 1000,
  millisecondToSecond: (ms: number) => ms / 1000,

  // 픽셀 변환 (Canvas 렌더링용)
  meterToPixel: (m: number) => m * PHYSICS_CONSTANTS.PIXEL_TO_METER,
  pixelToMeter: (px: number) => px / PHYSICS_CONSTANTS.PIXEL_TO_METER,
} as const;

/**
 * 포맷터 유틸리티들
 */
export const Formatter = {
  /**
   * 숫자를 소수점 자리수로 포맷
   */
  toFixed: (value: number, digits: number = 2) => value.toFixed(digits),

  /**
   * 위치 값 포맷 (단위 포함)
   */
  position: (value: number, unit: 'm' | 'cm' | 'mm' = 'm') => {
    let converted = value;
    switch (unit) {
      case 'cm':
        converted = UnitConverter.meterToCentimeter(value);
        break;
      case 'mm':
        converted = UnitConverter.meterToMillimeter(value);
        break;
    }
    return `${converted.toFixed(2)} ${unit}`;
  },

  /**
   * 거리 값 포맷 (position의 별칭)
   */
  distance: (value: number, unit: 'm' | 'cm' | 'mm' = 'm') => {
    return Formatter.position(value, unit);
  },

  /**
   * 속도 값 포맷 (단위 포함)
   */
  velocity: (value: number, unit: 'm/s' | 'km/h' | 'cm/s' = 'm/s') => {
    let converted = value;
    let unitStr = unit;
    switch (unit) {
      case 'km/h':
        converted = UnitConverter.mpsToKmph(value);
        break;
      case 'cm/s':
        converted = UnitConverter.mpsToMmps(value);
        unitStr = 'cm/s';
        break;
    }
    return `${converted.toFixed(2)} ${unitStr}`;
  },

  /**
   * 가속도 값 포맷 (단위 포함)
   */
  acceleration: (value: number, unit: 'm/s²' = 'm/s²') => {
    return `${value.toFixed(2)} ${unit}`;
  },

  /**
   * 시간 값 포맷 (단위 포함)
   */
  time: (value: number, unit: 's' | 'ms' = 's') => {
    let converted = value;
    switch (unit) {
      case 'ms':
        converted = UnitConverter.secondToMillisecond(value);
        break;
    }
    return `${converted.toFixed(2)} ${unit}`;
  },

  /**
   * 에너지 값 포맷
   */
  energy: (value: number) => `${value.toFixed(3)} J`,
} as const;
