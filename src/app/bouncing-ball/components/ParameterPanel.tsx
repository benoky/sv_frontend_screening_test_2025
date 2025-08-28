/**
 * 시뮬레이션 파라미터 설정 패널 컴포넌트
 */

import { useState, useCallback, useEffect } from 'react';
import { AlertCircle, Info, Wind, Target } from 'lucide-react';
import { Button, Card, Switch, cn } from 'voyage-design-system';
import { DEFAULT_PARAMS, PHYSICS_CONSTANTS } from '@/types/simulation.types';
import { ParameterInput } from './ParameterInput';
import type { RunParams, SimulationState } from '@/types/simulation.types';

interface ParameterPanelProps {
  /** 현재 파라미터 */
  params: RunParams;
  /** 파라미터 변경 콜백 */
  onParamsChange: (params: Partial<RunParams>) => void;
  /** 파라미터 초기화 콜백 */
  onReset: () => void;
  /** 시뮬레이션 상태 */
  simulationState?: SimulationState;
  /** 사용자 정의 클래스명 */
  className?: string;
  /** 컴팩트 모드 */
  compact?: boolean;
}

/**
 * 파라미터 설정 패널 컴포넌트
 * @param props - ParameterPanel props
 * @returns ParameterPanel 컴포넌트
 */
export const ParameterPanel = ({
  params,
  onParamsChange,
  onReset,
  simulationState = 'idle',
  className,
  compact = false,
}: ParameterPanelProps) => {
  const [tempParams, setTempParams] = useState<RunParams>(params);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // params가 변경될 때만 tempParams를 업데이트
  useEffect(() => {
    setTempParams(params);
  }, [params]);

  // 강제 리셋 이벤트 리스너
  useEffect(() => {
    const handleSimulationReset = () => {
      setTempParams(DEFAULT_PARAMS);
    };

    window.addEventListener('simulation-reset', handleSimulationReset);
    return () => {
      window.removeEventListener('simulation-reset', handleSimulationReset);
    };
  }, []);

  /**
   * 임시 파라미터 업데이트
   */
  const updateTempParam = useCallback(
    (key: keyof RunParams, value: number | boolean) => {
      setTempParams((prev) => ({
        ...prev,
        [key]: value,
      }));
    },
    []
  );

  /**
   * 파라미터 적용
   */
  const applyParams = useCallback(() => {
    onParamsChange(tempParams);
  }, [onParamsChange, tempParams]);

  /**
   * 파라미터 리셋
   */
  const resetParams = useCallback(() => {
    setTempParams(DEFAULT_PARAMS);
    onReset();
  }, [onReset]);

  /**
   * 기본 설정으로 되돌리기
   */
  const revertParams = useCallback(() => {
    setTempParams(params);
  }, [params]);

  // 콜백들을 미리 정의
  const h0OnChange = useCallback(
    (value: number) => updateTempParam('h0', value),
    [updateTempParam]
  );
  const gOnChange = useCallback(
    (value: number) => updateTempParam('g', value),
    [updateTempParam]
  );
  const v0OnChange = useCallback(
    (value: number) => updateTempParam('v0', value),
    [updateTempParam]
  );
  const eOnChange = useCallback(
    (value: number) => updateTempParam('e', value),
    [updateTempParam]
  );
  const mOnChange = useCallback(
    (value: number) => updateTempParam('m', value),
    [updateTempParam]
  );
  const kOnChange = useCallback(
    (value: number) => updateTempParam('k', value),
    [updateTempParam]
  );
  const airResistanceOnChange = useCallback(
    (checked: boolean) => updateTempParam('airResistanceEnabled', checked),
    [updateTempParam]
  );

  /**
   * 유효성 검사
   */
  const validateParams = useCallback((params: RunParams) => {
    const errors: string[] = [];

    if (params.h0 <= 0) errors.push('초기 높이는 0보다 커야 합니다');
    if (params.h0 > 100) errors.push('초기 높이는 100m 이하여야 합니다');
    if (params.g <= 0) errors.push('중력 가속도는 0보다 커야 합니다');
    if (params.g > 50) errors.push('중력 가속도는 50m/s² 이하여야 합니다');
    if (params.e < 0 || params.e > 1)
      errors.push('반발계수는 0과 1 사이여야 합니다');
    if (params.m <= 0) errors.push('질량은 0보다 커야 합니다');
    if (params.m > 1000) errors.push('질량은 1000kg 이하여야 합니다');
    if (params.k < 0) errors.push('공기저항 계수는 0 이상이어야 합니다');
    if (params.airResistanceEnabled && params.k === 0) {
      errors.push('공기저항이 활성화된 경우 저항 계수를 설정해야 합니다');
    }

    return errors;
  }, []);

  const validationErrors = validateParams(tempParams);
  const hasChanges = JSON.stringify(tempParams) !== JSON.stringify(params);
  const canApply = validationErrors.length === 0 && hasChanges;

  return (
    <Card className={cn('overflow-hidden', className)}>
      {/* 헤더 */}
      <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
        <h3
          className={cn(
            'font-semibold text-gray-800',
            compact ? 'text-base' : 'text-lg'
          )}
        >
          시뮬레이션 설정
        </h3>
      </div>

      {/* 본문 */}
      <div className="p-4 space-y-4">
        {/* 기본 파라미터 */}
        <div className="space-y-4">
          <h4 className="font-medium text-gray-800 flex items-center space-x-2">
            <Info className="w-4 h-4" />
            <span>기본 설정</span>
          </h4>

          <ParameterInput
            label="초기 높이"
            value={tempParams.h0}
            onChange={h0OnChange}
            min={0.1}
            max={100}
            step={0.1}
            unit="m"
            description="낙하를 시작할 높이"
            disabled={simulationState === 'running'}
            compact={compact}
          />

          <ParameterInput
            label="중력 가속도"
            value={tempParams.g}
            onChange={gOnChange}
            min={0.1}
            max={50}
            step={0.1}
            unit="m/s²"
            description={`지구 표준: ${PHYSICS_CONSTANTS.STANDARD_GRAVITY}m/s²`}
            disabled={simulationState === 'running'}
            compact={compact}
          />

          <ParameterInput
            label="초기 속도"
            value={tempParams.v0}
            onChange={v0OnChange}
            min={-50}
            max={50}
            step={0.1}
            unit="m/s"
            description="양수: 아래 방향, 음수: 위 방향"
            disabled={simulationState === 'running'}
            compact={compact}
          />
        </div>

        {/* 고급 설정 */}
        <div className="space-y-4">
          <Button
            onClick={() => setShowAdvanced(!showAdvanced)}
            variant="ghost"
            className="w-full justify-between p-2"
          >
            <div className="flex items-center space-x-2">
              <Target className="w-4 h-4" />
              <span>고급 설정</span>
            </div>
            <span className="text-xs text-gray-500">
              {showAdvanced ? '숨기기' : '보기'}
            </span>
          </Button>

          {showAdvanced && (
            <div className="space-y-4 pl-4 border-l-2 border-blue-200">
              <ParameterInput
                label="반발계수"
                value={tempParams.e}
                onChange={eOnChange}
                min={0}
                max={1}
                step={0.01}
                description="0: 완전 비탄성, 1: 완전 탄성"
                disabled={simulationState === 'running'}
                compact={compact}
              />

              <ParameterInput
                label="질량"
                value={tempParams.m}
                onChange={mOnChange}
                min={0.001}
                max={1000}
                step={0.001}
                unit="kg"
                description="물체의 질량"
                disabled={simulationState === 'running'}
                compact={compact}
              />

              {/* 공기저항 설정 */}
              <div className="space-y-2">
                <div className="flex items-center space-x-3">
                  <Switch
                    checked={tempParams.airResistanceEnabled}
                    onChange={airResistanceOnChange}
                    disabled={simulationState === 'running'}
                  />
                  <Wind className="w-4 h-4 text-blue-600" />
                  <span
                    className={cn(
                      'font-medium text-gray-700',
                      compact ? 'text-sm' : 'text-base'
                    )}
                  >
                    공기저항 적용
                  </span>
                </div>
                <p className="text-xs text-gray-500 pl-8">
                  공기저항을 고려한 현실적인 시뮬레이션
                </p>
              </div>

              {tempParams.airResistanceEnabled && (
                <ParameterInput
                  label="공기저항 계수"
                  value={tempParams.k}
                  onChange={kOnChange}
                  min={0}
                  max={10}
                  step={0.001}
                  unit="kg/m"
                  description="클수록 저항이 강함"
                  disabled={simulationState === 'running'}
                  compact={compact}
                />
              )}

              {tempParams.airResistanceEnabled && tempParams.k > 0 && (
                <div className="p-3 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-center space-x-2 text-blue-800 text-sm">
                    <Wind className="w-4 h-4" />
                    <span>종단 속도: </span>
                    <span className="font-mono font-semibold">
                      {Math.sqrt(
                        (tempParams.m * tempParams.g) / tempParams.k
                      ).toFixed(2)}{' '}
                      m/s
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 유효성 검사 오류 */}
        {validationErrors.length > 0 && (
          <div className="p-3 bg-red-50 rounded-lg border border-red-200">
            <div className="flex items-start space-x-2">
              <AlertCircle className="w-5 h-5 text-red-600 mt-0.5" />
              <div>
                <h5 className="font-medium text-red-800">설정 오류</h5>
                <ul className="mt-1 text-sm text-red-700 space-y-1">
                  {validationErrors.map((error, index) => (
                    <li key={index}>• {error}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* 제어 버튼들 */}
        <div className="flex space-x-2 pt-4 border-t border-gray-200">
          <Button
            onClick={applyParams}
            disabled={!canApply || simulationState === 'running'}
            variant={
              canApply && simulationState !== 'running'
                ? 'default'
                : 'secondary'
            }
            className="flex-1"
          >
            적용
          </Button>

          <Button
            onClick={revertParams}
            disabled={!hasChanges}
            variant="outline"
          >
            되돌리기
          </Button>

          <Button onClick={resetParams} variant="outline">
            초기화
          </Button>
        </div>

        {/* 실행 중 안내 */}
        {simulationState === 'running' && (
          <div className="p-4 bg-yellow-50 rounded-lg border border-yellow-200">
            <div className="flex items-center space-x-2 text-yellow-800 text-sm">
              <AlertCircle className="w-4 h-4" />
              <span>시뮬레이션 실행 중에는 파라미터를 변경할 수 없습니다.</span>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};
