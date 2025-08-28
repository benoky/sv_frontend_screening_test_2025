/**
 * requestAnimationFrame 루프 관리 훅
 */

import { useCallback, useRef } from 'react';

/**
 * RAF 루프 관리 훅
 * @returns RAF 루프 제어 함수들
 */
export const useRafLoop = () => {
  const rafIdRef = useRef<number | null>(null);
  const isRunningRef = useRef(false);

  /**
   * RAF 루프 시작
   * @param callback - 매 프레임마다 실행할 콜백 함수
   */
  /**
   * RAF 루프 중단
   */
  const stop = useCallback(() => {
    isRunningRef.current = false;
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  const start = useCallback(
    (callback: (deltaTime: number) => void) => {
      if (isRunningRef.current) {
        return; // 이미 실행 중인 경우
      }

      let lastTime = performance.now();
      isRunningRef.current = true;

      const loop = (currentTime: number) => {
        if (!isRunningRef.current) {
          return;
        }

        const deltaTime = (currentTime - lastTime) / 1000; // 초 단위로 변환
        lastTime = currentTime;

        try {
          callback(deltaTime);
        } catch (error) {
          console.error('RAF 루프 콜백 에러:', error);
          stop(); // 에러 발생 시 루프 중단
          return;
        }

        rafIdRef.current = requestAnimationFrame(loop);
      };

      rafIdRef.current = requestAnimationFrame(loop);
    },
    [stop]
  );

  /**
   * RAF 루프 일시정지
   */
  const pause = useCallback(() => {
    isRunningRef.current = false;
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  /**
   * RAF 루프 재개
   */
  const resume = useCallback(
    (callback: (deltaTime: number) => void) => {
      if (!isRunningRef.current) {
        start(callback);
      }
    },
    [start]
  );

  /**
   * 현재 실행 상태 확인
   */
  const isRunning = useCallback(() => isRunningRef.current, []);

  return {
    start,
    stop,
    pause,
    resume,
    isRunning,
  };
};
