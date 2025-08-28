/**
 * 시뮬레이션 캔버스 컴포넌트
 * 물리 시뮬레이션의 시각적 표현을 담당
 */

import { useRef, useEffect, useCallback } from 'react';
import type { SimulationContextState } from '@/types/simulation.types';

interface SimulationCanvasProps {
  /** 시뮬레이션 상태 */
  simulation: SimulationContextState;
  /** 캔버스 너비 */
  width?: number;
  /** 캔버스 높이 */
  height?: number;
  /** 사용자 정의 클래스명 */
  className?: string;
  /** 궤적 표시 여부 */
  showTrail?: boolean;
  /** 그리드 표시 여부 */
  showGrid?: boolean;
  /** 축 라벨 표시 여부 */
  showAxisLabels?: boolean;
}

/**
 * 시뮬레이션 캔버스 컴포넌트
 * @param props - SimulationCanvas props
 * @returns SimulationCanvas 컴포넌트
 */
export const SimulationCanvas = ({
  simulation,
  width = 800,
  height = 600,
  className,
  showTrail = true,
  showGrid = true,
  showAxisLabels = true,
}: SimulationCanvasProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // 캔버스 스케일링을 위한 상수
  const MARGIN = 50; // 캔버스 여백
  const BALL_RADIUS = 8; // 공 반지름 (픽셀)

  /**
   * 물리 좌표를 캔버스 좌표로 변환
   * @param y - 물리 y 좌표 (미터)
   * @param maxHeight - 최대 높이 (미터)
   * @returns 캔버스 y 좌표 (픽셀)
   */
  const physicsToCanvas = useCallback(
    (y: number, maxHeight: number) => {
      const scale = (height - 2 * MARGIN) / maxHeight;
      return MARGIN + y * scale;
    },
    [height]
  );

  /**
   * 캔버스 그리기 함수
   */
  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 캔버스 클리어
    ctx.clearRect(0, 0, width, height);

    // 배경색 설정
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, width, height);

    const { params, currentData, currentPosition, state } = simulation;
    const maxHeight = params.h0 + 1; // 여유 공간 추가
    const groundY = physicsToCanvas(params.h0, maxHeight);
    const ballX = width / 2; // 공은 중앙에 위치

    // 그리드 그리기
    if (showGrid) {
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;

      // 수평 그리드 (높이 표시)
      for (let i = 0; i <= Math.ceil(maxHeight); i++) {
        const y = physicsToCanvas(i, maxHeight);
        ctx.beginPath();
        ctx.moveTo(MARGIN, y);
        ctx.lineTo(width - MARGIN, y);
        ctx.stroke();

        // 높이 라벨
        if (showAxisLabels) {
          ctx.fillStyle = '#64748b';
          ctx.font = '12px sans-serif';
          ctx.textAlign = 'right';
          ctx.fillText(`${(params.h0 - i).toFixed(1)}m`, MARGIN - 5, y + 4);
        }
      }

      // 수직 중심선
      ctx.beginPath();
      ctx.moveTo(ballX, MARGIN);
      ctx.lineTo(ballX, height - MARGIN);
      ctx.stroke();
    }

    // 지면 그리기
    ctx.strokeStyle = '#374151';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(MARGIN, groundY);
    ctx.lineTo(width - MARGIN, groundY);
    ctx.stroke();

    // 지면 라벨
    if (showAxisLabels) {
      ctx.fillStyle = '#374151';
      ctx.font = '14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('지면', ballX, groundY + 20);
    }

    // 궤적 그리기
    if (showTrail && currentData.length > 1) {
      ctx.strokeStyle = '#3b82f6';
      ctx.lineWidth = 2;
      ctx.globalAlpha = 0.6;

      ctx.beginPath();
      currentData.forEach((point, index) => {
        const y = physicsToCanvas(point.y, maxHeight);
        if (index === 0) {
          ctx.moveTo(ballX, y);
        } else {
          ctx.lineTo(ballX, y);
        }
      });
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 현재 공 위치 그리기
    if (state !== 'idle') {
      const ballY = physicsToCanvas(currentPosition, maxHeight);

      // 공 그림자
      ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
      ctx.beginPath();
      ctx.ellipse(
        ballX + 2,
        ballY + 2,
        BALL_RADIUS,
        BALL_RADIUS * 0.5,
        0,
        0,
        2 * Math.PI
      );
      ctx.fill();

      // 공 본체
      const gradient = ctx.createRadialGradient(
        ballX - 3,
        ballY - 3,
        0,
        ballX,
        ballY,
        BALL_RADIUS
      );
      gradient.addColorStop(0, '#fbbf24');
      gradient.addColorStop(1, '#f59e0b');

      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(ballX, ballY, BALL_RADIUS, 0, 2 * Math.PI);
      ctx.fill();

      // 공 테두리
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 2;
      ctx.stroke();

      // 속도 벡터 표시 (실행 중일 때만)
      if (state === 'running' && simulation.currentVelocity !== 0) {
        const velocityScale = 0.5; // 속도 벡터 스케일
        const velocityLength =
          Math.abs(simulation.currentVelocity) * velocityScale;
        const velocityEndY =
          ballY +
          (simulation.currentVelocity > 0 ? velocityLength : -velocityLength);

        ctx.strokeStyle = '#ef4444';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ballX, ballY);
        ctx.lineTo(ballX, velocityEndY);
        ctx.stroke();

        // 화살촉
        const arrowSize = 6;
        const direction = simulation.currentVelocity > 0 ? 1 : -1;
        ctx.beginPath();
        ctx.moveTo(ballX, velocityEndY);
        ctx.lineTo(ballX - arrowSize, velocityEndY - arrowSize * direction);
        ctx.lineTo(ballX + arrowSize, velocityEndY - arrowSize * direction);
        ctx.closePath();
        ctx.fillStyle = '#ef4444';
        ctx.fill();
      }
    }

    // 시작 위치 표시
    const startY = physicsToCanvas(0, maxHeight);
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.moveTo(ballX - 15, startY);
    ctx.lineTo(ballX + 15, startY);
    ctx.stroke();
    ctx.setLineDash([]);

    if (showAxisLabels) {
      ctx.fillStyle = '#10b981';
      ctx.font = '12px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('시작점', ballX + 20, startY + 4);
    }
  }, [
    simulation,
    width,
    height,
    physicsToCanvas,
    showGrid,
    showAxisLabels,
    showTrail,
  ]);

  /**
   * 캔버스 업데이트 효과
   */
  useEffect(() => {
    draw();
  }, [draw]);

  /**
   * 리사이즈 핸들러
   */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // High DPI 지원
    const devicePixelRatio = window.devicePixelRatio || 1;
    const displayWidth = width;
    const displayHeight = height;

    canvas.width = displayWidth * devicePixelRatio;
    canvas.height = displayHeight * devicePixelRatio;
    canvas.style.width = `${displayWidth}px`;
    canvas.style.height = `${displayHeight}px`;

    ctx.scale(devicePixelRatio, devicePixelRatio);

    draw();
  }, [width, height, draw]);

  return (
    <div className={className}>
      <canvas
        ref={canvasRef}
        className="border border-gray-300 rounded-lg bg-white shadow-sm"
        style={{ width: `${width}px`, height: `${height}px` }}
        aria-label="물리 시뮬레이션 캔버스"
      />
    </div>
  );
};
