/**
 * 시뮬레이션 관련 타입 정의
 */

/**
 * 시뮬레이션 실행 파라미터
 */
export interface RunParams {
  /** 초기 높이 (m) */
  h0: number;
  /** 중력 가속도 (m/s²) */
  g: number;
  /** 초기 속도 (m/s) */
  v0: number;
  /** 반발계수 (0~1) */
  e: number;
  /** 질량 (kg) */
  m: number;
  /** 공기저항 계수 */
  k: number;
  /** 공기저항 활성화 여부 */
  airResistanceEnabled: boolean;
}

/**
 * 시뮬레이션 상태
 */
export type SimulationState = 'idle' | 'running' | 'paused' | 'finished';

/**
 * 시뮬레이션 시계열 데이터 포인트
 */
export interface RunPoint {
  /** 시간 (s) */
  t: number;
  /** 위치 (m) */
  y: number;
  /** 속도 (m/s) */
  v: number;
  /** 가속도 (m/s²) */
  a: number;
  /** 위치 에너지 (J) */
  E_p: number;
  /** 운동 에너지 (J) */
  E_k: number;
  /** 총 에너지 (J) */
  E_total: number;
}

/**
 * 실행 결과 요약
 */
export interface RunSummary {
  /** 총 낙하 시간 (s) */
  totalTime: number;
  /** 최대 속도 (m/s) */
  maxVelocity: number;
  /** 최종 속도 (m/s) */
  finalVelocity: number;
  /** 충돌 횟수 */
  bounceCount: number;
  /** 최고 높이 (m) */
  maxHeight: number;
  /** 최저 높이 (m) */
  minHeight: number;
  /** 종단 속도 (m/s) - 공기저항 고려 시 */
  terminalVelocity?: number;
}

/**
 * 실행 이력 레코드
 */
export interface RunRecord {
  /** 고유 ID */
  id: string;
  /** 실행 시각 */
  timestamp: number;
  /** 입력 파라미터 */
  params: RunParams;
  /** 결과 요약 */
  summary: RunSummary;
  /** 시계열 데이터 */
  data: RunPoint[];
}

/**
 * 시뮬레이션 컨텍스트 상태
 */
export interface SimulationContextState {
  /** 현재 상태 */
  state: SimulationState;
  /** 현재 파라미터 */
  params: RunParams;
  /** 현재 실행 데이터 */
  currentData: RunPoint[];
  /** 현재 결과 요약 */
  currentSummary: RunSummary | null;
  /** 현재 시간 */
  currentTime: number;
  /** 현재 위치 */
  currentPosition: number;
  /** 현재 속도 */
  currentVelocity: number;
}

/**
 * 키 조합 인식 상태
 */
export interface KeyComboState {
  /** 마지막 Space 키 입력 시각 */
  lastSpaceTime: number;
  /** 연속 Space 키 입력 횟수 */
  spaceCount: number;
  /** 더블클릭 인식 기준 시간 (ms) */
  doubleClickThreshold: number;
  /** 트리플클릭 인식 기준 시간 (ms) */
  tripleClickThreshold: number;
}

/**
 * 그래프 표시 옵션
 */
export interface ChartOptions {
  /** 그래프 타입 */
  type: 'position' | 'velocity' | 'acceleration' | 'energy' | 'phase';
  /** 단위 변환 옵션 */
  units: {
    position: 'm' | 'cm' | 'mm';
    velocity: 'm/s' | 'km/h' | 'cm/s';
    time: 's' | 'ms';
  };
  /** 범례 표시 여부 */
  showLegend: boolean;
  /** 그리드 표시 여부 */
  showGrid: boolean;
  /** 툴팁 표시 여부 */
  showTooltip: boolean;
}

/**
 * 물리 상수
 */
export const PHYSICS_CONSTANTS = {
  /** 표준 중력 가속도 (m/s²) */
  STANDARD_GRAVITY: 9.80665,
  /** 픽셀-미터 변환 비율 (px/m) */
  PIXEL_TO_METER: 100,
  /** 시뮬레이션 시간 스텝 (s) */
  TIME_STEP: 1 / 60,
  /** 속도 임계값 (정지 판정용) */
  VELOCITY_THRESHOLD: 0.01,
  /** 최대 충돌 횟수 */
  MAX_BOUNCES: 5,
  /** 최대 데이터 포인트 수 */
  MAX_DATA_POINTS: 5000,
} as const;

/**
 * 기본 파라미터
 */
export const DEFAULT_PARAMS: RunParams = {
  h0: 5,
  g: PHYSICS_CONSTANTS.STANDARD_GRAVITY,
  v0: 0,
  e: 0,
  m: 1,
  k: 0,
  airResistanceEnabled: false,
};
