/**
 * 스페이스바 키 조합 훅 - 단순화 버전
 * - 더블클릭: idle/finished 상태에서만 시작
 * - 트리플클릭: 모든 상태에서 초기화
 */

import { useCallback, useEffect, useRef, useState } from 'react';

export interface UseKeyComboCallbacks {
  onDoubleSpace?: () => void;
  onTripleSpace?: () => void;
}

export function useKeyCombo({ onDoubleSpace, onTripleSpace }: UseKeyComboCallbacks = {}) {
  const [enabled, setEnabled] = useState(true);
  const clickCountRef = useRef(0);
  const lastClickTimeRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const doubleClickDelay = 200; // ms
  const sequenceThreshold = 500; // ms

  const isInputFocused = useCallback(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el) return false;
    const tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || el.isContentEditable === true;
  }, []);

  const resetState = useCallback(() => {
    clickCountRef.current = 0;
    lastClickTimeRef.current = 0;
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const handleSpacePress = useCallback(() => {
    if (!enabled) return;

    const now = Date.now();
    const timeSinceLastClick = lastClickTimeRef.current === 0 ? 0 : now - lastClickTimeRef.current;

    // 새로운 시퀀스 시작 또는 기존 시퀀스 계속
    if (lastClickTimeRef.current === 0 || timeSinceLastClick > sequenceThreshold) {
      clickCountRef.current = 1;
    } else {
      clickCountRef.current += 1;
    }

    lastClickTimeRef.current = now;
    const count = clickCountRef.current;

    // 기존 타이머 클리어
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }

    // 3번 클릭 - 즉시 트리플 실행 (초기화)
    if (count >= 3) {
      if (onTripleSpace) {
        onTripleSpace();
      }
      resetState();
      return;
    }

    // 2번 클릭 - 200ms 대기 후 더블 실행 (시작)
    if (count === 2) {
      timerRef.current = setTimeout(() => {
        if (onDoubleSpace) {
          onDoubleSpace();
        }
        resetState();
      }, doubleClickDelay);
      return;
    }

    // 1번 클릭 - 아무것도 하지 않음 (더 기다림)
  }, [enabled, onDoubleSpace, onTripleSpace, resetState]);

  const onKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!enabled) return;
      if (e.repeat) return;
      if (isInputFocused()) return;

      if (e.code === 'Space' || e.key === ' ') {
        e.preventDefault();
        handleSpacePress();
      }
    },
    [enabled, handleSpacePress, isInputFocused]
  );

  useEffect(() => {
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      if (timerRef.current) {
        clearTimeout(timerRef.current);
      }
      resetState();
    };
  }, [onKeyDown, resetState]);

  const setEnabledCallback = useCallback(
    (newEnabled: boolean) => {
      setEnabled(newEnabled);
      if (!newEnabled) {
        resetState();
      }
    },
    [resetState]
  );

  const triggerDoubleSpace = useCallback(() => {
    if (onDoubleSpace) {
      onDoubleSpace();
    }
    resetState();
  }, [onDoubleSpace, resetState]);

  const triggerTripleSpace = useCallback(() => {
    if (onTripleSpace) {
      onTripleSpace();
    }
    resetState();
  }, [onTripleSpace, resetState]);

  return {
    enabled,
    setEnabled: setEnabledCallback,
    triggerDoubleSpace,
    triggerTripleSpace,
    reset: resetState,
  };
}
