/**
 * 시뮬레이션 상태 표시 컴포넌트
 * 현재 상태, 시간, 속도, 높이 등을 실시간으로 표시
 */

import { useMemo } from 'react';
import {
  Clock,
  Gauge,
  MapPin,
  TrendingUp,
  Zap,
  Target,
  Timer,
  BarChart3,
} from 'lucide-react';
import { Card, Badge, cn } from '@/components/ui';
import { Formatter } from '@/utils/physics';
import type { SimulationContextState } from '@/types/simulation.types';

interface ReadoutProps {
  /** 시뮬레이션 상태 */
  simulation: SimulationContextState;
  /** 사용자 정의 클래스명 */
  className?: string;
  /** 컴팩트 모드 (간소화된 표시) */
  compact?: boolean;
  /** 표시할 항목들 선택 */
  items?: Array<
    'time' | 'position' | 'velocity' | 'acceleration' | 'energy' | 'summary'
  >;
}

/**
 * 시뮬레이션 상태 표시 컴포넌트
 * @param props - Readout props
 * @returns Readout 컴포넌트
 */
export const Readout = ({
  simulation,
  className,
  compact = false,
  items = ['time', 'position', 'velocity', 'acceleration', 'energy', 'summary'],
}: ReadoutProps) => {
  /**
   * 현재 가속도 계산
   */
  const currentAcceleration = useMemo(() => {
    const { currentData } = simulation;
    if (currentData.length === 0) return 0;
    return currentData[currentData.length - 1]?.a || 0;
  }, [simulation]);

  /**
   * 에너지 계산
   */
  const energyData = useMemo(() => {
    const { currentData, params } = simulation;
    if (currentData.length === 0) return null;

    const latest = currentData[currentData.length - 1];
    if (!latest) return null;

    const m = params.m;
    const g = params.g;
    const h = Math.max(0, params.h0 - latest.y);
    const v = Math.abs(latest.v);

    const potentialEnergy = m * g * h;
    const kineticEnergy = 0.5 * m * v * v;
    const totalEnergy = potentialEnergy + kineticEnergy;

    return {
      potential: potentialEnergy,
      kinetic: kineticEnergy,
      total: totalEnergy,
    };
  }, [simulation]);

  /**
   * 실시간 데이터
   */
  const realtimeData = useMemo(() => {
    const { currentData } = simulation;
    if (currentData.length === 0) return null;
    return currentData[currentData.length - 1];
  }, [simulation]);

  /**
   * 요약 통계
   */
  const summaryStats = useMemo(() => {
    const { currentData } = simulation;
    if (!realtimeData) return null;

    return {
      maxVelocity: Math.max(...currentData.map((d) => Math.abs(d.v))),
      totalTime: realtimeData.t,
      currentHeight: Math.max(0, simulation.params.h0 - realtimeData.y),
    };
  }, [simulation, realtimeData]);

  /**
   * 개별 읽기 항목 컴포넌트
   */
  const ReadoutItem = ({
    icon: Icon,
    label,
    value,
    unit,
    variant = 'secondary',
  }: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    value: string;
    unit?: string;
    variant?: 'secondary' | 'success' | 'warning' | 'error' | 'info';
  }) => (
    <div className="flex items-center justify-between p-3 border-b border-gray-100 last:border-b-0">
      <div className="flex items-center space-x-2">
        <Icon className="w-4 h-4 text-gray-500" />
        <span
          className={cn(
            'font-medium text-gray-700',
            compact ? 'text-sm' : 'text-base'
          )}
        >
          {label}
        </span>
      </div>
      <div className="flex items-center space-x-1">
        <Badge variant={variant} size="sm">
          {value}
          {unit && <span className="ml-1 text-xs opacity-75">{unit}</span>}
        </Badge>
      </div>
    </div>
  );

  return (
    <Card className={cn('overflow-hidden w-80', className)}>
      {/* 헤더 */}
      <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
        <h3
          className={cn(
            'font-semibold text-gray-800',
            compact ? 'text-base' : 'text-lg'
          )}
        >
          실시간 상태
        </h3>
      </div>

      {/* 콘텐츠 */}
      <div className="divide-y divide-gray-100">
        {/* 시간 정보 */}
        {items.includes('time') && (
          <ReadoutItem
            icon={Clock}
            label="경과 시간"
            value={realtimeData ? Formatter.time(realtimeData.t) : '0.00 s'}
            variant="info"
          />
        )}

        {/* 위치 정보 */}
        {items.includes('position') && (
          <ReadoutItem
            icon={MapPin}
            label="현재 높이"
            value={
              realtimeData
                ? Formatter.distance(
                    Math.max(0, simulation.params.h0 - realtimeData.y)
                  )
                : Formatter.distance(simulation.params.h0)
            }
            variant="secondary"
          />
        )}

        {/* 속도 정보 */}
        {items.includes('velocity') && (
          <ReadoutItem
            icon={Gauge}
            label="현재 속도"
            value={
              realtimeData
                ? Formatter.velocity(Math.abs(realtimeData.v))
                : '0.00 m/s'
            }
            variant={
              realtimeData && Math.abs(realtimeData.v) > 10
                ? 'warning'
                : 'success'
            }
          />
        )}

        {/* 가속도 정보 */}
        {items.includes('acceleration') && (
          <ReadoutItem
            icon={TrendingUp}
            label="가속도"
            value={
              realtimeData
                ? Formatter.acceleration(currentAcceleration)
                : Formatter.acceleration(simulation.params.g)
            }
            variant="secondary"
          />
        )}

        {/* 에너지 정보 */}
        {items.includes('energy') && (
          <>
            <ReadoutItem
              icon={Zap}
              label="위치 에너지"
              value={
                energyData
                  ? energyData.potential.toFixed(1)
                  : (
                      simulation.params.m *
                      simulation.params.g *
                      simulation.params.h0
                    ).toFixed(1)
              }
              unit="J"
              variant="info"
            />
            <ReadoutItem
              icon={Target}
              label="운동 에너지"
              value={energyData ? energyData.kinetic.toFixed(1) : '0.0'}
              unit="J"
              variant="success"
            />
            <ReadoutItem
              icon={BarChart3}
              label="총 에너지"
              value={
                energyData
                  ? energyData.total.toFixed(1)
                  : (
                      simulation.params.m *
                      simulation.params.g *
                      simulation.params.h0
                    ).toFixed(1)
              }
              unit="J"
              variant="secondary"
            />
          </>
        )}

        {/* 요약 통계 */}
        {items.includes('summary') && (
          <>
            <ReadoutItem
              icon={Timer}
              label="최대 속도"
              value={
                summaryStats
                  ? Formatter.velocity(summaryStats.maxVelocity)
                  : '0.00 m/s'
              }
              variant="warning"
            />
          </>
        )}
      </div>

      {/* 상태 표시 */}
      <div className="px-4 py-3 bg-gray-50 border-t border-gray-200">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">상태:</span>
          <Badge
            variant={
              simulation.state === 'idle'
                ? 'secondary'
                : simulation.state === 'running'
                ? 'success'
                : simulation.state === 'paused'
                ? 'warning'
                : 'info'
            }
            size="sm"
          >
            {simulation.state === 'idle' && '대기 중'}
            {simulation.state === 'running' && '실행 중'}
            {simulation.state === 'paused' && '일시정지'}
            {simulation.state === 'finished' && '완료'}
          </Badge>
        </div>
      </div>
    </Card>
  );
};
