/**
 * 시뮬레이션 상태 실시간 표시 컴포넌트
 */

import { Clock, MapPin, Zap, Activity } from 'lucide-react';
import type { SimulationContextState, RunSummary } from '@/types/simulation.types';
import { Formatter } from '@/utils/physics';

interface StatusReadoutProps {
  /** 시뮬레이션 상태 */
  simulation: SimulationContextState;
  /** 사용자 정의 클래스명 */
  className?: string;
}

/**
 * 시뮬레이션 상태 실시간 표시 컴포넌트
 */
export const StatusReadout = ({ simulation, className }: StatusReadoutProps) => {
  const { state, currentTime, currentPosition, currentVelocity, currentSummary, params } = simulation;

  /**
   * 상태 카드 컴포넌트
   */
  const StatusCard = ({
    icon: Icon,
    label,
    value,
    unit,
    description,
  }: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    value: string | number;
    unit?: string;
    description?: string;
  }) => {
    return (
      <div className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
        <div className="flex items-center space-x-2 mb-2">
          <Icon className="w-4 h-4 text-blue-600" />
          <span className="text-sm font-medium text-gray-600">{label}</span>
        </div>
        <div className="flex items-baseline space-x-1">
          <span className="text-2xl font-bold text-gray-900">{value}</span>
          {unit && <span className="text-sm text-gray-500">{unit}</span>}
        </div>
        {description && (
          <p className="text-xs text-gray-500 mt-1">{description}</p>
        )}
      </div>
    );
  };

  /**
   * 요약 통계 카드
   */
  const SummaryCard = ({ summary }: { summary: RunSummary }) => {
    return (
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-200">
        <h3 className="text-lg font-semibold text-blue-900 mb-3">실험 결과</h3>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
          <div>
            <span className="text-blue-600 font-medium">총 시간</span>
            <p className="text-blue-900 font-bold">{Formatter.time(summary.totalTime)}</p>
          </div>
          <div>
            <span className="text-blue-600 font-medium">최대 속도</span>
            <p className="text-blue-900 font-bold">{Formatter.velocity(summary.maxVelocity)}</p>
          </div>
          <div>
            <span className="text-blue-600 font-medium">충돌 횟수</span>
            <p className="text-blue-900 font-bold">{summary.bounceCount}회</p>
          </div>
          <div>
            <span className="text-blue-600 font-medium">최고 높이</span>
            <p className="text-blue-900 font-bold">{Formatter.position(summary.maxHeight)}</p>
          </div>
          <div>
            <span className="text-blue-600 font-medium">최저 높이</span>
            <p className="text-blue-900 font-bold">{Formatter.position(summary.minHeight)}</p>
          </div>
          <div>
            <span className="text-blue-600 font-medium">최종 속도</span>
            <p className="text-blue-900 font-bold">{Formatter.velocity(summary.finalVelocity)}</p>
          </div>
          {summary.terminalVelocity && (
            <div className="col-span-2 md:col-span-3">
              <span className="text-blue-600 font-medium">종단 속도</span>
              <p className="text-blue-900 font-bold">{Formatter.velocity(summary.terminalVelocity)}</p>
            </div>
          )}
        </div>
      </div>
    );
  };

  if (state === 'idle') {
    return (
      <div className={`space-y-4 ${className}`}>
        <div className="bg-gray-50 p-6 rounded-lg border border-gray-200 text-center">
          <div className="text-gray-400 mb-2">
            <Activity className="w-12 h-12 mx-auto" />
          </div>
          <h3 className="text-lg font-semibold text-gray-600 mb-2">시뮬레이션 대기 중</h3>
          <p className="text-sm text-gray-500">
            Space 키를 두 번 누르거나 시작 버튼을 클릭하여 시뮬레이션을 시작하세요.
          </p>
          <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-gray-600 font-medium">초기 높이</span>
              <p className="text-gray-900 font-bold">{Formatter.position(params.h0)}</p>
            </div>
            <div>
              <span className="text-gray-600 font-medium">중력</span>
              <p className="text-gray-900 font-bold">{Formatter.acceleration(params.g)}</p>
            </div>
            <div>
              <span className="text-gray-600 font-medium">반발계수</span>
              <p className="text-gray-900 font-bold">{params.e.toFixed(2)}</p>
            </div>
            <div>
              <span className="text-gray-600 font-medium">질량</span>
              <p className="text-gray-900 font-bold">{params.m.toFixed(1)} kg</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-4 ${className}`}>
      {/* 실시간 상태 */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatusCard
          icon={Clock}
          label="경과 시간"
          value={Formatter.time(currentTime)}
          description="시뮬레이션 시작 후 경과 시간"
        />
        
        <StatusCard
          icon={MapPin}
          label="현재 위치"
          value={Formatter.position(currentPosition)}
          description={`지면까지 ${Formatter.position(Math.max(0, params.h0 - currentPosition))}`}
        />
        
        <StatusCard
          icon={Zap}
          label="현재 속도"
          value={Formatter.velocity(Math.abs(currentVelocity))}
          description={currentVelocity > 0 ? '하강 중' : currentVelocity < 0 ? '상승 중' : '정지'}
        />
      </div>

      {/* 완료된 경우 요약 표시 */}
      {state === 'finished' && currentSummary && (
        <SummaryCard summary={currentSummary} />
      )}

      {/* 실행 중 추가 정보 */}
      {(state === 'running' || state === 'paused') && (
        <div className="bg-white p-4 rounded-lg border border-gray-200">
          <h3 className="text-sm font-semibold text-gray-700 mb-3">실시간 정보</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-gray-600">지면까지 거리</span>
              <p className="font-bold text-gray-900">
                {Formatter.position(Math.max(0, params.h0 - currentPosition))}
              </p>
            </div>
            <div>
              <span className="text-gray-600">상태</span>
              <p className="font-bold text-gray-900">
                {state === 'running' ? '실행 중' : '일시정지'}
              </p>
            </div>
            <div>
              <span className="text-gray-600">데이터 포인트</span>
              <p className="font-bold text-gray-900">
                {simulation.currentData.length}개
              </p>
            </div>
            <div>
              <span className="text-gray-600">방향</span>
              <p className="font-bold text-gray-900">
                {currentVelocity > 0.01 ? '⬇ 하강' : currentVelocity < -0.01 ? '⬆ 상승' : '⏸ 정지'}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
