/**
 * 메인 셸 컴포넌트
 */

import type { ReactNode } from 'react';
import { cn } from '@/components/ui';
import { Sidebar } from './Sidebar';

interface ShellProps {
  /** 왼쪽 사이드바 슬롯 */
  sidebar?: ReactNode;
  /** 메인 콘텐츠 슬롯 */
  children: ReactNode;
  /** 이력 다이얼로그 열기 함수 */
  onOpenHistoryDialog?: () => void;
  /** 시뮬레이션 상태와 제어 함수들 (Sidebar에서 사용) */
  simulation?: {
    state: any;
    start: () => void;
    pause: () => void;
    resume: () => void;
    restart: () => void;
    stop: () => void;
  };
  /** 이력 개수 */
  historyCount?: number;
}

/**
 * 메인 셸 컴포넌트
 * @param props - Shell props
 * @returns Shell 컴포넌트
 */
export const Shell = ({
  sidebar,
  children,
  onOpenHistoryDialog,
  simulation,
  historyCount = 0,
}: ShellProps) => {
  return (
    <div className={cn('flex h-screen w-screen overflow-hidden bg-gray-50')}>
      {/* 왼쪽 사이드바 */}
      <div className="flex-shrink-0">
        {sidebar || (
          <Sidebar
            onOpenHistoryDialog={onOpenHistoryDialog}
            state={simulation?.state || 'idle'}
            onStart={simulation?.start || (() => {})}
            onPause={simulation?.pause || (() => {})}
            onResume={simulation?.resume || (() => {})}
            onRestart={simulation?.restart || (() => {})}
            onStop={simulation?.stop || (() => {})}
            historyCount={historyCount}
          />
        )}
      </div>

      {/* 메인 콘텐츠 영역 */}
      <main className="flex-1 flex overflow-hidden">{children}</main>
    </div>
  );
};
