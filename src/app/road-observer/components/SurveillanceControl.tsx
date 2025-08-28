'use client';

import { Card, Button } from 'voyage-design-system';

interface SurveillanceControlProps {
  isPaused: boolean;
  onTogglePause: () => void;
}

/**
 * 캔버스 애니메이션을 제어하는 컴포넌트
 * @param isPaused - 일시정지 상태
 * @param onTogglePause - 일시정지/재개 토글 핸들러
 * @returns 감시 제어 컴포넌트
 */
export const SurveillanceControl = ({
  isPaused,
  onTogglePause,
}: SurveillanceControlProps) => {
  return (
    <Card>
      <div className="p-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-800">캔버스 제어</h3>
          <Button onClick={onTogglePause} variant="default" size="lg">
            {isPaused ? '재개' : '일시정지'}
          </Button>
        </div>
      </div>
    </Card>
  );
};
