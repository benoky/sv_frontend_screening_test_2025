/**
 * 다중 실행 결과 비교 차트 컴포넌트
 * Recharts를 사용하여 여러 실험 결과를 표시
 */

import type { ChartOptions, RunRecord } from '@/types/simulation.types';
import { Formatter } from '@/utils/physics';
import { useMemo, useState, useEffect } from 'react';

// Recharts 컴포넌트들을 동적으로 import
let RechartsComponents: any = null;

interface CompareChartProps {
  /** 비교할 실행 결과들 */
  records: RunRecord[];
  /** 차트 옵션 */
  options: ChartOptions;
  /** 차트 높이 */
  height?: number;
  /** 사용자 정의 클래스명 */
  className?: string;
}

// 차트 색상 팔레트
const CHART_COLORS = [
  '#3b82f6', // blue
  '#ef4444', // red
  '#10b981', // green
  '#f59e0b', // yellow
  '#8b5cf6', // purple
  '#f97316', // orange
  '#06b6d4', // cyan
  '#84cc16', // lime
  '#ec4899', // pink
  '#6b7280', // gray
];

/**
 * 다중 실행 결과 비교 차트 컴포넌트
 * @param props - CompareChart props
 * @returns CompareChart 컴포넌트
 */
const CompareChart = ({
  records,
  options,
  height = 400,
  className,
}: CompareChartProps) => {
  const [isLoading, setIsLoading] = useState(true);
  const [recharts, setRecharts] = useState<any>(null);

  // Recharts 동적 로딩 useEffect
  useEffect(() => {
    const loadRecharts = async () => {
      try {
        const rechartsModule = await import('recharts');
        setRecharts(rechartsModule);
      } catch (error) {
        console.error('Failed to load recharts:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadRecharts();
  }, []);

  // 모든 hooks를 최상단에서 호출
  const chartData = useMemo(() => {
    if (!recharts || records.length === 0) return [];

    // 모든 레코드의 시간 범위 확인
    const maxTime = Math.max(
      ...records.map((record) => record.data[record.data.length - 1]?.t || 0)
    );

    // 시간 스텝 생성 (0.05초 간격)
    const timeStep = 0.05;
    const timePoints = [];
    for (let t = 0; t <= maxTime; t += timeStep) {
      timePoints.push(t);
    }

    // 각 시간 포인트에서 각 레코드의 값 보간
    return timePoints.map((time) => {
      const dataPoint: any = { time };

      records.forEach((record, index) => {
        const data = record.data;
        const recordId = `record_${index}`;

        // 시간에 해당하는 값 보정
        let value = 0;

        if (data.length === 0) {
          value = 0;
        } else if (time <= data[0].t) {
          // 시작 전
          value = getValueFromPoint(data[0], options.type);
        } else if (time >= data[data.length - 1].t) {
          // 종료 후
          value = getValueFromPoint(data[data.length - 1], options.type);
        } else {
          // 보간
          for (let i = 0; i < data.length - 1; i++) {
            if (time >= data[i].t && time <= data[i + 1].t) {
              const t1 = data[i].t;
              const t2 = data[i + 1].t;
              const v1 = getValueFromPoint(data[i], options.type);
              const v2 = getValueFromPoint(data[i + 1], options.type);

              // 선형 보간
              const ratio = (time - t1) / (t2 - t1);
              value = v1 + (v2 - v1) * ratio;
              break;
            }
          }
        }

        dataPoint[recordId] = value;
      });

      return dataPoint;
    });
  }, [recharts, records, options.type]);

  /**
   * Y축 라벨 포맷터
   */
  const formatYAxis = useMemo(() => {
    return (value: number) => {
      switch (options.type) {
        case 'position':
          return Formatter.position(value, options.units.position);
        case 'velocity':
          return Formatter.velocity(value, options.units.velocity);
        case 'acceleration':
          return `${value.toFixed(1)} m/s²`;
        case 'energy':
          return Formatter.energy(value);
        case 'phase':
          return Formatter.velocity(value, options.units.velocity);
        default:
          return value.toFixed(2);
      }
    };
  }, [options.type, options.units]);

  /**
   * X축 라벨 포맷터
   */
  const formatXAxis = useMemo(() => {
    return (value: number) => {
      if (options.type === 'phase') {
        return Formatter.position(value, options.units.position);
      }
      return Formatter.time(value, options.units.time);
    };
  }, [options.type, options.units]);

  /**
   * 툴팁 포맷터
   */
  const formatTooltip = useMemo(() => {
    return (value: number, name: string) => {
      const recordIndex = parseInt(name.split('_')[1]);
      const record = records[recordIndex];
      const label = record ? getRecordLabel(record) : name;

      let formattedValue = '';
      switch (options.type) {
        case 'position':
          formattedValue = Formatter.position(value, options.units.position);
          break;
        case 'velocity':
          formattedValue = Formatter.velocity(value, options.units.velocity);
          break;
        case 'acceleration':
          formattedValue = `${value.toFixed(3)} m/s²`;
          break;
        case 'energy':
          formattedValue = Formatter.energy(value);
          break;
        case 'phase':
          formattedValue = Formatter.velocity(value, options.units.velocity);
          break;
        default:
          formattedValue = value.toFixed(3);
      }

      return [formattedValue, label];
    };
  }, [records, options.type, options.units]);

  /**
   * 차트 제목
   */
  const chartTitle = useMemo(() => {
    switch (options.type) {
      case 'position':
        return '위치-시간 그래프';
      case 'velocity':
        return '속도-시간 그래프';
      case 'acceleration':
        return '가속도-시간 그래프';
      case 'energy':
        return '에너지-시간 그래프';
      case 'phase':
        return '위상도 (속도-위치)';
      default:
        return '비교 그래프';
    }
  }, [options.type]);

  /**
   * Y축 라벨
   */
  const yAxisLabel = useMemo(() => {
    switch (options.type) {
      case 'position':
        return `위치 (${options.units.position})`;
      case 'velocity':
        return `속도 (${options.units.velocity})`;
      case 'acceleration':
        return '가속도 (m/s²)';
      case 'energy':
        return '에너지 (J)';
      case 'phase':
        return `속도 (${options.units.velocity})`;
      default:
        return '';
    }
  }, [options.type, options.units]);

  /**
   * X축 라벨
   */
  const xAxisLabel = useMemo(() => {
    if (options.type === 'phase') {
      return `위치 (${options.units.position})`;
    }
    return `시간 (${options.units.time})`;
  }, [options.type, options.units]);

  // 로딩 중이거나 recharts가 없을 때
  if (isLoading || !recharts) {
    return (
      <div
        className="flex items-center justify-center bg-gray-50 rounded-lg"
        style={{ height }}
      >
        <div className="text-center">
          <div className="loading-spinner mx-auto mb-2"></div>
          <p className="text-sm text-gray-500">차트를 로딩 중...</p>
        </div>
      </div>
    );
  }

  // recharts 컴포넌트 구조 분해
  const {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ReferenceLine,
  } = recharts;

  if (records.length === 0) {
    return (
      <div className={className} style={{ height }}>
        <div className="flex items-center justify-center h-full bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
          <p className="text-gray-500">비교할 데이터가 없습니다</p>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      {/* 차트 제목 */}
      <div className="mb-4">
        <h3 className="text-lg font-semibold text-gray-800">{chartTitle}</h3>
        <p className="text-sm text-gray-600">
          {records.length}개 실험 결과 비교
        </p>
      </div>

      {/* 차트 */}
      <ResponsiveContainer width="100%" height={height}>
        <LineChart data={chartData}>
          {options.showGrid && (
            <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
          )}

          <XAxis
            dataKey="time"
            tickFormatter={formatXAxis}
            stroke="#6b7280"
            fontSize={12}
            label={{
              value: xAxisLabel,
              position: 'insideBottom',
              offset: -5,
              style: { textAnchor: 'middle' },
            }}
          />

          <YAxis
            tickFormatter={formatYAxis}
            stroke="#6b7280"
            fontSize={12}
            label={{
              value: yAxisLabel,
              angle: -90,
              position: 'insideLeft',
              style: { textAnchor: 'middle' },
            }}
          />

          {options.showTooltip && (
            <Tooltip
              formatter={formatTooltip}
              labelFormatter={(label: any) =>
                `${xAxisLabel}: ${formatXAxis(label as number)}`
              }
              contentStyle={{
                backgroundColor: 'white',
                border: '1px solid #d1d5db',
                borderRadius: '6px',
                fontSize: '12px',
              }}
            />
          )}

          {options.showLegend && (
            <Legend
              formatter={(value: any) => {
                const recordIndex = parseInt(value.split('_')[1]);
                const record = records[recordIndex];
                return record ? getRecordLabel(record) : value;
              }}
              wrapperStyle={{ fontSize: '12px' }}
            />
          )}

          {/* 기준선 (지면 등) */}
          {options.type === 'position' && (
            <ReferenceLine
              y={records[0]?.params.h0 || 0}
              stroke="#374151"
              strokeDasharray="5 5"
              label={{ value: '지면', position: 'right' }}
            />
          )}

          {/* 데이터 라인들 */}
          {records.map((_, index) => (
            <Line
              key={index}
              type="monotone"
              dataKey={`record_${index}`}
              stroke={CHART_COLORS[index % CHART_COLORS.length]}
              strokeWidth={2}
              dot={false}
              connectNulls={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

/**
 * 데이터 포인트에서 차트 타입에 맞는 값 추출
 */
function getValueFromPoint(point: any, type: ChartOptions['type']): number {
  switch (type) {
    case 'position':
      return point.y;
    case 'velocity':
      return point.v;
    case 'acceleration':
      return point.a;
    case 'energy':
      return point.E_total;
    case 'phase':
      return point.v; // 위상도에서는 Y축이 속도
    default:
      return 0;
  }
}

/**
 * 레코드 라벨 생성
 */
function getRecordLabel(record: RunRecord): string {
  const date = new Date(record.timestamp);
  const timeStr = date.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  const { h0, g, e } = record.params;
  return `${timeStr} (h₀=${h0}m, g=${g}m/s², e=${e})`;
}

export default CompareChart;
