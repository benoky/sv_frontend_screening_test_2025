/**
 * 시뮬레이션 제어 컴포넌트
 * 접근성을 고려한 버튼 UI 제공
 */

import { Play, Pause, Square, RotateCcw, Keyboard } from 'lucide-react';
import { Button, Card, Badge, cn } from '@/components/ui';
import type { SimulationState } from '@/types/simulation.types';

interface ControlsProps {
  /** 현재 시뮬레이션 상태 */
  state: SimulationState;
  /** 키보드 활성화 상태 */
  isKeyboardEnabled: boolean;
  /** 시작 함수 */
  onStart: () => void;
  /** 재시작 함수 */
  onRestart: () => void;
  /** 일시정지 함수 */
  onPause: () => void;
  /** 재개 함수 */
  onResume: () => void;
  /** 정지 함수 */
  onStop: () => void;
  /** 사용자 정의 클래스명 */
  className?: string;
}

/**
 * 시뮬레이션 제어 컴포넌트
 * @param props - Controls props
 * @returns Controls 컴포넌트
 */
export const Controls = ({
  state,
  isKeyboardEnabled,
  onStart,
  onRestart,
  onPause,
  onResume,
  onStop,
  className,
}: ControlsProps) => {
  /**
   * 제어 버튼 컴포넌트
   */
  const ControlButton = ({
    icon: Icon,
    label,
    onClick,
    variant = 'default',
    disabled = false,
    keyboardHint,
  }: {
    icon: React.ComponentType<{ className?: string }>;
    label: string;
    onClick?: () => void;
    variant?: 'default' | 'primary' | 'danger';
    disabled?: boolean;
    keyboardHint?: string;
  }) => {
    const getVariant = () => {
      if (variant === 'primary') return 'default' as const;
      if (variant === 'danger') return 'destructive' as const;
      return 'outline' as const;
    };

    return (
      <div className="relative">
        <Button
          onClick={onClick}
          disabled={disabled}
          variant={getVariant()}
          size="default"
          className={cn(
            'transition-all duration-200',
            'hover:scale-105 active:scale-95',
            disabled && 'hover:scale-100'
          )}
          title={label}
          aria-label={label}
        >
          <Icon className="w-5 h-5" />
          <span className="hidden sm:inline ml-2">{label}</span>
        </Button>

        {/* 키보드 단축키 힌트 */}
        {keyboardHint && (
          <Badge
            variant="default"
            size="sm"
            className="absolute -top-2 -right-2 text-xs opacity-75"
          >
            {keyboardHint}
          </Badge>
        )}
      </div>
    );
  };

  /**
   * 현재 상태에 따른 제어 버튼들 렌더링
   */
  const renderControlButtons = () => {
    const buttons = [];

    // 주요 제어 버튼 (상태별)
    switch (state) {
      case 'idle':
        buttons.push(
          <ControlButton
            key="start"
            icon={Play}
            label="시뮬레이션 시작"
            onClick={onStart}
            variant="primary"
            keyboardHint="Space ××"
          />
        );
        break;

      case 'running':
        // 실행 중에는 일시정지만 제공 (재시작은 키보드로)
        buttons.push(
          <ControlButton
            key="pause"
            icon={Pause}
            label="일시정지"
            onClick={onPause}
            variant="default"
          />
        );
        break;

      case 'paused':
        // 일시정지 중에는 재개와 재시작 제공
        buttons.push(
          <ControlButton
            key="resume"
            icon={Play}
            label="재개"
            onClick={onResume}
            variant="primary"
          />,
          <ControlButton
            key="restart"
            icon={RotateCcw}
            label="재시작"
            onClick={onRestart}
            variant="default"
            keyboardHint="Space ××"
          />
        );
        break;

      case 'finished':
        // 완료 후에는 다시 시작만
        buttons.push(
          <ControlButton
            key="restart"
            icon={RotateCcw}
            label="다시 시작"
            onClick={onRestart}
            variant="primary"
            keyboardHint="Space ××"
          />
        );
        break;
    }

    // 정지 버튼 - 항상 표시
    buttons.push(
      <ControlButton
        key="stop"
        icon={Square}
        label="정지"
        onClick={onStop}
        variant="danger"
        disabled={state === 'idle'}
        keyboardHint={state !== 'idle' ? 'Space ×××' : undefined}
      />
    );

    return buttons;
  };

  return (
    <Card className={cn('p-4', className)}>
      {/* 제어 버튼들 */}
      <div className="flex gap-2 flex-row flex-wrap">
        {renderControlButtons()}
      </div>

      {/* 키보드 단축키 안내 */}
      <div className="mt-4 pt-4 border-t border-gray-200">
        <div className="flex items-center space-x-2 text-sm text-gray-600">
          <Keyboard className="w-4 h-4" />
          <span>키보드 단축키:</span>
        </div>
        <div className="mt-2 space-y-1 text-xs text-gray-500">
          {/* 상태별 단축키 표시 */}
          {(state === 'idle' || state === 'finished') && (
            <div className="flex items-center space-x-2">
              <kbd className="px-2 py-1 bg-gray-100 rounded text-xs font-mono">
                Space ××
              </kbd>
              <span>시작/재시작</span>
            </div>
          )}
          {(state === 'running' || state === 'paused') && (
            <>
              <div className="flex items-center space-x-2">
                <kbd className="px-2 py-1 bg-gray-100 rounded text-xs font-mono">
                  Space ××
                </kbd>
                <span>재시작</span>
              </div>
              <div className="flex items-center space-x-2">
                <kbd className="px-2 py-1 bg-gray-100 rounded text-xs font-mono">
                  Space ×××
                </kbd>
                <span>정지</span>
              </div>
            </>
          )}
        </div>
      </div>

      {/* 상태 표시 */}
      <div className="mt-4 pt-4 border-t border-gray-200">
        <div className="flex items-center justify-between text-sm">
          <span className="text-gray-600">상태:</span>
          <Badge
            variant={
              state === 'idle'
                ? 'secondary'
                : state === 'running'
                ? 'success'
                : state === 'paused'
                ? 'warning'
                : 'info'
            }
            size="sm"
          >
            {state === 'idle' && '대기 중'}
            {state === 'running' && '실행 중'}
            {state === 'paused' && '일시정지'}
            {state === 'finished' && '완료'}
          </Badge>
        </div>

        {/* 키보드 활성화 상태 */}
        <div className="flex items-center justify-between text-sm mt-2">
          <span className="text-gray-600">키보드 제어:</span>
          <Badge variant={isKeyboardEnabled ? 'success' : 'error'} size="sm">
            {isKeyboardEnabled ? '활성화' : '비활성화'}
          </Badge>
        </div>
      </div>
    </Card>
  );
};
