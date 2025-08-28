/**
 * 키보드 조작 안내 컴포넌트
 */

import { Keyboard } from 'lucide-react';
import { Card, cn } from '@/components/ui';

interface KeyboardGuideProps {
  /** 사용자 정의 클래스명 */
  className?: string;
  /** 컴팩트 모드 */
  compact?: boolean;
}

/**
 * 키보드 조작 안내 컴포넌트
 * @param props - KeyboardGuide props
 * @returns KeyboardGuide 컴포넌트
 */
export const KeyboardGuide = ({
  className,
  compact = false,
}: KeyboardGuideProps) => {
  const KeyGuide = ({
    keys,
    description,
  }: {
    keys: string[];
    description: string;
  }) => (
    <div className="flex items-center justify-between">
      <div className="flex items-center space-x-2">
        {keys.map((key, index) => (
          <span key={index}>
            <kbd className="px-2 py-1 text-xs font-mono bg-gray-100 border border-gray-300 rounded shadow-sm">
              {key}
            </kbd>
            {index < keys.length - 1 && (
              <span className="mx-1 text-gray-400">+</span>
            )}
          </span>
        ))}
      </div>
      <span className={cn('text-gray-600', compact ? 'text-xs' : 'text-sm')}>
        {description}
      </span>
    </div>
  );

  return (
    <Card className={cn('overflow-hidden w-80', className)}>
      {/* 헤더 */}
      <div className="px-4 py-3 bg-gray-50 border-b border-gray-200">
        <h3
          className={cn(
            'font-semibold text-gray-800 flex items-center space-x-2',
            compact ? 'text-base' : 'text-lg'
          )}
        >
          <Keyboard className="w-4 h-4" />
          <span>키보드 조작</span>
        </h3>
      </div>

      {/* 키보드 가이드 목록 */}
      <div className="p-4 space-y-3">
        <KeyGuide
          keys={['Space']}
          description="더블클릭: 시작/재시작/일시정지"
        />
        <KeyGuide
          keys={['Space']}
          description="트리플클릭: 정지 및 파라미터 초기화"
        />
      </div>

      {/* 안내 메시지 */}
      <div className="px-4 py-3 bg-blue-50 border-t border-blue-200">
        <p className={cn('text-blue-800', compact ? 'text-xs' : 'text-sm')}>
          💡 입력창에 포커스가 있을 때는 키보드 조작이 비활성화됩니다.
        </p>
      </div>
    </Card>
  );
};
