'use client';

import { useEffect, useRef, useCallback } from 'react';
import { Road } from '@/types/road-observer.type';
import { FOVData } from '@/hooks/useFov.hook';
import { ROAD_WIDTH, ROAD_LENGTH } from '@/consts/road-observer.const';

interface RoadCanvasProps {
  road: Road | null;
  fovData: FOVData | null;
  isPaused: boolean;
  onVehicleClick?: (vehicle: any, status: string, ratio: number) => void;
}

/**
 * 도로와 차량을 시각화하는 캔버스 컴포넌트
 * @param road - 도로 데이터 객체
 * @param fovData - FOV 데이터 객체
 * @param isPaused - 일시정지 상태
 * @param onVehicleClick - 차량 클릭 시 호출될 콜백 함수
 * @returns 도로 캔버스 컴포넌트
 */
export const RoadCanvas = ({
  road,
  fovData,
  isPaused,
  onVehicleClick,
}: RoadCanvasProps) => {
  // 캔버스 요소에 대한 참조
  const canvasRef = useRef<HTMLCanvasElement>(null);

  /**
   * 도로 배경 그리기 함수
   * 캔버스를 지우고 도로 배경을 그림
   */
  const drawRoad = useCallback((ctx: CanvasRenderingContext2D) => {
    // 캔버스 지우기
    ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);

    // 도로 배경 그리기
    ctx.fillStyle = '#2c3e50';
    ctx.fillRect(0, 0, ROAD_LENGTH, ROAD_WIDTH);

    // 4차선 도로의 차선 표시 그리기
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;

    // 중앙선 (왕복 고속도로용 이중 노란선
    ctx.setLineDash([10, 10]);
    ctx.strokeStyle = '#f39c12'; // 노란색
    ctx.beginPath();
    ctx.moveTo(0, ROAD_WIDTH / 2);
    ctx.lineTo(ROAD_LENGTH, ROAD_WIDTH / 2);
    ctx.stroke();

    // 차선 구분선
    ctx.setLineDash([20, 20]);
    ctx.strokeStyle = '#ffffff'; // 흰색
    ctx.lineWidth = 1;

    // 1-2차선 구분선
    ctx.beginPath();
    ctx.moveTo(0, ROAD_WIDTH / 4);
    ctx.lineTo(ROAD_LENGTH, ROAD_WIDTH / 4);
    ctx.stroke();

    // 3-4차선 구분선
    ctx.beginPath();
    ctx.moveTo(0, (ROAD_WIDTH * 3) / 4);
    ctx.lineTo(ROAD_LENGTH, (ROAD_WIDTH * 3) / 4);
    ctx.stroke();

    // 선 스타일 초기화
    ctx.setLineDash([]);

    // 차선 번호 그리기
    ctx.fillStyle = '#ffffff';
    ctx.font = '12px Arial';
    ctx.textAlign = 'center';

    // 1차선 (상단)
    ctx.fillText('1', 30, ROAD_WIDTH / 8);
    ctx.fillText('→', 45, ROAD_WIDTH / 8);

    // 2차선
    ctx.fillText('2', 30, (ROAD_WIDTH * 3) / 8);
    ctx.fillText('→', 45, (ROAD_WIDTH * 3) / 8);

    // 3차선
    ctx.fillText('3', 30, (ROAD_WIDTH * 5) / 8);
    ctx.fillText('←', 45, (ROAD_WIDTH * 5) / 8);

    // 4차선 (하단)
    ctx.fillText('4', 30, (ROAD_WIDTH * 7) / 8);
    ctx.fillText('←', 45, (ROAD_WIDTH * 7) / 8);
  }, []);

  /**
   * FOV 폴리곤 그리기 함수
   * 감시 차량의 시야각을 반투명 파란색 폴리곤으로 표시
   */
  const drawFOV = useCallback(
    (ctx: CanvasRenderingContext2D, fovData: FOVData) => {
      if (!fovData.fovPolygon.points.length) return;

      // FOV 폴리곤 그리기
      ctx.fillStyle = 'rgba(135, 206, 250, 0.3)';
      ctx.strokeStyle = '#87ceeb';
      ctx.lineWidth = 2;

      ctx.beginPath();
      ctx.moveTo(
        fovData.fovPolygon.points[0].x,
        fovData.fovPolygon.points[0].y
      );

      for (let i = 1; i < fovData.fovPolygon.points.length; i++) {
        ctx.lineTo(
          fovData.fovPolygon.points[i].x,
          fovData.fovPolygon.points[i].y
        );
      }

      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    },
    []
  );

  /**
   * 차량 상태별 색상 그리기 함수
   * FOV 상태(in/out/partial)에 따라 차량을 다른 색상으로 표시
   */
  const drawVehicles = useCallback(
    (ctx: CanvasRenderingContext2D, fovData: FOVData) => {
      fovData.vehicleClassifications.forEach((classification) => {
        const { vehicle, status, intersectionRatio } = classification;

        // 상태에 따른 색상 설정
        switch (status) {
          case 'in':
            ctx.fillStyle = '#27ae60'; // 초록색 - FOV 내부
            break;
          case 'out':
            ctx.fillStyle = '#e74c3c'; // 빨간색 - FOV 외부
            break;
          case 'partial':
            ctx.fillStyle = '#3498db'; // 파란색 - FOV 부분 포함
            break;
        }

        // 차량 사각형 그리기 (가로 방향)
        ctx.fillRect(
          vehicle.position.x - vehicle.length / 2,
          vehicle.position.y - vehicle.width / 2,
          vehicle.length,
          vehicle.width
        );

        // 차량 테두리 그리기
        ctx.strokeStyle = '#2c3e50';
        ctx.lineWidth = 1;
        ctx.strokeRect(
          vehicle.position.x - vehicle.length / 2,
          vehicle.position.y - vehicle.width / 2,
          vehicle.length,
          vehicle.width
        );

        // 방향 표시기 그리기 (가로 방향)
        ctx.fillStyle = '#ffffff';
        const centerX = vehicle.position.x;
        const centerY = vehicle.position.y;
        const arrowLength = Math.min(vehicle.length, vehicle.width) * 0.3;

        ctx.beginPath();
        if (vehicle.direction === 1) {
          // 좌에서 우로
          ctx.moveTo(centerX + arrowLength, centerY);
          ctx.lineTo(centerX - arrowLength, centerY - arrowLength / 2);
          ctx.lineTo(centerX - arrowLength, centerY + arrowLength / 2);
        } else {
          // 우에서 좌로
          ctx.moveTo(centerX - arrowLength, centerY);
          ctx.lineTo(centerX + arrowLength, centerY - arrowLength / 2);
          ctx.lineTo(centerX + arrowLength, centerY + arrowLength / 2);
        }
        ctx.closePath();
        ctx.fill();
      });
    },
    []
  );

  /**
   * 감시 차량 그리기 함수
   * 감시 차량을 주황색으로 표시하고 방향 표시기와 라벨 추가
   */
  const drawObserver = useCallback(
    (ctx: CanvasRenderingContext2D, road: Road) => {
      const { observer } = road;

      // observer가 null인 경우 그리지 않음
      if (!observer) return;

      // 감시차량 그리기 (가로 방향)
      ctx.fillStyle = '#f39c12'; // 주황색
      ctx.fillRect(
        observer.position.x - observer.length / 2,
        observer.position.y - observer.width / 2,
        observer.length,
        observer.width
      );

      // 감시차량 테두리 그리기
      ctx.strokeStyle = '#e67e22';
      ctx.lineWidth = 2;
      ctx.strokeRect(
        observer.position.x - observer.length / 2,
        observer.position.y - observer.width / 2,
        observer.length,
        observer.width
      );

      // FOV 방향 표시기
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(observer.position.x, observer.position.y, 5, 0, 2 * Math.PI);
      ctx.fill();

      // 감시차량 라벨
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 10px Arial';
      ctx.textAlign = 'center';
      ctx.fillText('OBS', observer.position.x, observer.position.y - 15);
    },
    []
  );

  /**
   * 캔버스 클릭 이벤트 핸들러
   * 클릭한 위치에 차량이 있는지 확인하고 있으면 onVehicleClick 콜백 호출
   */
  const handleCanvasClick = useCallback(
    (event: React.MouseEvent<HTMLCanvasElement>) => {
      if (!fovData || !onVehicleClick) return;

      const canvas = canvasRef.current;
      if (!canvas) return;

      // 캔버스 내 클릭 좌표 계산
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;

      const x = (event.clientX - rect.left) * scaleX;
      const y = (event.clientY - rect.top) * scaleY;

      // 차량 클릭 여부 확인
      for (const classification of fovData.vehicleClassifications) {
        const { vehicle, status, intersectionRatio } = classification;

        const vehicleLeft = vehicle.position.x - vehicle.length / 2;
        const vehicleRight = vehicle.position.x + vehicle.length / 2;
        const vehicleTop = vehicle.position.y - vehicle.width / 2;
        const vehicleBottom = vehicle.position.y + vehicle.width / 2;

        if (
          x >= vehicleLeft &&
          x <= vehicleRight &&
          y >= vehicleTop &&
          y <= vehicleBottom
        ) {
          onVehicleClick(vehicle, status, intersectionRatio);
          break;
        }
      }
    },
    [fovData, onVehicleClick]
  );

  /**
   * 캔버스 렌더링 효과
   * 도로, FOV, 차량, 감시 차량을 캔버스에 그리고 애니메이션 처리
   */
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 캔버스 크기 설정
    // 문제에선 넓이80px 길이 800px 이지만 가시성과 조작성을 위해 같은 비율로 하여 크기 조정
    canvas.width = ROAD_LENGTH;
    canvas.height = ROAD_WIDTH;

    // 렌더링 함수
    const renderFrame = () => {
      // 모든 요소 그리기
      drawRoad(ctx);

      if (fovData) {
        drawFOV(ctx, fovData);
        drawVehicles(ctx, fovData);
      }

      if (road) {
        drawObserver(ctx, road);
      }
    };

    // 초기 렌더링
    renderFrame();

    // 일시정지가 아닐 때만 애니메이션 루프 실행
    let animationFrameId: number;

    if (!isPaused) {
      const animate = () => {
        renderFrame();
        animationFrameId = requestAnimationFrame(animate);
      };
      animate();
    }

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [road, fovData, isPaused, drawRoad, drawFOV, drawVehicles, drawObserver]);

  return (
    <div className="flex justify-center">
      <canvas
        ref={canvasRef}
        className="border-2 border-gray-300 cursor-pointer rounded-lg shadow-lg max-w-full h-auto bg-gray-50"
        onClick={handleCanvasClick}
      />
    </div>
  );
};
