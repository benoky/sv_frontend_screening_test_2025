'use client';

import { useState } from 'react';
import { Card } from 'voyage-design-system';
import useRoadStream from '@/hooks/useRoadStream.hook';
import { useFov } from '@/hooks/useFov.hook';
import { Vehicle } from '@/types/road-observer.type';
import { RoadCanvas } from './components/RoadCanvas';
import { FOVSummary } from './components/FOVSummary';
import { VehicleDetailList } from './components/VehicleDetailList';
import { VehiclePopup } from './components/VehiclePopup';
import { SurveillanceControl } from './components/SurveillanceControl';

/**
 * 도로 감시 시스템의 메인 페이지 컴포넌트
 * @returns 도로 감시 시스템 페이지
 */
const RoadObserverPage = () => {
  // 일시정지/재개 상태
  const [isPaused, setIsPaused] = useState(false);

  // 선택된 차량 정보 상태
  const [selectedVehicle, setSelectedVehicle] = useState<{
    vehicle: any;
    status: string;
    ratio: number;
  } | null>(null);

  // Road 데이터 스트림 구독
  const { road } = useRoadStream(isPaused);

  // FOV 데이터 계산
  const fovData = useFov(road);

  /**
   * 일시정지/재개를 토글하는 핸들러
   */
  const togglePause = () => {
    setIsPaused(!isPaused);
  };

  /**
   * 캔버스에서 차량 클릭을 처리하는 핸들러
   * @param vehicle - 클릭된 차량 객체
   * @param status - 차량의 FOV 상태
   * @param ratio - 교차 비율
   */
  const handleCanvasVehicleClick = (
    vehicle: any,
    status: string,
    ratio: number
  ) => {
    if (status === 'partial') {
      setSelectedVehicle({ vehicle, status, ratio });
    }
  };

  /**
   * 차량 목록에서 차량 클릭을 처리하는 핸들러
   * @param vehicle - 클릭된 차량 객체
   * @param intersectionRatio - 교차 비율
   */
  const handleVehicleListClick = (
    vehicle: Vehicle,
    intersectionRatio?: number
  ) => {
    if (intersectionRatio !== undefined) {
      setSelectedVehicle({
        vehicle,
        status: 'partial',
        ratio: intersectionRatio,
      });
    }
  };

  return (
    <div className="w-full min-h-screen bg-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* 페이지 제목 */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            드론 도로 감시 시스템
          </h1>
          <p className="text-gray-600">
            드론으로 촬영한 도로 이미지에서 차량의 FOV 분석을 수행합니다.
          </p>
        </div>

        {/* 캔버스 제어 */}
        <div className="mb-8">
          <SurveillanceControl
            isPaused={isPaused}
            onTogglePause={togglePause}
          />
        </div>

        {/* 도로 시각화 */}
        <div className="mb-8">
          <Card>
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                도로 시각화
              </h3>
              <RoadCanvas
                road={road}
                fovData={fovData}
                isPaused={isPaused}
                onVehicleClick={handleCanvasVehicleClick}
              />
            </div>
          </Card>
        </div>

        {/* 하단 정보 패널 */}
        <div className="flex gap-8 mb-8">
          {/* FOV 요약 */}
          <div className="w-80 flex-shrink-0">
            <FOVSummary fovData={fovData} />
          </div>

          {/* 차량 상세 목록 */}
          <div className="flex-1 min-w-0">
            <VehicleDetailList
              fovData={fovData}
              onVehicleClick={handleVehicleListClick}
            />
          </div>
        </div>

        {/* 사용 방법 */}
        <div className="mb-8">
          <Card>
            <div className="p-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4">
                사용 방법
              </h3>
              <ul className="text-blue-700 space-y-1 text-sm">
                <li>
                  • <strong>일시정지/재개</strong> 버튼으로 캔버스 애니메이션을
                  제어할 수 있습니다.
                </li>
                <li>• 실시간으로 차량의 FOV 분석 결과가 업데이트됩니다.</li>
                <li>• 실시간으로 도로 위의 차량 상태가 표시됩니다.</li>
                <li>
                  • Canvas에서 파란색 차량 또는 차량 상세 목록에서 해당 차량을
                  클릭하면 교차 비율을 확인할 수 있습니다.
                </li>
                <li>• 초록색: FOV 내부에 완전히 포함된 차량</li>
                <li>• 빨간색: FOV 외부에 위치한 차량</li>
                <li>
                  • 파란색: FOV와 부분적으로 교차하는 차량 (클릭 시 교차 비율
                  표시)
                </li>
                <li>• 주황색: 감시 차량 (Observer)</li>
              </ul>
            </div>
          </Card>
        </div>

        {/* 차량 팝업 */}
        {selectedVehicle && (
          <VehiclePopup
            vehicle={selectedVehicle.vehicle}
            status={selectedVehicle.status}
            ratio={selectedVehicle.ratio}
            onClose={() => setSelectedVehicle(null)}
          />
        )}
      </div>
    </div>
  );
};
export default RoadObserverPage;
