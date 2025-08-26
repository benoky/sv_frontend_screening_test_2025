/**
 * Headless + Portal 모달 컴포넌트
 */

import { useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import type { ReactNode } from 'react';
import { X } from 'lucide-react';
import { Button, cn } from 'voyage-design-system';

interface ModalProps {
  /** 모달 열기/닫기 상태 */
  open: boolean;
  /** 모달 닫기 콜백 */
  onClose: () => void;
  /** 모달 제목 */
  title?: string;
  /** 모달 내용 */
  children: ReactNode;
  /** 모달 크기 */
  size?: 'small' | 'medium' | 'large' | 'xlarge' | 'fullscreen';
  /** 사용자 정의 클래스명 */
  className?: string;
  /** 외부 클릭으로 닫기 방지 */
  preventCloseOnOverlayClick?: boolean;
  /** ESC 키로 닫기 방지 */
  preventCloseOnEscape?: boolean;
}

/**
 * 모달 컴포넌트
 * @param props - Modal props
 * @returns Modal 컴포넌트
 */
export const Modal = ({
  open,
  onClose,
  title,
  children,
  size = 'medium',
  className,
  preventCloseOnOverlayClick = false,
  preventCloseOnEscape = false,
}: ModalProps) => {
  /**
   * ESC 키 처리
   */
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !preventCloseOnEscape) {
        onClose();
      }
    },
    [onClose, preventCloseOnEscape]
  );

  /**
   * 오버레이 클릭 처리
   */
  const handleOverlayClick = useCallback(
    (event: React.MouseEvent) => {
      if (event.target === event.currentTarget && !preventCloseOnOverlayClick) {
        onClose();
      }
    },
    [onClose, preventCloseOnOverlayClick]
  );

  /**
   * 키보드 이벤트 리스너 등록
   */
  useEffect(() => {
    if (open) {
      document.addEventListener('keydown', handleKeyDown);
      // 배경 스크롤 방지
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [open, handleKeyDown]);

  /**
   * 모달 크기 클래스 반환
   */
  const getSizeClasses = () => {
    switch (size) {
      case 'small':
        return 'max-w-md';
      case 'medium':
        return 'max-w-lg';
      case 'large':
        return 'max-w-2xl';
      case 'xlarge':
        return 'max-w-4xl';
      case 'fullscreen':
        return 'w-full h-full m-0 rounded-none';
      default:
        return 'max-w-lg';
    }
  };

  if (!open) {
    return null;
  }

  const modalContent = (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" onClick={handleOverlayClick}>
      {/* 오버레이 */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

      {/* 모달 콘텐츠 */}
      <div
        className={cn(
          'relative bg-white rounded-lg shadow-xl',
          'max-h-[90vh] w-full overflow-hidden flex flex-col',
          'animate-in fade-in-0 zoom-in-95 duration-200',
          getSizeClasses(),
          className
        )}
        onClick={e => e.stopPropagation()}
      >
        {/* 헤더 */}
        {title && (
          <div className="flex-shrink-0 flex items-center justify-between px-6 py-4 border-b border-gray-200">
            <h2 className="text-xl font-semibold text-gray-900 ml-2">
              {title}
            </h2>
            <Button
              onClick={onClose}
              variant="ghost"
              size="icon"
              className="p-1 h-8 w-8 mr-3"
              aria-label="모달 닫기"
            >
              <X className="w-5 h-5" />
            </Button>
          </div>
        )}

        {/* 닫기 버튼 (제목이 없는 경우) */}
        {!title && (
          <Button
            onClick={onClose}
            variant="ghost"
            size="icon"
            className="absolute top-4 right-4 z-10 p-1 h-8 w-8"
            aria-label="모달 닫기"
          >
            <X className="w-5 h-5" />
          </Button>
        )}

        {/* 본문 */}
        <div className="flex-1 min-h-0 overflow-hidden">
          {children}
        </div>
      </div>
    </div>
  );

  // Portal을 사용하여 body에 렌더링
  return createPortal(modalContent, document.body);
};
