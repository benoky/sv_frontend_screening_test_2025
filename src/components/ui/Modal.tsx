/**
 * 모달 컴포넌트
 */

import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { cn } from './utils';

export interface ModalProps {
  /** 모달 열림 상태 */
  open: boolean;
  /** 모달 닫기 콜백 */
  onClose: () => void;
  /** 자식 요소 */
  children: React.ReactNode;
  /** 커스텀 클래스명 */
  className?: string;
  /** 배경 클릭으로 닫기 비활성화 */
  disableBackdropClick?: boolean;
}

/**
 * 모달 컴포넌트
 */
export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  children,
  className,
  disableBackdropClick = false,
}) => {
  // ESC 키로 모달 닫기
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && open) {
        onClose();
      }
    };

    if (open) {
      document.addEventListener('keydown', handleKeyDown);
      // 스크롤 방지
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'unset';
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (!disableBackdropClick && e.target === e.currentTarget) {
      onClose();
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50"
      onClick={handleBackdropClick}
    >
      <div
        className={cn(
          'relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-lg bg-white p-6 shadow-lg',
          className
        )}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );

  // 클라이언트 사이드에서만 포털 렌더링
  if (typeof window === 'undefined') {
    return null;
  }

  return createPortal(modalContent, document.body);
};
