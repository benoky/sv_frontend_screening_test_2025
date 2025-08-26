/**
 * 시계열 데이터 다운샘플링 유틸리티
 * 성능 최적화를 위해 데이터 포인트 수를 제한
 */

import type { RunPoint } from '@/types/simulation.types';
import { PHYSICS_CONSTANTS } from '@/types/simulation.types';

/**
 * LTTB (Largest-Triangle-Three-Buckets) 알고리즘을 이용한 다운샘플링
 * 시각적으로 중요한 포인트를 보존하면서 데이터 포인트 수를 줄임
 * @param data - 원본 데이터 배열
 * @param targetPoints - 목표 데이터 포인트 수
 * @returns 다운샘플링된 데이터 배열
 */
export function downsampleLTTB(data: RunPoint[], targetPoints: number): RunPoint[] {
  if (data.length <= targetPoints) {
    return data;
  }

  if (targetPoints < 3) {
    // 최소 3개 포인트 필요 (시작, 중간, 끝)
    return [data[0], data[Math.floor(data.length / 2)], data[data.length - 1]];
  }

  const bucketSize = (data.length - 2) / (targetPoints - 2);
  const result: RunPoint[] = [];

  // 첫 번째 포인트는 항상 포함
  result.push(data[0]);

  for (let i = 1; i < targetPoints - 1; i++) {
    const bucketStart = Math.floor(i * bucketSize) + 1;
    const bucketEnd = Math.floor((i + 1) * bucketSize) + 1;

    // 다음 버킷의 평균 포인트 계산
    const nextBucketStart = bucketEnd;
    let nextBucketEnd = Math.floor((i + 2) * bucketSize) + 1;
    if (nextBucketEnd >= data.length) {
      nextBucketEnd = data.length - 1;
    }

    let avgNextX = 0;
    let avgNextY = 0;
    let avgNextCount = 0;

    for (let j = nextBucketStart; j < nextBucketEnd; j++) {
      avgNextX += data[j].t;
      avgNextY += data[j].y;
      avgNextCount++;
    }

    if (avgNextCount > 0) {
      avgNextX /= avgNextCount;
      avgNextY /= avgNextCount;
    }

    // 현재 버킷에서 가장 큰 삼각형을 만드는 포인트 찾기
    let maxArea = -1;
    let selectedPoint = data[bucketStart];

    const prevPoint = result[result.length - 1];

    for (let j = bucketStart; j < bucketEnd; j++) {
      const currentPoint = data[j];

      // 삼각형 넓이 계산
      const area =
        Math.abs(
          (prevPoint.t - avgNextX) * (currentPoint.y - prevPoint.y) -
            (prevPoint.t - currentPoint.t) * (avgNextY - prevPoint.y)
        ) * 0.5;

      if (area > maxArea) {
        maxArea = area;
        selectedPoint = currentPoint;
      }
    }

    result.push(selectedPoint);
  }

  // 마지막 포인트는 항상 포함
  result.push(data[data.length - 1]);

  return result;
}

/**
 * 균등 간격 다운샘플링
 * 데이터를 균등한 간격으로 샘플링
 * @param data - 원본 데이터 배열
 * @param targetPoints - 목표 데이터 포인트 수
 * @returns 다운샘플링된 데이터 배열
 */
export function downsampleUniform(data: RunPoint[], targetPoints: number): RunPoint[] {
  if (data.length <= targetPoints) {
    return data;
  }

  const step = (data.length - 1) / (targetPoints - 1);
  const result: RunPoint[] = [];

  for (let i = 0; i < targetPoints; i++) {
    const index = Math.round(i * step);
    result.push(data[index]);
  }

  return result;
}

/**
 * 최대/최소값 보존 다운샘플링
 * 시각적으로 중요한 극값들을 보존
 * @param data - 원본 데이터 배열
 * @param targetPoints - 목표 데이터 포인트 수
 * @param valueKey - 비교할 값의 키 ('y', 'v', 'a' 등)
 * @returns 다운샘플링된 데이터 배열
 */
export function downsamplePreserveExtremes(
  data: RunPoint[],
  targetPoints: number,
  valueKey: keyof Pick<RunPoint, 'y' | 'v' | 'a'> = 'y'
): RunPoint[] {
  if (data.length <= targetPoints) {
    return data;
  }

  const bucketSize = Math.floor(data.length / targetPoints);
  const result: RunPoint[] = [];

  for (let i = 0; i < targetPoints; i++) {
    const bucketStart = i * bucketSize;
    const bucketEnd = Math.min((i + 1) * bucketSize, data.length);

    if (bucketStart >= data.length) break;

    let minPoint = data[bucketStart];
    let maxPoint = data[bucketStart];

    // 버킷 내에서 최대/최소값 찾기
    for (let j = bucketStart + 1; j < bucketEnd; j++) {
      if (data[j][valueKey] < minPoint[valueKey]) {
        minPoint = data[j];
      }
      if (data[j][valueKey] > maxPoint[valueKey]) {
        maxPoint = data[j];
      }
    }

    // 시간순으로 정렬하여 추가
    if (minPoint.t < maxPoint.t) {
      if (result.length === 0 || result[result.length - 1].t < minPoint.t) {
        result.push(minPoint);
      }
      if (result.length === 0 || result[result.length - 1].t < maxPoint.t) {
        result.push(maxPoint);
      }
    } else {
      if (result.length === 0 || result[result.length - 1].t < maxPoint.t) {
        result.push(maxPoint);
      }
      if (result.length === 0 || result[result.length - 1].t < minPoint.t) {
        result.push(minPoint);
      }
    }
  }

  // 타겟 포인트 수를 초과한 경우 추가 다운샘플링
  if (result.length > targetPoints) {
    return downsampleUniform(result, targetPoints);
  }

  return result;
}

/**
 * 적응형 다운샘플링
 * 데이터의 변화율에 따라 적응적으로 샘플링 밀도를 조절
 * @param data - 원본 데이터 배열
 * @param targetPoints - 목표 데이터 포인트 수
 * @param valueKey - 비교할 값의 키
 * @param threshold - 변화율 임계값
 * @returns 다운샘플링된 데이터 배열
 */
export function downsampleAdaptive(
  data: RunPoint[],
  targetPoints: number,
  valueKey: keyof Pick<RunPoint, 'y' | 'v' | 'a'> = 'y',
  threshold: number = 0.1
): RunPoint[] {
  if (data.length <= targetPoints) {
    return data;
  }

  const result: RunPoint[] = [data[0]]; // 첫 번째 포인트는 항상 포함
  let lastIncludedIndex = 0;

  for (let i = 1; i < data.length - 1; i++) {
    const current = data[i];
    const last = data[lastIncludedIndex];
    const next = data[i + 1];

    // 변화율 계산 (2차 미분 근사)
    const changeRate = Math.abs(
      (next[valueKey] - current[valueKey]) / (next.t - current.t) -
        (current[valueKey] - last[valueKey]) / (current.t - last.t)
    );

    // 변화율이 임계값을 초과하거나 결과 배열이 타겟보다 적은 경우
    if (changeRate > threshold || result.length < targetPoints / 2) {
      result.push(current);
      lastIncludedIndex = i;
    }
  }

  // 마지막 포인트는 항상 포함
  result.push(data[data.length - 1]);

  // 타겟 포인트 수를 초과한 경우 LTTB로 추가 다운샘플링
  if (result.length > targetPoints) {
    return downsampleLTTB(result, targetPoints);
  }

  return result;
}

/**
 * 스마트 다운샘플링
 * 상황에 따라 최적의 다운샘플링 알고리즘을 선택
 * @param data - 원본 데이터 배열
 * @param targetPoints - 목표 데이터 포인트 수 (기본값: MAX_DATA_POINTS)
 * @param options - 다운샘플링 옵션
 * @returns 다운샘플링된 데이터 배열
 */
export function downsampleSmart(
  data: RunPoint[],
  targetPoints: number = PHYSICS_CONSTANTS.MAX_DATA_POINTS,
  options: {
    preserveExtremes?: boolean;
    valueKey?: keyof Pick<RunPoint, 'y' | 'v' | 'a'>;
    adaptiveThreshold?: number;
  } = {}
): RunPoint[] {
  const { preserveExtremes = false, valueKey = 'y', adaptiveThreshold = 0.1 } = options;

  if (data.length <= targetPoints) {
    return data;
  }

  // 데이터의 특성에 따라 알고리즘 선택
  if (preserveExtremes) {
    return downsamplePreserveExtremes(data, targetPoints, valueKey);
  }

  // 데이터 변화가 급격한 경우 적응형 다운샘플링
  const totalVariation = calculateTotalVariation(data, valueKey);
  const avgVariation = totalVariation / data.length;

  if (avgVariation > adaptiveThreshold) {
    return downsampleAdaptive(data, targetPoints, valueKey, adaptiveThreshold);
  }

  // 기본적으로 LTTB 사용 (시각적 품질이 좋음)
  return downsampleLTTB(data, targetPoints);
}

/**
 * 데이터의 총 변화량 계산
 * @param data - 데이터 배열
 * @param valueKey - 비교할 값의 키
 * @returns 총 변화량
 */
function calculateTotalVariation(data: RunPoint[], valueKey: keyof Pick<RunPoint, 'y' | 'v' | 'a'>): number {
  let totalVariation = 0;

  for (let i = 1; i < data.length; i++) {
    totalVariation += Math.abs(data[i][valueKey] - data[i - 1][valueKey]);
  }

  return totalVariation;
}
