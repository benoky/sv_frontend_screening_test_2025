/**
 * 사이드 패널 컴포넌트
 * 파라미터 설정 폼을 위한 래퍼 컴포넌트
 */

import type { ReactNode } from 'react';
import { Card, cn } from 'voyage-design-system';

interface PanelProps {
  /** 패널 제목 */
  title?: string;
  /** 패널 내용 */
  children: ReactNode;
  /** 패널 너비 (픽셀) */
  width?: number;
  /** 사용자 정의 클래스명 */
  className?: string;
}

/**
 * 사이드 패널 컴포넌트
 * @param props - Panel props
 * @returns Panel 컴포넌트
 */
export const Panel = ({ children, width = 360, className }: PanelProps) => {
  return (
    <div
      className={cn(
        'bg-white border-r border-gray-200 flex-shrink-0',
        className
      )}
      style={{ width: `${width}px` }}
    >
      <Card className="h-full rounded-none border-0" size="sm">
        {/* 패널 본문 */}
        <div className="h-full overflow-y-auto">{children}</div>
      </Card>
    </div>
  );
};
