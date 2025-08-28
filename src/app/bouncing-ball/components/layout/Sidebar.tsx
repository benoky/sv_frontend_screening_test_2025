/**
 * 사이드바 컴포넌트
 */

import { History, Pause, Play, RotateCcw, Square } from 'lucide-react';
import { Button, cn } from '@/components/ui';
import type { SimulationState } from '@/types/simulation.types';

/**
 * 사이드바 컴포넌트
 * 시뮬레이션 제어 버튼들과 실행 이력 버튼 포함
 * @param props - Sidebar props
 * @returns Sidebar 컴포넌트
 */
interface SidebarProps {
  /** 사용자 정의 클래스명 */
  className?: string;
  /** 이력 다이얼로그 열기 함수 */
  onOpenHistoryDialog?: () => void;
  /** 시뮬레이션 상태 */
  state: SimulationState;
  /** 제어 함수들 */
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onRestart: () => void;
  onStop: () => void;
  /** 이력 개수 */
  historyCount: number;
}

export const Sidebar = ({
  className,
  onOpenHistoryDialog,
  state,
  onStart,
  onPause,
  onResume,
  onRestart,
  onStop,
  historyCount,
}: SidebarProps) => {
  /**
   * 시뮬레이션 제어 버튼 렌더링
   */
  const renderControlButtons = () => {
    return (
      <div className="space-y-2">
        {/* 주요 제어 버튼 (상태별) */}
        {state === 'idle' && (
          <SidebarButton
            icon={Play}
            label="시작 (Space 더블클릭)"
            onClick={onStart}
            variant="primary"
          />
        )}

        {state === 'running' && (
          <SidebarButton
            icon={Pause}
            label="일시정지"
            onClick={onPause}
            variant="secondary"
          />
        )}

        {state === 'paused' && (
          <SidebarButton
            icon={Play}
            label="재개"
            onClick={onResume}
            variant="primary"
          />
        )}

        {state === 'finished' && (
          <SidebarButton
            icon={RotateCcw}
            label="다시 시작 (Space 더블클릭)"
            onClick={onRestart}
            variant="primary"
          />
        )}

        {/* 정지 버튼 */}
        <SidebarButton
          icon={Square}
          label="정지 및 초기화 (Space 트리플클릭)"
          onClick={onStop}
          variant="danger"
          disabled={state === 'idle'}
        />
      </div>
    );
  };

  /**
   * 메뉴 버튼들 렌더링
   */
  const renderMenuButtons = () => {
    return (
      <div className="space-y-2">
        {/* 실행 이력 */}
        <SidebarButton
          icon={History}
          label={`실행 이력 (${historyCount})`}
          onClick={() => onOpenHistoryDialog?.()}
          variant="secondary"
          badge={historyCount > 0 ? historyCount : undefined}
        />
      </div>
    );
  };

  return (
    <aside
      className={cn(
        'w-16 min-w-16 h-full bg-white border-r border-gray-200',
        'flex flex-col items-center py-4 space-y-4',
        className
      )}
    >
      {/* 시뮬레이션 제어 버튼들 */}
      <div className="flex flex-col items-center space-y-2">
        {renderControlButtons()}
      </div>

      {/* 구분선 */}
      <div className="w-8 h-px bg-gray-300" />

      {/* 메뉴 버튼들 */}
      <div className="flex flex-col items-center space-y-2">
        {renderMenuButtons()}
      </div>
    </aside>
  );
};

/**
 * 사이드바 버튼 컴포넌트
 */
interface SidebarButtonProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  onClick?: () => void;
  active?: boolean;
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  badge?: number;
  disabled?: boolean;
}

const SidebarButton = ({
  icon: Icon,
  label,
  onClick,
  active = false,
  variant = 'ghost',
  badge,
  disabled = false,
}: SidebarButtonProps) => {
  return (
    <div className="relative group">
      <Button
        onClick={onClick}
        disabled={disabled}
        variant={
          variant === 'primary'
            ? 'default'
            : variant === 'secondary'
            ? 'secondary'
            : variant === 'danger'
            ? 'destructive'
            : 'ghost'
        }
        size="icon"
        className={cn(
          'w-12 h-12 rounded-lg transition-all duration-200',
          'hover:scale-105 active:scale-95',
          active &&
            variant === 'ghost' &&
            'bg-blue-100 text-blue-600 border-2 border-blue-300',
          disabled && 'hover:scale-100'
        )}
        title={label}
        aria-label={label}
        aria-pressed={active}
      >
        <Icon className="w-5 h-5" />
      </Button>

      {/* 배지 표시 */}
      {badge && badge > 0 && (
        <div className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center">
          {badge > 99 ? '99+' : badge}
        </div>
      )}

      {/* 툴팁 */}
      <div
        className={cn(
          'absolute left-full ml-2 top-1/2 -translate-y-1/2 px-3 py-2 bg-gray-900 text-white text-sm rounded-md',
          'opacity-0 invisible group-hover:opacity-100 group-hover:visible',
          'transition-all duration-200 whitespace-nowrap z-50 pointer-events-none'
        )}
      >
        {label}
        {/* 툴팁 화살표 */}
        <div className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-gray-900" />
      </div>
    </div>
  );
};
